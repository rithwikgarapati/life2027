import sqlite3
from contextlib import contextmanager
from pathlib import Path

from flask import current_app, g

MIGRATIONS = Path(__file__).with_name("migrations")


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"], autocommit=True)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


def close_db(_error=None):
    connection = g.pop("db", None)
    if connection is not None:
        connection.close()


@contextmanager
def transaction(connection, *, write=False):
    connection.execute("BEGIN IMMEDIATE" if write else "BEGIN")
    try:
        yield
        connection.execute("COMMIT")
    except BaseException:
        if connection.in_transaction:
            connection.execute("ROLLBACK")
        raise


def migrate(connection):
    migrations = sorted(MIGRATIONS.glob("*.sql"))
    with transaction(connection, write=True):
        current_version = connection.execute("PRAGMA user_version").fetchone()[0]
        if current_version > len(migrations):
            raise RuntimeError("Database schema is newer than this app.")
        for version, migration in enumerate(migrations, start=1):
            if int(migration.name.split("_", 1)[0]) != version:
                raise RuntimeError(f"Unexpected migration number in {migration.name}.")
            if version > current_version:
                connection.executescript(migration.read_text(encoding="utf-8"))
                connection.execute(f"PRAGMA user_version = {version}")
