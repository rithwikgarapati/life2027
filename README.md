# life2027

A personal site for everyday to-dos, long-term goals, and finances. The first feature is a Kanban board with monthly sprints.

## Kanban plan

1. Build the SQLite schema and JSON API. Verify ticket creation, status changes, sprint rollover, and completion history against a real database file.
2. Build the minimalist board with To-do, In Progress, and Done columns and a form for the title, description, and optional due date.
3. Connect drag-and-drop to the status endpoint. On the board, a proposed default is to show a red border on unfinished tickets starting 24 hours before the end of their due date in local time and keep it red while overdue.

### Code organization

- Use one Flask app and organize endpoints by feature. Keep each feature's request handling and its short SQL queries together for now. Keep connection and transaction handling in one shared module. [Flask project layout](https://flask.palletsprojects.com/en/stable/tutorial/layout/), [Microsoft's feature organization guidance](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/develop-asp-net-core-mvc-apps)
- Commit numbered SQL migrations with the code. SQLite records the applied version so startup can apply only new migrations. Add another migration when the schema changes. [Evolutionary Database Design](https://martinfowler.com/articles/evodb.html)
- Enforce constraints in SQLite and validate incoming data at the API boundary. Start a sprint and carry over its predecessor's unfinished tickets in a single transaction so both changes succeed together. [SQLite foreign keys](https://www.sqlite.org/foreignkeys.html), [SQLite transactions](https://www.sqlite.org/lang_transaction.html)

| Path | Responsibility |
| --- | --- |
| `backend/__init__.py` | App configuration, startup, and JSON errors |
| `backend/db.py` | Connections, migrations, and write transactions |
| `backend/migrations/` | Versioned SQL for the `sprints` and `tickets` tables |
| `backend/sprints.py` | List sprints, start a month, and carry over unfinished work |
| `backend/tickets.py` | Create, list, and move tickets and read completion history |

### Sprint rules

Start each calendar month explicitly through the API. The newest started month is active. Starting a later month carries over To-do and In Progress tickets with their existing status. Done tickets stay in their original sprint, and past boards are read-only. Each ticket belongs to one sprint, so a carried-over ticket appears in the new board only.

Moving an active ticket to Done records a UTC completion timestamp. Moving it back clears the timestamp. The annual report uses UTC calendar years and shows tickets that are currently Done and were completed in the requested year.

## Run locally

Use Python 3.12 or newer. SQLite is included with Python. From the repository directory, run:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m flask --app backend run
```

The local API runs at `http://127.0.0.1:5000`. Startup applies migrations automatically and stores data in `instance/life2027.sqlite3`.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/sprints` | List sprints newest first with the active sprint ID |
| `POST /api/sprints` | Start a month with `{"month":"2027-01"}`. Repeating the same month returns its existing sprint. |
| `GET /api/tickets` | List the active board. Pass `?sprint_id=1` for an earlier board. |
| `POST /api/tickets` | Create a To-do ticket in the active sprint. Send `title` and optionally `description` and `due_date` in YYYY-MM-DD format. |
| `PATCH /api/tickets/<id>/status` | Set `status` to `todo`, `in_progress`, or `done`. |
| `GET /api/tickets/completed?year=2027` | List tickets completed in the requested UTC year. |

In a second terminal, try starting a sprint and creating a ticket:

```sh
curl -fsS -H 'Content-Type: application/json' \
  -d '{"month":"2027-01"}' http://127.0.0.1:5000/api/sprints

curl -fsS -H 'Content-Type: application/json' \
  -d '{"title":"Plan the week","due_date":"2027-01-10"}' \
  http://127.0.0.1:5000/api/tickets
```

## Run backend tests

```sh
.venv/bin/python -m unittest discover -s tests -v
```

The tests use Flask's test client and create a fresh temporary SQLite database for each case. You can run them with the local server stopped.
