from pathlib import Path

from flask import Flask, current_app
from werkzeug.exceptions import HTTPException

from . import db, sprints, tickets


def create_app(config=None):
    app = Flask(__name__, static_folder=None)
    app.config["DATABASE"] = Path(app.instance_path) / "life2027.sqlite3"
    if config is not None:
        app.config.update(config)

    app.teardown_appcontext(db.close_db)
    app.register_blueprint(sprints.routes)
    app.register_blueprint(tickets.routes)
    app.register_error_handler(HTTPException, json_error)

    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    with app.app_context():
        db.migrate(db.get_db())

    return app


def json_error(error):
    response = error.get_response()
    response.set_data(current_app.json.dumps({"error": error.description}))
    response.mimetype = "application/json"
    return response
