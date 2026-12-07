# PlantCareAI Project Plan

**Status**: Awaiting Integration
**Created**: 2026-12-04
**Mode**: Replace existing student-verification plan

---

## 1. Project Overview

**Goal**: Build a Flask website that helps users submit plant-leaf images, view a disease assessment and practical care guidance, and browse a disease library and project information.

**Pages**: Home (leaf illustration and how it works), image upload with preview, assessment results, disease library, and About.

**Backend**: Flask (Python)
**Persistence**: MongoDB
**Model**: A trained image-classification model; training framework, supported classes, and deployment format are to be confirmed during implementation.

> Workspace status: the checked-out source currently contains a React/Vite frontend and Express/TypeScript backend for student verification. It does not currently implement the Flask PlantCareAI application or establish that a trained plant-disease model is available. This plan describes the requested target, not verified existing behavior.

---

## 2. Demo and Model Integrity

`PlantCareAI_demo.mp4` is a walkthrough of the website's pages and interactions. Its displayed **Tomato Early Blight, 94.2%** result is fixed/simulated, and the sample leaf is a generated drawing. The video is not evidence that a trained model exists, that the prediction is correct, or that the system achieves 94.2% accuracy.

Until a trained model is integrated, any placeholder assessment must be clearly labeled as simulated in the interface and must not be presented as a real diagnosis or model confidence.

For a genuine model demo:

- Train and evaluate the model using a documented dataset and held-out test data.
- Test with real PlantVillage leaf images and a separate set of real photos taken outside the dataset; report these results separately.
- Record the running application using Xbox Game Bar (`Win + G`) or OBS Studio, and do not imply that dataset results guarantee performance on field photos.
- Report dataset composition, class coverage, evaluation method, and limitations alongside any accuracy metrics.

---

## 3. Data and Persistence

MongoDB is the application's persistence layer. Store assessment records and the metadata needed to review them, such as image reference, predicted class, model confidence (only when produced by the real model), model version, and creation time. Store uploaded image binaries in MongoDB GridFS and reference their file IDs from assessment records. Store disease-library content in MongoDB only if it is intended to be managed dynamically; otherwise it may remain application data. Any local temporary storage used while MongoDB is unavailable is non-persistent demo fallback, not the source of truth.

Use a `MONGODB_URI` environment variable. Keep credentials out of source control, validate database connectivity at startup or through a health endpoint, and define behavior for unavailable storage.

---

## 4. Core User Flows

1. A visitor learns how the tool works from the home page.
2. The visitor selects a leaf image and sees a preview before submitting it.
3. The application returns either a real model assessment or an unmistakably labeled demo placeholder. The result view explains symptoms, treatment, prevention, and other possible diseases without presenting those suggestions as certainty.
4. The visitor browses the disease library and About page.
5. Assessment data is persisted in MongoDB according to the agreed image-retention policy.

---

## 5. Requirements and Acceptance Criteria

- Upload accepts supported image formats, enforces size limits, and handles invalid or unreadable files with a useful error.
- The upload page displays the selected image preview and supports replacing it before submission.
- Real predictions come only from the integrated trained model. The fixed Tomato Early Blight response is never represented as a model prediction.
- Result content distinguishes model output from informational care guidance and communicates uncertainty and limitations.
- MongoDB persistence records assessment metadata; credentials and uploaded files are handled according to the approved security and retention design.
- Home, upload, result, disease-library, and About pages work on desktop and mobile.
- Evaluation reports distinguish held-out dataset testing from tests on photos outside the training dataset. No accuracy claim is based on the simulated walkthrough.

---

## 6. Open Decisions

- Confirm whether this repository is to be migrated from the existing React/Express student portal or whether PlantCareAI belongs in a separate project.
- Select the model architecture, training framework, supported plant/disease classes, dataset version, and inference runtime.
- Decide whether uploaded images are stored in MongoDB, object storage, or transiently, and establish consent and retention rules.
- Confirm whether disease-library entries are static application content or MongoDB-managed records.
- Define model evaluation thresholds and the format for publishing real-world test results.

---

## 7. Implementation Sequence

1. Resolve the repository/project mismatch and confirm the target architecture.
2. Implement the Flask application pages and secure image-upload flow.
3. Define MongoDB collections and assessment persistence.
4. Train, evaluate, and integrate the model; keep placeholder behavior explicitly labeled until this is complete.
5. Test upload errors, persistence, model behavior, and responsive page flows.
6. Produce a new screen recording from the running app and publish only metrics supported by documented evaluation.