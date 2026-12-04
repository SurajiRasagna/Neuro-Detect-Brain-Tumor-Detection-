from pathlib import Path
from datetime import datetime
from functools import wraps
import os
import uuid
import sqlite3

import cv2

from flask import Flask, render_template, request, redirect, url_for, flash, session, send_file, send_from_directory, abort
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from ultralytics import YOLO
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from wellness import create_wellness_blueprint, init_wellness_db

BASE = Path(__file__).resolve().parent


def _load_env_file(env_path: Path) -> None:
    """Load environment variables from .env using python-dotenv or a minimal fallback."""
    if not env_path.is_file():
        return
    try:
        from dotenv import load_dotenv

        load_dotenv(env_path, override=False)
        return
    except ImportError:
        pass

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


_load_env_file(BASE / ".env")
DB = Path(os.environ.get("NEURODETECT_DB") or (BASE / "instance" / "neurodetect.db"))
UPLOADS = BASE / "static" / "uploads"
RESULTS = BASE / "static" / "results"
REPORTS = BASE / "reports"
MODEL = BASE / "models" / "best.pt"

for p in [UPLOADS, RESULTS, REPORTS, DB.parent]:
    p.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "replace-with-a-long-random-secret-key")
ALLOWED = {"jpg", "jpeg", "png", "webp"}

def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    con = db()
    con.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'patient',
        created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS analyses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        patient_name TEXT NOT NULL,
        patient_id TEXT NOT NULL,
        original_file TEXT NOT NULL,
        result_file TEXT NOT NULL,
        status TEXT NOT NULL,
        confidence REAL NOT NULL,
        detections INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id)
    );
    """)
    # Demo admin account. Change/remove for production.
    admin = con.execute("SELECT id FROM users WHERE email=?", ("admin@neurodetect.local",)).fetchone()
    if not admin:
        con.execute(
            "INSERT INTO users(name,email,password,role,created_at) VALUES(?,?,?,?,?)",
            ("NeuroDetect Admin", "admin@neurodetect.local",
             generate_password_hash("Admin@123"), "admin",
             datetime.now().isoformat(timespec="seconds"))
        )
    con.commit()
    con.close()

init_db()
init_wellness_db(db)

model = None
if MODEL.exists():
    model = YOLO(str(MODEL))

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            flash("Please sign in to continue.", "error")
            return redirect(url_for("login"))
        return fn(*args, **kwargs)
    return wrapper

def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("role") != "admin":
            flash("Administrator access required.", "error")
            return redirect(url_for("dashboard"))
        return fn(*args, **kwargs)
    return wrapper

app.register_blueprint(create_wellness_blueprint(db, login_required))

def allowed(name):
    return "." in name and name.rsplit(".",1)[1].lower() in ALLOWED

@app.context_processor
def globals():
    return {"now": datetime.now()}

@app.route("/")
def landing():
    return render_template("landing.html")

@app.route("/register", methods=["GET","POST"])
def register():
    if request.method == "POST":
        name = request.form.get("name","").strip()
        email = request.form.get("email","").strip().lower()
        password = request.form.get("password","")
        if not name or not email or len(password) < 6:
            flash("Enter your name, a valid email, and a password of at least 6 characters.", "error")
            return redirect(url_for("register"))
        con = db()
        try:
            con.execute("INSERT INTO users(name,email,password,created_at) VALUES(?,?,?,?)",
                        (name,email,generate_password_hash(password),datetime.now().isoformat(timespec="seconds")))
            con.commit()
        except sqlite3.IntegrityError:
            con.close()
            flash("An account with that email already exists.", "error")
            return redirect(url_for("register"))
        con.close()
        flash("Account created. Please sign in.", "success")
        return redirect(url_for("login"))
    return render_template("auth.html", mode="register")

@app.route("/login", methods=["GET","POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email","").strip().lower()
        password = request.form.get("password","")
        con = db()
        user = con.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
        con.close()
        if not user or not check_password_hash(user["password"], password):
            flash("Email or password is incorrect.", "error")
            return redirect(url_for("login"))
        session["user_id"] = user["id"]
        session["name"] = user["name"]
        session["role"] = user["role"]
        return redirect(url_for("admin" if user["role"]=="admin" else "dashboard"))
    return render_template("auth.html", mode="login")

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("landing"))

@app.route("/dashboard")
@login_required
def dashboard():
    con = db()
    analyses = con.execute(
        "SELECT * FROM analyses WHERE user_id=? ORDER BY id DESC LIMIT 6",
        (session["user_id"],)
    ).fetchall()
    total = con.execute("SELECT COUNT(*) c FROM analyses WHERE user_id=?", (session["user_id"],)).fetchone()["c"]
    con.close()
    return render_template("dashboard.html", analyses=analyses, total=total)

@app.route("/analysis", methods=["GET","POST"])
@login_required
def analysis():
    if request.method == "GET":
        return render_template("analysis.html")

    if model is None:
        flash("Model missing. Place your trained weights in models/best.pt.", "error")
        return redirect(url_for("analysis"))

    f = request.files.get("mri_image")
    if not f or not f.filename or not allowed(f.filename):
        flash("Upload a JPG, JPEG, PNG or WEBP MRI image.", "error")
        return redirect(url_for("analysis"))

    patient_name = request.form.get("patient_name","Patient").strip() or "Patient"
    patient_id = request.form.get("patient_id","N/A").strip() or "N/A"
    threshold = max(.05, min(float(request.form.get("confidence",".50")), .95))

    token = uuid.uuid4().hex[:12]
    filename = f"{token}_{secure_filename(f.filename)}"
    source = UPLOADS / filename
    f.save(source)

    try:
        r = model.predict(source=str(source), conf=threshold, imgsz=640, verbose=False)[0]
        # Draw the annotated image ourselves; Ultralytics' save=True may not have
        # written its file yet when predict() returns.
        folder = RESULTS / token
        folder.mkdir(parents=True, exist_ok=True)
        output = folder / f"{source.stem}.jpg"
        if not cv2.imwrite(str(output), r.plot()):
            raise RuntimeError("Could not write the annotated image")

        detections = []
        if r.boxes is not None:
            for i in range(len(r.boxes)):
                cls = int(r.boxes.cls[i].item())
                conf = float(r.boxes.conf[i].item())
                detections.append({"label": model.names.get(cls, str(cls)),
                                   "confidence": round(conf*100,2)})

        status = "Tumor region detected" if detections else "No region detected"
        highest = max((d["confidence"] for d in detections), default=0)

        con = db()
        cur = con.execute("""INSERT INTO analyses
            (user_id,patient_name,patient_id,original_file,result_file,status,confidence,detections,created_at)
            VALUES(?,?,?,?,?,?,?,?,?)""",
            (session["user_id"],patient_name,patient_id,filename,
             f"{token}/{output.name}",
             status,highest,len(detections),datetime.now().isoformat(timespec="seconds")))
        analysis_id = cur.lastrowid
        con.commit()
        con.close()

        return redirect(url_for("result", analysis_id=analysis_id))
    except Exception as e:
        app.logger.exception("Prediction error")
        flash(f"Prediction failed: {e}", "error")
        return redirect(url_for("analysis"))

@app.route("/result/<int:analysis_id>")
@login_required
def result(analysis_id):
    con = db()
    row = con.execute("""SELECT a.*,u.name as user_name FROM analyses a
                         JOIN users u ON u.id=a.user_id WHERE a.id=?""",(analysis_id,)).fetchone()
    con.close()
    if not row or (row["user_id"] != session["user_id"] and session.get("role") != "admin"):
        flash("Analysis not found.", "error")
        return redirect(url_for("dashboard"))
    return render_template("result.html", a=row)

@app.route("/history")
@login_required
def history():
    con = db()
    rows = con.execute("SELECT * FROM analyses WHERE user_id=? ORDER BY id DESC",(session["user_id"],)).fetchall()
    con.close()
    return render_template("history.html", analyses=rows)

@app.route("/profile", methods=["GET","POST"])
@login_required
def profile():
    con = db()
    if request.method == "POST":
        name = request.form.get("name","").strip()
        if name:
            con.execute("UPDATE users SET name=? WHERE id=?",(name,session["user_id"]))
            con.commit()
            session["name"] = name
            flash("Profile updated.", "success")
    user = con.execute("SELECT id,name,email,role,created_at FROM users WHERE id=?",(session["user_id"],)).fetchone()
    con.close()
    return render_template("profile.html", user=user)

@app.route("/report/<int:analysis_id>")
@login_required
def report(analysis_id):
    con = db()
    a = con.execute("SELECT * FROM analyses WHERE id=?",(analysis_id,)).fetchone()
    con.close()
    if not a or (a["user_id"] != session["user_id"] and session.get("role") != "admin"):
        return "Not found", 404

    path = REPORTS / f"NeuroDetect_Report_{analysis_id}.pdf"
    c = canvas.Canvas(str(path), pagesize=A4)
    w,h = A4
    c.setFont("Helvetica-Bold", 24)
    c.drawString(50,h-70,"NeuroDetect")
    c.setFont("Helvetica",10)
    c.drawString(50,h-88,"AI-assisted brain MRI analysis report")
    c.line(50,h-100,w-50,h-100)

    y = h-140
    c.setFont("Helvetica-Bold",12); c.drawString(50,y,"Patient information"); y -= 24
    c.setFont("Helvetica",11)
    for label,val in [("Patient name",a["patient_name"]),("Patient ID",a["patient_id"]),
                      ("Analysis date",a["created_at"])]:
        c.drawString(65,y,f"{label}: {val}"); y -= 20

    y -= 10
    c.setFont("Helvetica-Bold",12); c.drawString(50,y,"Model result"); y -= 24
    c.setFont("Helvetica",11)
    c.drawString(65,y,f"Status: {a['status']}"); y -= 20
    c.drawString(65,y,f"Highest detection confidence: {a['confidence']:.2f}%"); y -= 20
    c.drawString(65,y,f"Detection count: {a['detections']}"); y -= 40

    c.setFont("Helvetica-Bold",11); c.drawString(50,y,"Important note"); y -= 20
    c.setFont("Helvetica",9)
    note = ("This report contains an AI-assisted research result. It is not a standalone "
            "medical diagnosis and should be reviewed by a qualified medical professional.")
    c.drawString(65,y,note)
    c.save()
    return send_file(path, as_attachment=True, download_name=path.name)

@app.route("/admin")
@login_required
@admin_required
def admin():
    con = db()
    users = con.execute("SELECT id,name,email,role,created_at FROM users ORDER BY id DESC").fetchall()
    total = con.execute("SELECT COUNT(*) c FROM analyses").fetchone()["c"]
    detected = con.execute("SELECT COUNT(*) c FROM analyses WHERE detections>0").fetchone()["c"]
    con.close()
    return render_template("admin.html", users=users, total=total, detected=detected)

@app.route("/static/results/<path:filename>")
def result_static(filename):
    if (RESULTS / filename).is_file():
        return send_from_directory(RESULTS, filename)
    # Older rows stored only the bare name; the annotated image lives in results/<token>/.
    token = filename.split("_", 1)[0]
    if (RESULTS / token / filename).is_file():
        return send_from_directory(RESULTS / token, filename)
    if (UPLOADS / filename).is_file():
        return send_from_directory(UPLOADS, filename)
    abort(404)

@app.route("/healthz")
def healthz():
    return {"status": "ok", "model_loaded": model is not None}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")), debug=False)
