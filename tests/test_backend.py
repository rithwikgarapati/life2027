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
        self.client = create_app(self.config).test_client()

    def start_sprint(self, month="2027-01"):
        response = self.client.post("/api/sprints", json={"month": month})
        self.assertEqual(response.status_code, 201, response.get_json())
        return response.get_json()

    def create_ticket(self, title, **fields):
        response = self.client.post("/api/tickets", json={"title": title, **fields})
        self.assertEqual(response.status_code, 201, response.get_json())
        return response.get_json()

    def move_ticket(self, ticket, status):
        return self.client.patch(
            f"/api/tickets/{ticket['id']}/status", json={"status": status}
        )

    def test_empty_board_requires_a_sprint_before_creating_tickets(self):
        response = self.client.get("/api/tickets")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {"sprint_id": None, "tickets": []})
        response = self.client.post("/api/tickets", json={"title": "First ticket"})
        self.assertEqual(response.status_code, 409)

    def test_ticket_starts_in_todo_and_survives_app_restart(self):
        sprint = self.start_sprint()
        ticket = self.create_ticket(
            "  Review plan  ",
            description="Read the outline",
            due_date="2027-01-15",
            status="done",
        )
        self.assertEqual(ticket["title"], "Review plan")
        self.assertEqual(ticket["status"], "todo")
        self.assertIsNone(ticket["completed_at"])

        restarted = create_app(self.config).test_client()
        response = restarted.get("/api/tickets")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.get_json(), {"sprint_id": sprint["id"], "tickets": [ticket]}
        )
        saved_ticket = response.get_json()["tickets"][0]
        self.assertEqual(saved_ticket["description"], "Read the outline")
        self.assertEqual(saved_ticket["due_date"], "2027-01-15")

    def test_status_changes_update_completion_history(self):
        self.start_sprint()
        ticket = self.create_ticket("Finish plan")

        response = self.move_ticket(ticket, "in_progress")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["status"], "in_progress")
        self.assertIsNone(response.get_json()["completed_at"])

        response = self.move_ticket(ticket, "done")
        self.assertEqual(response.status_code, 200)
        done = response.get_json()
        self.assertEqual(done["status"], "done")
        year = datetime.fromisoformat(done["completed_at"]).year
        history_url = f"/api/tickets/completed?year={year}"
        self.assertEqual(self.client.get(history_url).get_json()["tickets"], [done])
        self.assertEqual(
            self.client.get(f"/api/tickets/completed?year={year - 1}").get_json()["tickets"],
            [],
        )
        self.assertEqual(self.move_ticket(ticket, "done").get_json(), done)

        response = self.move_ticket(ticket, "todo")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["status"], "todo")
        self.assertIsNone(response.get_json()["completed_at"])
        self.assertEqual(self.client.get(history_url).get_json()["tickets"], [])

    def test_rollover_keeps_done_tickets_in_the_previous_sprint(self):
        january = self.start_sprint()
        todo = self.create_ticket("Still to do")
        ongoing = self.create_ticket("Still working")
        finished = self.create_ticket("Finished")
        self.assertEqual(self.move_ticket(ongoing, "in_progress").status_code, 200)
        response = self.move_ticket(finished, "done")
        self.assertEqual(response.status_code, 200)
        done = response.get_json()

        february = self.start_sprint("2027-02")
        active = self.client.get("/api/tickets").get_json()
        self.assertEqual(active["sprint_id"], february["id"])
        self.assertEqual(
            {ticket["id"]: ticket["status"] for ticket in active["tickets"]},
            {todo["id"]: "todo", ongoing["id"]: "in_progress"},
        )

        previous = self.client.get(
            "/api/tickets", query_string={"sprint_id": january["id"]}
        ).get_json()
        self.assertEqual(previous["tickets"], [done])
        self.assertEqual(self.move_ticket(finished, "todo").status_code, 409)

        year = datetime.fromisoformat(done["completed_at"]).year
        history = self.client.get("/api/tickets/completed", query_string={"year": year})
        self.assertEqual(history.get_json()["tickets"], [done])

    def test_sprint_creation_is_repeatable_and_rejects_earlier_months(self):
        sprint = self.start_sprint("2028-02")
        self.assertEqual(sprint["end_date"], "2028-02-29")

        repeated = self.client.post("/api/sprints", json={"month": "2028-02"})
        self.assertEqual(repeated.status_code, 200)
        self.assertEqual(repeated.get_json(), sprint)

        earlier = self.client.post("/api/sprints", json={"month": "2028-01"})
        self.assertEqual(earlier.status_code, 409)
        self.assertEqual(
            self.client.get("/api/sprints").get_json(),
            {"sprints": [sprint], "active_sprint_id": sprint["id"]},
        )

    def test_invalid_inputs_return_json_errors(self):
        self.start_sprint()
        ticket = self.create_ticket("Existing ticket")
        invalid_requests = [
            ("/api/sprints", {"month": "2027-13"}),
            ("/api/tickets", []),
            ("/api/tickets", {"title": "  "}),
            ("/api/tickets", {"title": "Invalid due date", "due_date": "2027-02-29"}),
        ]
        for endpoint, body in invalid_requests:
            with self.subTest(endpoint=endpoint, body=body):
                response = self.client.post(endpoint, json=body)
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.get_json())

        self.assertEqual(self.move_ticket(ticket, "unknown").status_code, 400)
        self.assertEqual(self.client.get("/api/tickets?sprint_id=9999").status_code, 404)
        self.assertEqual(self.client.get("/api/tickets/completed?year=bad").status_code, 400)
        self.assertEqual(self.client.get("/api/tickets").get_json()["tickets"], [ticket])
