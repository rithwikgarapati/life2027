import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from backend import create_app


class BackendTest(TestCase):
    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        self.config = {
            "TESTING": True,
            "DATABASE": Path(directory) / "test.sqlite3",
        }

    def open_board(self):
        return create_app(self.config).test_client()

    def create_ticket(self, client, title, **fields):
        response = client.post("/api/tickets", json={"title": title, **fields})
        self.assertEqual(response.status_code, 201, response.get_json())
        return response.get_json()

    def move_ticket(self, client, ticket, status):
        response = client.patch(
            f"/api/tickets/{ticket['id']}/status", json={"status": status}
        )
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()

    def test_ticket_starts_in_todo_and_survives_app_restart(self):
        client = self.open_board()
        self.assertEqual(client.get("/api/tickets").get_json(), {"tickets": []})

        ticket = self.create_ticket(
            client, "  Review plan  ", description="Read the outline",
            due_date="2027-01-15", status="done",
        )
        self.assertEqual(ticket["title"], "Review plan")
        self.assertEqual(ticket["description"], "Read the outline")
        self.assertEqual(ticket["due_date"], "2027-01-15")
        self.assertEqual(ticket["status"], "todo")
        self.assertIsNone(ticket["completed_at"])
        self.assertIsNone(ticket["archived_at"])

        restarted = self.open_board()
        self.assertEqual(restarted.get("/api/tickets").get_json(), {"tickets": [ticket]})

    def test_edits_details_and_clears_optional_fields_on_a_done_ticket(self):
        client = self.open_board()
        ticket = self.move_ticket(client, self.create_ticket(client, "First title"), "done")
        url = f"/api/tickets/{ticket['id']}/details"
        details = {"title": "Revised title", "description": "New notes", "due_date": "2027-02-28"}
        saved = client.put(url, json=details)
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.get_json(), {**ticket, **details})

        cleared = {**details, "description": None, "due_date": None}
        self.assertEqual(client.put(url, json=cleared).status_code, 200)
        self.assertEqual(self.open_board().get("/api/tickets").get_json(), {"tickets": [{**ticket, **cleared}]})

    def test_rejects_invalid_details_without_changing_ticket(self):
        client = self.open_board()
        ticket = self.create_ticket(
            client, "Original title", description="Original notes", due_date="2027-02-28"
        )
        url = f"/api/tickets/{ticket['id']}/details"
        for details in ({"title": " "}, {"title": "Valid", "due_date": "2027-02-29"}):
            with self.subTest(details=details):
                self.assertEqual(client.put(url, json=details).status_code, 400)
                self.assertEqual(client.get("/api/tickets").get_json(), {"tickets": [ticket]})

    def test_rejects_unavailable_ticket_ids_for_edits(self):
        client = self.open_board()
        for ticket_id in (999, 0, 2**63):
            with self.subTest(ticket_id=ticket_id):
                response = client.put(f"/api/tickets/{ticket_id}/details", json={"title": "Valid"})
                self.assertEqual(response.status_code, 404)
                self.assertEqual(response.get_json(), {"error": "Ticket not found."})

    def test_rejects_edits_to_archived_tickets(self):
        client = self.open_board()
        ticket = self.create_ticket(client, "Before archive")
        url = f"/api/tickets/{ticket['id']}/details"
        done = self.move_ticket(client, ticket, "done")
        client.post("/api/tickets/archive-completed")
        saved = client.put(url, json={"title": "After archive"})
        self.assertEqual(saved.status_code, 409)
        archived, = client.get("/api/tickets?include_archived=true").get_json()["tickets"]
        self.assertEqual(archived, {**done, "archived_at": archived["archived_at"]})

    def test_status_changes_update_completion_history(self):
        client = self.open_board()
        ticket = self.create_ticket(client, "Finish plan")
        ongoing = self.move_ticket(client, ticket, "in_progress")
        self.assertEqual(ongoing["status"], "in_progress")
        self.assertIsNone(ongoing["completed_at"])

        done = self.move_ticket(client, ticket, "done")
        self.assertEqual(done["status"], "done")
        year = datetime.fromisoformat(done["completed_at"]).year
        history_url = f"/api/tickets/completed?year={year}"
        self.assertEqual(client.get(history_url).get_json()["tickets"], [done])
        self.assertEqual(
            client.get(f"/api/tickets/completed?year={year - 1}").get_json()["tickets"],
            [],
        )
        self.assertEqual(self.move_ticket(client, ticket, "done"), done)

        reopened = self.move_ticket(client, ticket, "todo")
        self.assertEqual(reopened["status"], "todo")
        self.assertIsNone(reopened["completed_at"])
        self.assertEqual(client.get(history_url).get_json()["tickets"], [])

    def test_bulk_archive_hides_only_done_tickets_and_preserves_history(self):
        client = self.open_board()
        todo = self.create_ticket(client, "Still to do")
        ongoing = self.create_ticket(client, "Still working")
        ongoing = self.move_ticket(client, ongoing, "in_progress")
        finished = self.create_ticket(client, "Finished")
        finished = self.move_ticket(client, finished, "done")
        another = self.create_ticket(client, "Also finished")
        another = self.move_ticket(client, another, "done")

        response = client.post("/api/tickets/archive-completed")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"archived_count": 2})

        restarted = self.open_board()
        visible = restarted.get("/api/tickets?include_archived=false").get_json()
        self.assertEqual(visible, {"tickets": [todo, ongoing]})
        self.assertEqual(restarted.get("/api/tickets").get_json(), visible)

        all_tickets = restarted.get("/api/tickets?include_archived=true").get_json()["tickets"]
        self.assertEqual(all_tickets[:2], [todo, ongoing])
        self.assertEqual(len(all_tickets), 4)
        for original, archived in zip([finished, another], all_tickets[2:], strict=True):
            self.assertIsNotNone(archived["archived_at"])
            self.assertEqual(archived, {**original, "archived_at": archived["archived_at"]})
            year = datetime.fromisoformat(original["completed_at"]).year
            history = restarted.get("/api/tickets/completed", query_string={"year": year})
            self.assertIn(archived, history.get_json()["tickets"])

        repeated = restarted.post("/api/tickets/archive-completed")
        self.assertEqual(repeated.get_json(), {"archived_count": 0})
        self.assertEqual(
            restarted.get("/api/tickets?include_archived=true").get_json()["tickets"],
            all_tickets,
        )

    def test_reopening_an_archived_ticket_returns_it_to_the_board(self):
        client = self.open_board()
        ticket = self.create_ticket(client, "Revisit")
        self.move_ticket(client, ticket, "done")
        self.assertEqual(
            client.post("/api/tickets/archive-completed").get_json(), {"archived_count": 1}
        )

        reopened = self.move_ticket(client, ticket, "in_progress")
        self.assertIsNone(reopened["archived_at"])
        self.assertIsNone(reopened["completed_at"])
        self.assertEqual(client.get("/api/tickets").get_json()["tickets"], [reopened])

        self.move_ticket(client, ticket, "done")
        self.assertEqual(
            client.post("/api/tickets/archive-completed").get_json(), {"archived_count": 1}
        )

    def test_existing_sprint_database_upgrades_without_losing_tickets(self):
        path = self.config["DATABASE"]
        initial_migration = (
            Path(__file__).resolve().parents[1]
            / "backend/migrations/001_create_sprints_and_tickets.sql"
        )
        with closing(sqlite3.connect(path, autocommit=True)) as connection:
            connection.execute("PRAGMA foreign_keys = ON")
            connection.executescript(initial_migration.read_text(encoding="utf-8"))
            connection.executescript("""
                PRAGMA user_version = 1;
                INSERT INTO sprints (id, start_date, end_date) VALUES
                    (1, '2027-01-01', '2027-01-31'),
                    (2, '2027-02-01', '2027-02-28');
                INSERT INTO tickets (
                    id, sprint_id, title, description, due_date, status, created_at, completed_at
                ) VALUES
                    (4, 1, 'Old done', 'Saved notes', '2027-01-12', 'done',
                     '2027-01-02T00:00:00.000Z', '2027-01-10T12:00:00.000Z'),
                    (9, 2, 'Open work', NULL, NULL, 'in_progress',
                     '2027-01-31T00:00:00.000Z', NULL);
            """)
            connection.row_factory = sqlite3.Row
            previous = [
                dict(row) for row in connection.execute("SELECT * FROM tickets ORDER BY id")
            ]

        client = self.open_board()
        for ticket in previous:
            del ticket["sprint_id"]
            ticket["archived_at"] = None
        self.assertEqual(client.get("/api/tickets").get_json(), {"tickets": previous})
        self.assertEqual(client.get("/api/sprints").status_code, 404)
        self.assertEqual(
            client.post("/api/tickets/archive-completed").get_json(), {"archived_count": 1}
        )
        self.assertEqual(client.get("/api/tickets").get_json(), {"tickets": previous[1:]})
        history = client.get("/api/tickets/completed?year=2027").get_json()["tickets"]
        self.assertEqual([ticket["id"] for ticket in history], [4])
        self.assertGreater(self.create_ticket(client, "New ticket")["id"], 9)

    def test_invalid_inputs_return_json_errors(self):
        client = self.open_board()
        ticket = self.create_ticket(client, "Existing ticket")
        invalid_requests = [
            client.post("/api/tickets", json=[]),
            client.post("/api/tickets", json={"title": "  "}),
            client.post("/api/tickets", json={"title": "Invalid due date", "due_date": "2027-02-29"}),
            client.patch(f"/api/tickets/{ticket['id']}/status", json={"status": "unknown"}),
            client.get("/api/tickets?include_archived=maybe"),
            client.get("/api/tickets/completed?year=bad"),
        ]
        invalid_requests.append(
            client.patch(f"/api/tickets/{ticket['id']}/status", json={"status": ["done"]})
        )
        for response in invalid_requests:
            with self.subTest(path=response.request.path, response=response.get_json()):
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.get_json())
        self.assertEqual(
            client.patch("/api/tickets/9999/status", json={"status": "done"}).status_code,
            404,
        )
        self.assertEqual(client.get("/api/tickets").get_json()["tickets"], [ticket])
