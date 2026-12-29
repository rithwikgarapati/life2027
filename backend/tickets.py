from datetime import date
from enum import StrEnum
import re

from flask import Blueprint, abort, request

from .db import get_db, transaction
from .validation import json_object

routes = Blueprint("tickets", __name__, url_prefix="/api/tickets")
MAX_SQLITE_ID = 2**63 - 1


class TicketStatus(StrEnum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"


@routes.get("")
def list_tickets():
    include_archived = request.args.get("include_archived", "false")
    if include_archived not in ("true", "false"):
        abort(400, "include_archived must be true or false.")
    rows = get_db().execute(
        "SELECT * FROM tickets WHERE (? OR archived_at IS NULL) ORDER BY id",
        (include_archived == "true",),
    )
    return {"tickets": [dict(row) for row in rows]}


def ticket_details(body):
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

    return title.strip(), description, due_date


@routes.post("")
def create_ticket():
    details = ticket_details(json_object())
    connection = get_db()
    with transaction(connection, write=True):
        ticket = connection.execute(
            """
            INSERT INTO tickets (title, description, due_date)
            VALUES (?, ?, ?)
            RETURNING *
            """,
            details,
        ).fetchone()

    return dict(ticket), 201


@routes.put("/<int:ticket_id>/details")
def update_ticket_details(ticket_id):
    if not 1 <= ticket_id <= MAX_SQLITE_ID:
        abort(404, "Ticket not found.")

    details = ticket_details(json_object())
    connection = get_db()
    with transaction(connection, write=True):
        updated = connection.execute(
            """
            UPDATE tickets SET title = ?, description = ?, due_date = ?
            WHERE id = ? AND archived_at IS NULL
            RETURNING *
            """,
            (*details, ticket_id),
        ).fetchone()
        if updated is None:
            exists = connection.execute("SELECT 1 FROM tickets WHERE id = ?", (ticket_id,)).fetchone()
            if exists:
                abort(409, "Archived tickets cannot be edited.")
            abort(404, "Ticket not found.")

    return dict(updated)


@routes.patch("/<int:ticket_id>/status")
def move_ticket(ticket_id):
    status = json_object().get("status")
    if status not in TicketStatus:
        abort(
            400,
            f"Status must be {TicketStatus.TODO}, {TicketStatus.IN_PROGRESS}, or {TicketStatus.DONE}.",
        )
    if not 1 <= ticket_id <= MAX_SQLITE_ID:
        abort(404, "Ticket not found.")

    connection = get_db()
    with transaction(connection, write=True):
        updated = connection.execute(
            """
            UPDATE tickets
            SET status = :status,
                completed_at = CASE WHEN :status = :done
                    THEN coalesce(completed_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                    ELSE NULL
                END,
                archived_at = CASE WHEN :status = :done THEN archived_at ELSE NULL END
            WHERE id = :ticket_id
            RETURNING *
            """,
            {"status": status, "ticket_id": ticket_id, "done": TicketStatus.DONE},
        ).fetchone()
        if updated is None:
            abort(404, "Ticket not found.")

    return dict(updated)


@routes.post("/archive-completed")
def archive_completed_tickets():
    connection = get_db()
    with transaction(connection, write=True):
        result = connection.execute(
            """
            UPDATE tickets SET archived_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE status = :done AND archived_at IS NULL
            """,
            {"done": TicketStatus.DONE},
        )
    return {"archived_count": result.rowcount}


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
