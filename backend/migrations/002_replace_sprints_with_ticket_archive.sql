CREATE TABLE tickets_new (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT,
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'todo'
        CHECK (status IN ('todo', 'in_progress', 'done')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    completed_at TEXT,
    archived_at TEXT,
    CHECK ((status = 'done') = (completed_at IS NOT NULL)),
    CHECK (archived_at IS NULL OR status = 'done')
);

INSERT INTO tickets_new (id, title, description, due_date, status, created_at, completed_at)
SELECT id, title, description, due_date, status, created_at, completed_at
FROM tickets;

DROP TABLE tickets;
DROP TABLE sprints;
ALTER TABLE tickets_new RENAME TO tickets;
