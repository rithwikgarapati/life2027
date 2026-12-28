CREATE TABLE sprints (
    id INTEGER PRIMARY KEY,
    start_date TEXT NOT NULL UNIQUE,
    end_date TEXT NOT NULL,
    CHECK (start_date <= end_date)
);

CREATE TABLE tickets (
    id INTEGER PRIMARY KEY,
    sprint_id INTEGER NOT NULL REFERENCES sprints(id),
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT,
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'todo'
        CHECK (status IN ('todo', 'in_progress', 'done')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT,
    CHECK ((status = 'done') = (completed_at IS NOT NULL))
);

CREATE INDEX tickets_by_sprint ON tickets (sprint_id);
