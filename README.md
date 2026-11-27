# NeuroDetect — Brain Tumor Detection

An AI-assisted brain tumor detection web application built with **Flask** and **YOLO (Ultralytics)**. Users can register, upload MRI scans, run detection, review annotated results, browse their history, and export PDF reports.

> This is an AI-assisted research prototype, **not** a standalone clinical diagnostic system.

## Features

- User registration and login (hashed passwords)
- Dashboard with analysis overview
- MRI image upload and YOLO-based tumor detection
- Annotated result viewer
- Per-user analysis history
- PDF report generation
- Profile management
- Admin dashboard
- SQLite database (created automatically on first run)
- Custom 3D/animated UI with SVG icon assets

## Project Structure

```
app.py              Flask application and routes
requirements.txt    Python dependencies
models/best.pt      Trained YOLO model
templates/          Jinja2 HTML templates
static/css/         Stylesheets
static/js/          JavaScript (3D scenes, viewers, UI)
static/icons/       SVG icon assets
static/uploads/     Uploaded MRI images (git-ignored)
static/results/     Annotated results (git-ignored)
reports/            Generated PDF reports (git-ignored)
instance/           SQLite database (git-ignored)
```

## Setup

1. Clone the repository.
2. Create and activate a Python virtual environment:

   ```bash
   python -m venv .venv
   # Windows
   .venv\Scripts\activate
   # macOS / Linux
   source .venv/bin/activate
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Place the trained YOLO model at `models/best.pt` (included in this repository).
5. Run the app:

   ```bash
   python app.py
   ```

6. Open <http://127.0.0.1:5000> in your browser.

## Demo Admin Account

- **Email:** `admin@neurodetect.local`
- **Password:** `Admin@123`

Change the demo password and secret key before any real deployment.

## Deployment on Render

This repository includes a `render.yaml` blueprint, so Render can configure the
service automatically.

1. Sign in at <https://dashboard.render.com> and choose **New → Blueprint**.
2. Connect your GitHub account and select this repository.
3. Approve the detected `render.yaml` and click **Apply**.
4. Wait for the build (installs CPU-only PyTorch + dependencies) and the first deploy.

The blueprint runs:

```bash
gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 300
```

**Important notes**

- `SECRET_KEY` is generated automatically by the blueprint. Do not commit a real key.
- Render's filesystem is ephemeral: the SQLite database, uploaded images and generated
  PDFs are reset on every deploy or restart. Use a Render Postgres database and object
  storage if you need permanent data.
- YOLO + PyTorch need a fair amount of RAM. If the instance runs out of memory on the
  free plan, upgrade the service to a larger instance type.
- Free instances sleep after inactivity, so the first request after a while is slow
  (the model reloads on startup).

### Manual setup (alternative)

If you prefer to create the service by hand: runtime **Python 3**, build command
`pip install -r requirements.txt`, start command the `gunicorn` line above, and set
`SECRET_KEY` as an environment variable.

## Tech Stack

- Python / Flask
- Ultralytics YOLO
- SQLite
- Pillow, OpenCV, NumPy
- ReportLab (PDF reports)
- HTML/CSS/JavaScript front end

## Disclaimer

This project is intended for research and educational purposes only. It must not be used for real clinical diagnosis or treatment decisions.
