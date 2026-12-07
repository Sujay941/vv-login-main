# PlantCareAI Integration Plan

## Backend
- Project: `plantcare/`
- Framework: Flask 3
- Run command: `python app.py` from `plantcare/` (or `python plantcare/app.py` from workspace root)
- Port: `5000`
- Health: `GET /health`
- Production build: none; install `plantcare/requirements.txt`

## Frontend
- Project: server-rendered Flask/Jinja templates in `plantcare/templates/`
- Static assets: `plantcare/static/`
- Build command: none
- Pages: `/`, `/upload`, `/result/<scan_id>`, `/library`, `/about`
- API seam: none; the Flask routes are server-rendered. Preserve server-side rendering and template/static asset split.

## API routes
- `GET /` - home and recent assessments
- `GET|POST /upload` - image selection, validation, simulated assessment, persistence
- `GET /result/<scan_id>` - assessment result
- `GET /library` - disease-library content
- `GET /about` - project and model-integrity information
- `GET /uploads/<filename>` - GridFS or local-demo image
- `GET /health` - Flask, MongoDB, and model status

## Database
- Type: MongoDB
- GridFS: assessment image binaries
- Collection: `assessments`
- Database env: `MONGODB_DATABASE`
- Connection env: `MONGODB_URI`
- Migration tool: none required
- Explicit requirement: create migrations/seed data for the integrate phase? **No.** Keep disease-library content static application data unless a later plan changes it.
- MongoDB unavailable behavior: local temporary file fallback plus in-memory demo scan state; clearly report that the result was not saved.

## Shared types
- No shared package exists. The Jinja template model is local to `plantcare/app.py`.

## Model and safety
- No trained model is integrated. Keep every prediction unmistakably labeled as simulated.
- Preserve the fixed 94.2% example only as `demo_confidence`, never as model confidence or accuracy.
- Do not add seed data or diagnosis claims.

## Services
- Essential: Flask app, image validation, MongoDB/GridFS persistence, health endpoint.
- Enhancement: real trained-model inference (not present in this approved plan implementation); no enhancement fallback may present generated output as a real model result.
