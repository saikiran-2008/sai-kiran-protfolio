import json, os, re, secrets, sqlite3, time
from pathlib import Path
from flask import Flask, abort, jsonify, render_template, request, session

ROOT = Path(__file__).parent
app = Flask(__name__)
app.config.update(SECRET_KEY=os.environ.get("SECRET_KEY") or secrets.token_hex(32),
                  MAX_CONTENT_LENGTH=16_000, SESSION_COOKIE_SAMESITE="Lax",
                  SESSION_COOKIE_SECURE=os.environ.get("HTTPS") == "1")
hits = {}

def db():
    (ROOT / "instance").mkdir(exist_ok=True)
    con = sqlite3.connect(ROOT / "instance/messages.db")
    con.execute("CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, at TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, email TEXT, subject TEXT, message TEXT)")
    return con

@app.get("/")
def home():
    session.setdefault("csrf", secrets.token_urlsafe(24))
    has = lambda p: (ROOT / "static" / p).is_file()
    return render_template("index.html", c=json.loads((ROOT / "content.json").read_text("utf-8")),
        csrf=session["csrf"], model=has("models/avatar.glb"),
        photo=has("img/profile.jpg"), cv=has("cv/resume.pdf"))

@app.post("/contact")
def contact():
    token = request.headers.get("X-CSRF-Token", "")
    if not session.get("csrf") or not secrets.compare_digest(token.encode(), session["csrf"].encode()):
        abort(403)
    data = request.get_json(silent=True)
    if not isinstance(data, dict): abort(400)
    if data.get("website"): return jsonify(ok=True)  # spam honeypot
    limits = {"name": 80, "email": 120, "subject": 150, "message": 3000}
    v = {k: str(data.get(k, "")).strip() for k in limits}
    if any(not v[k] or len(v[k]) > n for k, n in limits.items()):
        return jsonify(error="Fill in every field within its length limit."), 400
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v["email"]):
        return jsonify(error="Enter a valid email address."), 400
    now, ip = time.time(), request.remote_addr
    recent = [t for t in hits.get(ip, []) if now - t < 600]
    if len(recent) >= 5: return jsonify(error="Too many messages. Try again in 10 minutes."), 429
    hits[ip] = recent + [now]
    con = db()
    with con:
        con.execute("INSERT INTO messages(name,email,subject,message) VALUES(?,?,?,?)", tuple(v.values()))
    con.close()
    return jsonify(ok=True)

if __name__ == "__main__":
    app.run()
