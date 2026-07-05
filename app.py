from flask import Flask

app = Flask(__name__)


@app.route("/")
def hello():
    return "<h1>Ahoj světe!</h1><p>Toto je moje první Flask aplikace.</p>"


@app.route("/info")
def info():
    return {"app": "Flask app", "version": "1.0.0", "author": "Jangerhart"}


if __name__ == "__main__":
    import os
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
