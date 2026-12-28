from calendar import monthrange
from datetime import date
import re

from flask import Blueprint, abort

from .db import get_db, transaction
from .validation import json_object

routes = Blueprint("sprints", __name__, url_prefix="/api/sprints")


def active_sprint(connection):
    return connection.execute(
        "SELECT * FROM sprints ORDER BY start_date DESC LIMIT 1"
    ).fetchone()


@routes.get("")
def list_sprints():
    rows = get_db().execute("SELECT * FROM sprints ORDER BY start_date DESC").fetchall()
    return {
        "sprints": [dict(row) for row in rows],
        "active_sprint_id": rows[0]["id"] if rows else None,
    }


@routes.post("")
def start_sprint():
    month = json_object().get("month")
    if not isinstance(month, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}", month):
        abort(400, "Month must use YYYY-MM format.")
    try:
        start = date.fromisoformat(f"{month}-01")
    except ValueError:
        abort(400, "Month must be a valid calendar month.")
    end = start.replace(day=monthrange(start.year, start.month)[1])

    connection = get_db()
    with transaction(connection, write=True):
        existing = connection.execute(
            "SELECT * FROM sprints WHERE start_date = ?", (start.isoformat(),)
        ).fetchone()
        if existing is not None:
            return dict(existing), 200

        previous = active_sprint(connection)
        if previous is not None and start.isoformat() <= previous["end_date"]:
            abort(409, "A new sprint must start after the active sprint.")

        sprint = connection.execute(
            "INSERT INTO sprints (start_date, end_date) VALUES (?, ?) RETURNING *",
            (start.isoformat(), end.isoformat()),
        ).fetchone()
        if previous is not None:
            connection.execute(
                "UPDATE tickets SET sprint_id = ? WHERE sprint_id = ? AND status <> 'done'",
                (sprint["id"], previous["id"]),
            )

    return dict(sprint), 201
