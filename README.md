# Launchpad — Internship Application Tracker

A local-first dashboard for managing an internship search. Organize applications by stage, review upcoming deadlines and follow-ups, keep notes, and export a CSV. The demo uses entirely fictional companies and records.

## Run locally
Requires Node 20+ (or 22+), npm and Python 3.10+.

```sh
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn backend.main:app --port 8000
```

Open http://127.0.0.1:8000. The FastAPI server serves the built React UI and JSON API from the same origin. For development, keep the API running on port 8000 and run `npm run dev` in another terminal. Vite proxies API requests. Use `TRACKER_DB` to select a different SQLite file. Delete the local database only if you explicitly want to reset the demo to its initial fictional records.

## Features
- Kanban pipeline with five stages and alternative table view
- Add, edit, delete and annotate applications; save dates
- Search and filter records, at-a-glance status counts, seven-day and overdue follow-ups
- Persistent SQLite storage, server-side validation, CSV export using spreadsheet-injection protection
- Responsive dashboard, clear loading and error states

## Architecture
React + TypeScript renders the application state; Vite builds static assets. The client uses HTTP fetch against FastAPI's JSON endpoints. Pydantic validates incoming payloads. SQLite stores data in a local file, with parameterized SQL and transactions. This project is deliberately a single-user local demo, **not** a secure multi-user web service.

| Endpoint | Purpose |
| --- | --- |
| GET /api/applications | List applications |
| POST /api/applications | Create |
| PUT /api/applications/{id} | Replace an application |
| DELETE /api/applications/{id} | Remove |
| GET /api/export | Download CSV |
| GET /docs | Interactive API documentation |

A production implementation would add account authentication, per-user authorization, audit history, CSRF protections when using cookies, and deployment monitoring. For parallel users, migrate the schema to PostgreSQL with versioned migrations, use a connection pool, replace SQLite placeholders with driver-specific bindings, adapt generated IDs to PostgreSQL identity columns and add tenant-scoped indexes.

## Verification
```sh
npm run build
python -m unittest discover -s tests -v
```
API tests use a temporary database and verify CRUD, persistence, validation and CSV export. No real accounts or credentials are needed.

## Portfolio context
An AI-assisted learning project. Review the code, understand its design, and make your own improvements before describing your contribution to recruiters. The fictional records illustrate the features; no applications were submitted or sent by this app.

The optional `tests/smoke_browser.py` Playwright test also verifies adding, reloading, editing, filtering and deleting a record in the production browser UI. Run against a fresh disposable database; the script creates and deletes a sample record.

### Preview
![Desktop pipeline](screenshot.png)

![Mobile pipeline](screenshot-mobile.png)
