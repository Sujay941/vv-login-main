# PlantCareAI

An isolated Flask plant-care prototype. The existing student-verification app in the repository root is unchanged.

## Run on Windows

From this directory, create and activate a virtual environment, then install dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Copy `.env.example` to `.env`, set `MONGODB_URI` to a MongoDB database you intend to use, then start the app:

```powershell
Copy-Item .env.example .env
python app.py
```

Open http://127.0.0.1:5000. The `/health` endpoint reports MongoDB connectivity and model status. If MongoDB is unavailable, the pages still run, but the result is held in local demo memory and visibly marked as not saved.

## Model status

No trained model is included. Every uploaded image currently leads to a fixed **simulated** Tomato Early Blight example. The displayed `94.2%` is not model confidence or accuracy. The result page labels this prominently. Do not use the prototype for diagnosis or treatment decisions.

The upload page's bundled leaf is an illustration, not a photograph. For model evaluation, train and validate against documented data, test on held-out PlantVillage images, and separately assess real photos outside that dataset. Do not combine those results or claim field accuracy without evidence.

## Data

When MongoDB is reachable, assessment records are saved in the `assessments` collection of the `plantcare_ai` database (or the database named by `MONGODB_DATABASE`), and image binaries are stored in MongoDB GridFS. Assessment records reference their GridFS image IDs. If MongoDB is unavailable, the demo temporarily stores the image in the operating system's temp directory, clearly reports that the assessment was not saved, and loses that fallback record when the process exits. Configure access control, backups, and retention before deployment.

Run the route tests with:

```powershell
python -m unittest -v test_app.py
```