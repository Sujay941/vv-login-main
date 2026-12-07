from datetime import datetime, timezone
from io import BytesIO
from mimetypes import guess_type
from pathlib import Path
import os
import tempfile
import uuid

from dotenv import load_dotenv
from flask import Flask, abort, flash, jsonify, redirect, render_template, request, send_file, send_from_directory, url_for
from gridfs import GridFSBucket
from gridfs.errors import NoFile
from PIL import Image, UnidentifiedImageError
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from werkzeug.utils import secure_filename


APP_DIR = Path(__file__).resolve().parent
ROOT_DIR = APP_DIR.parent
load_dotenv(APP_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")

UPLOAD_DIR = Path(os.getenv("PLANTCARE_UPLOAD_DIR", Path(tempfile.gettempdir()) / "plantcare-ai-uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_UPLOAD_BYTES = 8 * 1024 * 1024
DEMO_SCANS = {}
mongo_client = None

app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("FLASK_SECRET_KEY", "local-demo-only-change-before-deploy")
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES

DISEASES = [
    {
        "name": "Tomato Early Blight",
        "host": "Tomato",
        "summary": "A common fungal disease that often begins on older leaves.",
        "symptoms": "Brown spots with concentric rings; yellowing around affected tissue.",
        "treatment": "Remove affected leaves, keep foliage dry, and use a locally approved fungicide when appropriate.",
        "first_steps": [
            "Remove affected leaves and dispose of them away from the crop.",
            "Water at soil level and improve airflow around the plant.",
            "Check nearby plants for similar symptoms.",
        ],
        "severe_cases": [
            "Ask a local agricultural extension service to confirm the cause.",
            "If a fungicide is recommended, use only a locally approved product and follow its label.",
        ],
        "prevention": "Rotate crops, space plants for airflow, and water near the soil rather than over leaves.",
    },
    {
        "name": "Tomato Leaf Mold",
        "host": "Tomato",
        "summary": "A leaf disease favored by humid conditions and poor airflow.",
        "symptoms": "Pale patches on upper leaf surfaces and olive-green growth underneath.",
        "treatment": "Improve ventilation, remove badly affected foliage, and follow local disease guidance.",
        "first_steps": [
            "Remove badly affected leaves and avoid handling wet foliage.",
            "Increase spacing and ventilation around the plant.",
            "Water near the soil and monitor new growth.",
        ],
        "severe_cases": [
            "Have a local plant-health professional verify the diagnosis.",
            "Follow local guidance for any treatment; do not apply unapproved products.",
        ],
        "prevention": "Avoid prolonged leaf wetness and maintain generous spacing between plants.",
    },
    {
        "name": "Tomato Healthy Leaf",
        "host": "Tomato",
        "summary": "Reference entry for leaves without visible disease symptoms.",
        "symptoms": "Even green color and no spreading lesions or unusual patches.",
        "treatment": "No disease treatment indicated. Continue routine plant care and monitoring.",
        "first_steps": [
            "Continue routine watering and check the plant during regular care.",
            "Keep tools clean and avoid unnecessary pesticide use.",
        ],
        "severe_cases": [
            "If symptoms appear or spread, photograph them and seek local expert advice.",
        ],
        "prevention": "Keep checking new growth and use clean tools when pruning.",
    },
]


def get_scans_collection():
    global mongo_client
    uri = os.getenv("MONGODB_URI")
    if not uri:
        return None
    try:
        if mongo_client is None:
            mongo_client = MongoClient(uri, serverSelectionTimeoutMS=1200)
        mongo_client.admin.command("ping")
        database = os.getenv("MONGODB_DATABASE", "plantcare_ai")
        return mongo_client[database]["assessments"]
    except PyMongoError:
        return None


def mongo_connected():
    return get_scans_collection() is not None


def find_scan(scan_id):
    collection = get_scans_collection()
    if collection is not None:
        try:
            scan = collection.find_one({"_id": scan_id})
            if scan:
                return scan
        except PyMongoError:
            pass
    return DEMO_SCANS.get(scan_id)


@app.context_processor
def inject_nav_state():
    return {"current_path": request.path}


@app.get("/")
def home():
    collection = get_scans_collection()
    recent_scans = []
    if collection is not None:
        try:
            recent_scans = list(collection.find().sort("created_at", -1).limit(4))
        except PyMongoError:
            recent_scans = []
    return render_template("home.html", recent_scans=recent_scans, mongo_available=collection is not None)


@app.get("/signin")
def signin():
    return render_template("signin.html")


@app.get("/history")
def history():
    return render_template("history.html")


@app.route("/upload", methods=["GET", "POST"])
def upload():
    if request.method == "GET":
        return render_template("upload.html", mongo_available=mongo_connected())

    image_file = request.files.get("leaf_image")
    if not image_file or not image_file.filename:
        flash("Choose a leaf image to continue.", "error")
        return redirect(url_for("upload"))

    original_name = secure_filename(image_file.filename)
    extension = original_name.rsplit(".", 1)[-1].lower() if "." in original_name else ""
    if extension not in ALLOWED_EXTENSIONS:
        flash("Use a JPG, PNG, or WebP image.", "error")
        return redirect(url_for("upload"))

    try:
        image_file.stream.seek(0)
        with Image.open(image_file.stream) as image:
            image.verify()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        flash("That file could not be read as an image. Try another photo.", "error")
        return redirect(url_for("upload"))

    image_file.stream.seek(0)
    image_bytes = image_file.read()
    scan_id = uuid.uuid4().hex
    image_name = f"{scan_id}.{extension}"
    scan = {
        "_id": scan_id,
        "original_filename": original_name,
        "image_filename": image_name,
        "disease": "Tomato Early Blight",
        "demo_confidence": "94.2% (simulated; not model confidence)",
        "confidence": 94.2,
        "risk": "Moderate risk",
        "model_status": "simulated",
        "illustrative_sample": request.form.get("illustrative_sample") == "true",
        "created_at": datetime.now(timezone.utc),
    }

    collection = get_scans_collection()
    if collection is not None:
        bucket = GridFSBucket(collection.database)
        image_file_id = None
        try:
            image_file_id = bucket.upload_from_stream(
                image_name,
                image_bytes,
                metadata={"scan_id": scan_id, "content_type": image_file.mimetype},
            )
            scan["image_file_id"] = image_file_id
            scan["image_storage"] = "gridfs"
            scan["saved_to_mongo"] = True
            collection.insert_one(scan.copy())
        except PyMongoError:
            if image_file_id is not None:
                try:
                    bucket.delete(image_file_id)
                except (PyMongoError, NoFile):
                    pass
            (UPLOAD_DIR / image_name).write_bytes(image_bytes)
            scan["image_storage"] = "local_demo"
            scan["saved_to_mongo"] = False
    else:
        (UPLOAD_DIR / image_name).write_bytes(image_bytes)
        scan["image_storage"] = "local_demo"
        scan["saved_to_mongo"] = False
    DEMO_SCANS[scan_id] = scan
    return redirect(url_for("result", scan_id=scan_id))


@app.get("/result/<scan_id>")
def result(scan_id):
    scan = find_scan(scan_id)
    if scan is None:
        abort(404)
    disease = next((entry for entry in DISEASES if entry["name"] == scan["disease"]), DISEASES[0])
    scan.setdefault("saved_to_mongo", False)
    scan.setdefault("confidence", 94.2)
    scan.setdefault("risk", "Moderate risk")
    return render_template("result.html", scan=scan, disease=disease)


@app.get("/library")
def library():
    return render_template("library.html", diseases=DISEASES)


@app.get("/about")
def about():
    return render_template("about.html")


@app.get("/uploads/<filename>")
def uploaded_image(filename):
    if not secure_filename(filename) or Path(filename).name != filename:
        abort(404)
    collection = get_scans_collection()
    if collection is not None:
        try:
            scan = collection.find_one({"image_filename": filename})
            if scan and scan.get("image_file_id"):
                with GridFSBucket(collection.database).open_download_stream(scan["image_file_id"]) as image_stream:
                    image_bytes = image_stream.read()
                    content_type = (image_stream.metadata or {}).get("content_type")
                return send_file(
                    BytesIO(image_bytes),
                    mimetype=content_type or guess_type(filename)[0] or "application/octet-stream",
                    download_name=filename,
                )
        except (PyMongoError, NoFile):
            pass
    return send_from_directory(UPLOAD_DIR, filename)


@app.get("/health")
def health():
    connected = mongo_connected()
    return jsonify({"status": "ok", "mongodb": "connected" if connected else "unavailable", "model": "demo-only"}), 200


@app.errorhandler(413)
def upload_too_large(_error):
    flash("Images must be 8 MB or smaller.", "error")
    return redirect(url_for("upload"))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5000")), debug=os.getenv("FLASK_DEBUG") == "1")