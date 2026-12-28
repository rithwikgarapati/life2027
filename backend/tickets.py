from datetime import date
import re

from flask import Blueprint, abort, request

from .db import get_db, transaction
from .sprints import active_sprint
from .validation import json_object

routes = Blueprint("tickets", __name__, url_prefix="/api/tickets")
STATUSES = ("todo", "in_progress", "done")
MAX_SQLITE_ID = 2**63 - 1


@routes.get("")
def list_tickets():
    connection = get_db()
    sprint_id = request.args.get("sprint_id")
    if sprint_id is not None:
        if not re.fullmatch(r"[0-9]{1,19}", sprint_id):
            abort(400, "Sprint ID must be a positive integer.")
        sprint_id = int(sprint_id)
        if not 1 <= sprint_id <= MAX_SQLITE_ID:
            abort(400, "Sprint ID is out of range.")

    with transaction(connection):
        if sprint_id is None:
            sprint = active_sprint(connection)
            if sprint is None:
                return {"sprint_id": None, "tickets": []}
        else:
            sprint = connection.execute(
                "SELECT * FROM sprints WHERE id = ?", (sprint_id,)
            ).fetchone()
            if sprint is None:
                abort(404, "Sprint not found.")
        rows = connection.execute(
            "SELECT * FROM tickets WHERE sprint_id = ? ORDER BY id",
            (sprint["id"],),
        ).fetchall()
    return {"sprint_id": sprint["id"], "tickets": [dict(row) for row in rows]}


@routes.post("")
def create_ticket():
    body = json_object()
    title = body.get("title")
    if not isinstance(title, str) or not title.strip() or "\x00" in title:
        abort(400, "Title must be nonblank text without null characters.")

    description = body.get("description")
    if description is not None and not isinstance(description, str):
        abort(400, "Description must be text or null.")

    due_date = body.get("due_date")
    if due_date is not None:
        if not isinstance(due_date, str) or not re.fullmatch(
            r"[0-9]{4}-[0-9]{2}-[0-9]{2}", due_date
        ):
            abort(400, "Due date must use YYYY-MM-DD format.")
        try:
            date.fromisoformat(due_date)
        except ValueError:
            abort(400, "Due date must be a valid calendar date.")

    connection = get_db()
    with transaction(connection, write=True):
        sprint = active_sprint(connection)
        if sprint is None:
            abort(409, "Start a sprint before creating tickets.")
        ticket = connection.execute(
            """
            INSERT INTO tickets (sprint_id, title, description, due_date)
            VALUES (?, ?, ?, ?)
            RETURNING *
            """,
            (sprint["id"], title.strip(), description, due_date),
        ).fetchone()

    return dict(ticket), 201


@routes.patch("/<int:ticket_id>/status")
def move_ticket(ticket_id):
    status = json_object().get("status")
    if status not in STATUSES:
        abort(400, "Status must be todo, in_progress, or done.")
    if not 1 <= ticket_id <= MAX_SQLITE_ID:
        abort(404, "Ticket not found.")

    connection = get_db()
    with transaction(connection, write=True):
        ticket = connection.execute(
            "SELECT sprint_id FROM tickets WHERE id = ?", (ticket_id,)
        ).fetchone()
        if ticket is None:
            abort(404, "Ticket not found.")
        if ticket["sprint_id"] != active_sprint(connection)["id"]:
            abort(409, "Past sprints are read-only.")

        updated = connection.execute(
            """
            UPDATE tickets
            SET status = :status,
                completed_at = CASE WHEN :status = 'done'
                    THEN coalesce(completed_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                    ELSE NULL
                END
            WHERE id = :ticket_id
            RETURNING *
            """,
            {"status": status, "ticket_id": ticket_id},
        ).fetchone()

    return dict(updated)


@routes.get("/completed")
def completed_tickets():
    year = request.args.get("year", "")
    if not re.fullmatch(r"[0-9]{4}", year) or year == "0000":
        abort(400, "Year must be a four-digit calendar year.")
    rows = get_db().execute(
        """
        SELECT * FROM tickets
        WHERE completed_at BETWEEN ? AND ?
        ORDER BY completed_at, id
        """,
        (f"{year}-01-01T00:00:00.000Z", f"{year}-12-31T23:59:59.999Z"),
    )
    return {"year": int(year), "tickets": [dict(row) for row in rows]}
