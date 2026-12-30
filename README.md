# life2027

A personal site for everyday to-dos, long-term goals, and finances. The first feature is a Kanban board with To-do, In Progress, and Done columns.

## Kanban board

Create tickets with a title, description, and optional due date. New tickets start in To-do. Drag cards between columns or use the status selector on each card.

Unfinished tickets show a red border starting 24 hours before the end of their due date in local time and keep it while overdue. **Archive completed tickets** hides Done tickets from the board and keeps them in completion history.

### Code organization

- Use one Flask app. Keep ticket request handling and SQL together, and keep connection and transaction handling in a shared module. [Flask project layout](https://flask.palletsprojects.com/en/stable/tutorial/layout/), [Microsoft's feature organization guidance](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/develop-asp-net-core-mvc-apps)
- Commit numbered SQL migrations with the code. SQLite records the applied version so startup can apply only new migrations. Add another migration when the schema changes. [Evolutionary Database Design](https://martinfowler.com/articles/evodb.html)
- Enforce constraints in SQLite and validate input at the API boundary. The archive action timestamps all visible Done tickets in one database update. [SQLite transactions](https://www.sqlite.org/lang_transaction.html)

| Path | Responsibility |
| --- | --- |
| `backend/__init__.py` | App configuration, startup, and JSON errors |
| `backend/db.py` | Connections, migrations, and transactions |
| `backend/migrations/` | Versioned SQL schema changes |
| `backend/tickets.py` | Create, list, move, and archive tickets and read completion history |
| `backend/tests/` | Validation unit tests and API and migration tests using temporary databases |

### Archive rules

The board shows every ticket until you archive it. Archiving hides all current Done tickets by setting `archived_at`. Their status and completion timestamp are kept for history. Running the action again returns an archived count of zero unless more tickets have been completed. Moving an archived ticket back to To-do or In Progress returns it to the board and clears its completion timestamp.

The annual report includes archived and visible tickets that are currently Done, grouped by the UTC year in which they were completed.

If you have a database from the sprint version, the migration removes sprint assignments and preserves all tickets, statuses, and timestamps. All existing tickets are visible on the board until you archive completed ones.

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
| `GET /api/tickets` | List visible board tickets. Pass `?include_archived=true` to include archived tickets. |
| `POST /api/tickets` | Create a To-do ticket. Send `title` and optionally `description` and `due_date` in YYYY-MM-DD format. |
| `PATCH /api/tickets/<id>/status` | Set `status` to `todo`, `in_progress`, or `done`. |
| `POST /api/tickets/archive-completed` | Archive all visible Done tickets and return `archived_count`. |
| `GET /api/tickets/completed?year=2027` | List tickets completed in the requested UTC year, including archived tickets. |

In a second terminal, create a ticket and use its returned ID to mark it Done before archiving:

```sh
curl -fsS -H 'Content-Type: application/json' \
  -d '{"title":"Plan the week","due_date":"2027-01-10"}' \
  http://127.0.0.1:5000/api/tickets

curl -fsS -X PATCH -H 'Content-Type: application/json' \
  -d '{"status":"done"}' http://127.0.0.1:5000/api/tickets/1/status

curl -fsS -X POST http://127.0.0.1:5000/api/tickets/archive-completed
```

## Run backend tests

```sh
.venv/bin/python -m unittest discover -s backend/tests -v
```

The tests use Flask's test client and temporary SQLite databases. You can run them with the local server stopped.

## Run the frontend

Use Node.js 20.19+ or 22.12+. Start Flask on port 8000 for the frontend proxy:

```sh
.venv/bin/python -m flask --app backend run --port 8000
```

In a second terminal, install dependencies and start React:

```sh
cd frontend
npm ci
npm run dev
```

Open [the board](http://localhost:5173). Run `npm run build` to generate the production bundle in `frontend/dist`.

Run the frontend tests with `npm test` from `frontend/`.

Run the Chromium browser test from `frontend/` with the Python environment from
the backend setup active:

```sh
npx playwright install --only-shell chromium
npm run test:e2e
```

Playwright builds the board and starts a test server on port 4174 with a
temporary SQLite database.
