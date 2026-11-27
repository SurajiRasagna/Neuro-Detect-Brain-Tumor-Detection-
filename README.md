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

## Tech Stack

- Python / Flask
- Ultralytics YOLO
- SQLite
- Pillow, OpenCV, NumPy
- ReportLab (PDF reports)
- HTML/CSS/JavaScript front end

## Disclaimer

This project is intended for research and educational purposes only. It must not be used for real clinical diagnosis or treatment decisions.
