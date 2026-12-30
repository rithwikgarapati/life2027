from unittest import TestCase

from werkzeug.exceptions import BadRequest

from backend.tickets import ticket_details


class TicketDetailsTest(TestCase):
    def test_rejects_missing_blank_or_invalid_titles(self):
        for body in ({}, {"title": ""}, {"title": " \t"}, {"title": 42}, {"title": "With\x00null"}):
            with self.subTest(body=body), self.assertRaisesRegex(BadRequest, "Title must be nonblank text"):
                ticket_details(body)

    def test_rejects_non_text_description(self):
        with self.assertRaisesRegex(BadRequest, "Description must be text or null"):
            ticket_details({"title": "Valid", "description": ["A note"]})

    def test_rejects_malformed_and_impossible_due_dates(self):
        for due_date, message in (
            ("2027-2-01", "Due date must use YYYY-MM-DD format"),
            ("2027-02-29", "Due date must be a valid calendar date"),
        ):
            with self.subTest(due_date=due_date), self.assertRaisesRegex(BadRequest, message):
                ticket_details({"title": "Valid", "due_date": due_date})

    def test_accepts_past_due_dates_and_trims_title(self):
        self.assertEqual(
            ticket_details({"title": "  Pay bill  ", "description": "Original notes", "due_date": "2000-02-29"}),
            ("Pay bill", "Original notes", "2000-02-29"),
        )

    def test_accepts_title_only(self):
        self.assertEqual(ticket_details({"title": "Pay bill"}), ("Pay bill", None, None))
