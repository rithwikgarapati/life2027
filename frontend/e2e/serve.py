from pathlib import Path
from tempfile import TemporaryDirectory

from flask import send_from_directory

from backend import create_app

DIST = Path(__file__).resolve().parents[1] / "dist"


if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        app = create_app({"DATABASE": Path(directory) / "tickets.sqlite3"})
        app.add_url_rule("/", "index", lambda: send_from_directory(DIST, "index.html"))
        app.add_url_rule(
            "/assets/<path:filename>", "assets",
            lambda filename: send_from_directory(DIST / "assets", filename),
        )
        app.run(host="127.0.0.1", port=4174)
