# Project Plan

**Status**: In Progress
**Created**: 2026-12-04
**Mode**: AUGMENT

---

## 1. Project Overview

**Goal**: Build a polished, accessible student verification portal that lets applicants submit and track verification requests, lets authorized reviewers inspect and update applications, and preserves existing account sign-in and profile behavior.

**App Type**: SPA + API

**API Login**: Yes

**Mode**: AUGMENT

**Deployment Plan**: No deployment plan found

---

## 2. Backend - Express

> One stack section per service: the existing Express API will be preserved and extended with verification application workflows.

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Runtime** | Bun |
| **Framework** | Express (existing custom framework) |
| **Package Manager** | npm |
| **Test Runner** | bun:test |
| **Mocking Library** | bun:test.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

> The API remains the repository's custom Express server rather than Azure Functions. Authentication is role-aware: students can create and track their own applications, and authorized reviewers can list and update submissions.

---

## 3. Frontend - Web App

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

---

## 4. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|-------------|---------------------|----------------------|----------------|
| MongoDB | Persistent storage for users, verification applications, documents metadata, and status history | MONGODB_URI | mongodb://localhost:27017/vv-verification | Essential |

---

## 5. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend, backend | ✅ | v26.13.1 |
| npm | frontend, backend | ✅ | 11.20.0 |
| Bun | backend | ✅ | 1.4.5 |
| MongoDB Atlas or MongoDB local instance | backend | ❓ | MongoDB connection and instance version could not be confirmed |

> All ❓ tools and services should be double-checked before running or deploying the project.

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Chrome | frontend | ✅ | Detected at C:\Program Files\Google\Chrome\Application\chrome.exe |
| Docker Compose | backend | ❓ | Docker Compose could not be confirmed |

---

## 6. Design System & UI

**Component Library**: Fluent UI v9

**Style Direction**: A trustworthy, modern student-services portal with a calm academic palette, clear verification progress, readable dense information, strong form focus states, and restrained elevation.

**Typography**: Segoe UI Variable, Segoe UI, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#1F4E79` | Primary actions, active navigation, verification steps |
| `accent` | `#2A9D8F` | Positive highlights, approved states, progress accents |
| `surface` | `#F4F7FB` | Application page and section backgrounds |
| `text` | `#172033` | Headings, labels, and primary content |
| `muted` | `#64748B` | Helper text, timestamps, and secondary metadata |
| `border` | `#D7E0EA` | Form fields, cards, tables, and dividers |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Sign In | `/` | Authenticate students or reviewers and create an account | split(a|b) + form |
| Verification Dashboard | `/dashboard` | Show application status, recent updates, and next required actions | header, nav, main, card-list, table |
| New Application | `/applications/new` | Capture student identity and verification details | header, nav, form, action-bar |
| Application Detail | `/applications/:id` | Review one student's submitted information and status history | header, nav, two-column(a+b), action-bar, tabs |
| Review Queue | `/review` | Let authorized reviewers prioritize and update pending applications | header, nav, table, actions |

### Sample Content

Sign In — account:
| Full Name | Email | Department | Role |
|-----------|-------|------------|------|
| Maya Nair | maya.nair@university.edu | Computer Science | Student |
| Dr. Arun Iyer | arun.iyer@university.edu | Student Affairs | Reviewer |

Verification Dashboard — application:
| Student | Application | Submitted | Status | Next Action |
|---------|-------------|-----------|--------|-------------|
| Maya Nair | Undergraduate identity verification | 2026-11-28 | Under Review | Upload enrollment letter |
| Maya Nair | Address verification | 2026-11-19 | Approved | No action needed |

New Application — field:
| Field | Default |
|-------|---------|
| Full name | Maya Nair |
| University email | maya.nair@university.edu |
| Department | Computer Science |
| Student ID | STU-2026-1042 |
| Verification type | Identity and enrollment |

Application Detail — application:
| Record | Value |
|--------|-------|
| Applicant | Maya Nair |
| Application ID | VER-2026-1042 |
| Submitted | November 28, 2026 |
| Status | Under Review |
| Reviewer | Dr. Arun Iyer |
| Required update | Enrollment letter |

Review Queue — application:
| Applicant | Student ID | Type | Submitted | Status |
|----------|------------|------|-----------|--------|
| Maya Nair | STU-2026-1042 | Enrollment | 2026-11-28 | Needs documents |
| Liam Chen | STU-2026-0871 | Identity | 2026-11-27 | Under Review |
| Sofia Patel | STU-2026-0918 | Address | 2026-11-26 | Ready for approval |
| Noah Williams | STU-2026-1123 | Enrollment | 2026-11-25 | Approved |

---

## 7. Project Structure

```
project-root/
├── .azure/
│   └── project-plan.md
├── .env.example
├── package.json
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── api/
│       │   └── client.ts
│       ├── components/
│       ├── pages/
│       │   ├── SignIn.tsx
│       │   ├── VerificationDashboard.tsx
│       │   ├── NewApplication.tsx
│       │   ├── ApplicationDetail.tsx
│       │   └── ReviewQueue.tsx
│       └── hooks/
└── backend/
    ├── package.json
    ├── server.ts
    ├── routes/
    ├── models/
    ├── services/
    ├── middleware/
    └── tests/
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|--------------|---------------|--------------|
| 1 | GET | `/api/health` | Health check | — | `{ status, services }` | 200, 503 |
| 2 | POST | `/api/signup` | Create a student or reviewer account | `{ name, email, department, password, role? }` | `{ message, user }` | 201, 400, 409, 500 |
| 3 | POST | `/api/login` | Authenticate a user | `{ email, password }` | `{ message, user }` | 200, 400, 401, 500 |
| 4 | PATCH | `/api/account` | Update the signed-in user's profile | `{ currentEmail, name, email, department, currentPassword, newPassword?, confirmPassword? }` | `{ message, user }` | 200, 400, 401, 409, 500 |
| 5 | DELETE | `/api/account` | Delete the signed-in user's account | `{ email, password }` | `{ message }` | 200, 400, 401, 500 |
| 6 | GET | `/api/applications` | List applications visible to the signed-in role | — | `{ applications }` | 200, 401, 403, 500 |
| 7 | POST | `/api/applications` | Submit a student verification application | `{ type, studentId, fullName, universityEmail, department }` | `{ application }` | 201, 400, 401, 422, 500 |
| 8 | GET | `/api/applications/:id` | Retrieve one visible application and status history | — | `{ application, history }` | 200, 401, 403, 404, 500 |
| 9 | PATCH | `/api/applications/:id/status` | Reviewer updates verification status and notes | `{ status, note }` | `{ application, history }` | 200, 400, 401, 403, 404, 409, 500 |

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create MongoDB migrations or seed documents
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
