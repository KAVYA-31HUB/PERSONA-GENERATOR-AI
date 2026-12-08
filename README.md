# PersonaLab AI — Synthetic User Generation Platform

## Project Overview

PersonaLab AI is a synthetic user generation and product evaluation platform developed as part of the **Infosys Springboard AI Virtual Internship**.

The selected application domain is **Job and Internship Discovery Platform**. Organizations frequently conduct user research, usability testing, and product validation before launching new features, yet recruiting representative real users is often slow and costly. PersonaLab AI helps product teams generate diverse fictional job-seeker personas—complete with demographic, professional, behavioral, and psychological attributes—and simulate interviews, surveys, product evaluations, user journeys, and feedback analytics in one full-stack web workspace.

> **Important Notice:** All personas, interview answers, evaluation scores, journeys, and feedback in PersonaLab AI are **synthetic and simulated**. They do not represent real human users or scientifically validated real-world predictions.

---

## Features Implemented (Milestones 1–4)

### Persona Generation & Behavioral Modeling (Milestones 1 & 2)
- **Synthetic Persona Generation:** Creates fictional job-seeker profiles via custom 5-section input or random sampling (`persona_generator.py`).
- **AI-Based Behavioral Profiling:** Uses the locally running pretrained **Llama 3.2 (3B)** model through **Ollama** (`llama3.2:3b`) to generate natural-language behavioral summaries, with automatic **rule-based fallback** when Ollama is unavailable.
- **Validation & Consistency Checking:** Validates required fields, age-to-experience ranges, attribute conflicts, and consistency between traits and generated behavioral summaries (with automated AI revision if conflicts are detected).
- **Persona Management (CRUD):** Search, filter, sort, inspect, edit, and safely delete personas, synchronized across `synthetic_job_seekers.csv` and SQLite (`personagenerator.db`).
- **Synthetic Interviews & Interaction Memory:** Conducts first-person synthetic interviews via Ollama while retaining up to the last 5 saved turns per persona from `interaction_history.csv` as context (with rule-based keyword fallback).
- **Synthetic Surveys:** Generates structured 5-question survey responses mapped deterministically to persona psychological traits.

### Product Evaluation, Journeys & Feedback (Milestone 3)
- **Multi-Persona Batch Evaluation:** Evaluates product or feature concepts across selected synthetic personas using rule-based scoring (`0–100`) and action outcomes (`Explore`, `Review`, or `Avoid`).
- **User Journey Simulation:** Simulates step-by-step job discovery flows (`Discovered -> Viewed -> Evaluated -> Action`) based on trust, privacy concern, openness, and decision style, rendered as an interactive timeline.
- **Simulated Feedback Capture & Analysis:** Categorizes simulation outcomes into `Positive`, `Neutral`, and `Negative` simulated feedback with concerns and improvement suggestions, and aggregates sentiment distributions.

### Web Dashboard, Analytics & Reporting (Milestone 4)
- **React SaaS Dashboard (`frontend/`):** Multi-page interface built with React, Vite, React Router, and Recharts.
- **FastAPI Backend (`backend/main.py`):** Exposes REST endpoints connecting the web UI to the Milestone 1–3 Python engines, SQLite database, CSV files, and local Ollama service.
- **Analytics & Report Export:** Displays live SQLite KPIs, experience/education/decision-style distributions, score trends, dataset inventory, browser-printable experiment summaries, and downloadable CSV reports.
- **Live System Health Checks:** Verifies backend connectivity, SQLite database status, CSV availability, and local Ollama (`llama3.2:3b`) readiness.

---

## Architecture

```text
+-----------------------------------+
|      React + Vite Frontend        |
|  (http://localhost:5173)          |
|  React Router · Recharts · fetch  |
+-----------------+-----------------+
                  |  HTTP / JSON REST API
                  v
+-----------------------------------+          HTTP POST /api/generate
|         FastAPI Backend           |  +----------------------------------+
|       (backend/main.py)           |->|  Local Ollama Service            |
|  (http://127.0.0.1:8000)          |  |  Model: llama3.2:3b (Pretrained) |
+-----------------+-----------------+  |  (http://localhost:11434)        |
                  |                    +----------------------------------+
                  |  Python module calls
                  v
+-----------------------------------+
|  PersonaGeneratorAI Engines       |
|  - persona_generator.py           |
|  - simulation_engine.py           |
|  - database/db_manager.py         |
+-----------------+-----------------+
                  |
        +---------+---------+
        v                   v
+----------------+  +---------------------------+
| SQLite DB      |  | CSV Persistence           |
| personagenera- |  | synthetic_job_seekers.csv |
| tor.db         |  | interaction_history.csv   |
+----------------+  +---------------------------+
```

**Communication Boundary:** The React frontend communicates **exclusively** with the FastAPI backend over HTTP/JSON (`fetch()` in `frontend/src/api/client.js`, with a Vite `/api` proxy in `frontend/vite.config.js`). The frontend **never** connects directly to SQLite or Ollama.

---

## Technologies Used

- **Frontend:** React 19, Vite 8, JavaScript, React Router (`react-router-dom`), Recharts, Lucide Icons (`lucide-react`)
- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **Core Engines & Data Processing:** Python standard library (`csv`, `sqlite3`, `urllib.request`, `json`), `pandas` (and `pyarrow` for `.parquet` dataset preparation)
- **Database & Storage:** SQLite (`personagenerator.db`) and CSV files (`synthetic_job_seekers.csv`, `interaction_history.csv`)
- **Local AI:** Ollama running the pretrained **Llama 3.2 (3B)** (`llama3.2:3b`) model
- **Testing:** Python `unittest` (`PersonaGeneratorAI/tests/test_persona_generator.py`) and ESLint (`frontend/eslint.config.js`)

---

## Project Structure

```text
PersonaLabAI/
│
├── backend/
│   └── main.py                              # FastAPI REST API integrating M1–M3 engines, SQLite, & Ollama
│
├── frontend/
│   ├── index.html                           # HTML entry point
│   ├── package.json                         # Frontend dependencies and npm scripts
│   ├── vite.config.js                       # Vite configuration and /api proxy to port 8000
│   ├── eslint.config.js                     # ESLint configuration
│   ├── README.md                            # Frontend-specific notes
│   └── src/
│       ├── main.jsx                         # React root mount
│       ├── App.jsx                          # BrowserRouter and page routes
│       ├── index.css                        # Global application and print styles
│       ├── api/client.js                    # Centralized HTTP API client
│       ├── context/                         # Global health & toast state (SystemContext.jsx, useSystem.js)
│       ├── components/                      # Layout.jsx (sidebar/topbar) & UiPrimitives.jsx
│       └── pages/                           # Overview, Personas, PersonaDetail, CreatePersona,
│                                            # InterviewsSurveys, Experiments, Journeys, Feedback,
│                                            # Reports, and SystemStatus pages
│
├── PersonaGeneratorAI/
│   ├── persona_generator.py                 # M1–M2 persona generation, validation, Ollama & interviews/surveys
│   ├── simulation_engine.py                 # M3 rule-based evaluation, user journeys, & feedback simulation
│   ├── run_batch_evaluation.py              # M3 CLI script for batch evaluation
│   ├── run_journey_simulation.py            # M3 CLI script for journey simulation
│   ├── run_feedback_capture.py              # M3 CLI script for feedback capture
│   ├── analyze_feedback.py                  # M3 CLI script for feedback summary
│   ├── test_evaluation.py                   # Evaluation test script
│   ├── verify_feedback.py                   # Feedback verification script
│   ├── verify_milestone3.py                 # M3 SQLite verification script
│   ├── database/
│   │   ├── db_manager.py                    # SQLite schema initialization & persistence helpers
│   │   ├── inspect_persona_traits.py        # Trait inspection helper
│   │   ├── verify_database.py               # Database table/count check
│   │   └── test_*.py                        # Database unit/integration scripts
│   └── tests/
│       └── test_persona_generator.py        # Automated unittest suite (15 tests)
│
├── 01_inspect_dataset.py ... 11_prepare_milestone2_dataset.py  # Dataset inspection & cleaning scripts
├── test_ollama.py                           # Standalone Ollama connectivity test
├── .gitignore                               # Excludes .venv, node_modules, dist, .db, generated CSVs, data/
└── README.md
```

---

## Requirements

- **Python:** 3.9 or newer (developed with Python 3.13)
- **Node.js & npm:** Node.js 20.19+ or 22.12+ (Node.js 24 recommended) (developed with Node.js v24 / npm 11)
- **Ollama:** Installed locally with the `llama3.2:3b` model pulled

---

## Setup and Installation (PowerShell)

### 1. Clone the repository

```powershell
git clone https://github.com/KAVYA-31HUB/PERSONA-GENERATOR-AI.git
cd PERSONA-GENERATOR-AI
```

*(If working on Milestone 4, switch to the `milestone4-development` branch: `git checkout milestone4-development`.)*

### 2. Create and activate a Python virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 3. Install Python dependencies

> **Note:** This repository does not currently include a `requirements.txt` file. Install the backend and dataset-processing dependencies manually inside `.venv`:

```powershell
python -m pip install fastapi uvicorn pydantic pandas pyarrow
```

*(The core CLI modules in `PersonaGeneratorAI/` use only the Python standard library; `fastapi`, `uvicorn`, and `pydantic` are required for `backend/main.py`, and `pandas`/`pyarrow` are required for the dataset scripts.)*

### 4. Install frontend dependencies

Frontend packages are defined in `frontend/package.json` (`react`, `react-dom`, `react-router-dom`, `recharts`, `lucide-react`, `vite`, and ESLint plugins):

```powershell
npm --prefix frontend install
```

### 5. Install Ollama and pull `llama3.2:3b`

1. Download and install Ollama from https://ollama.com/
2. Pull the pretrained model:

```powershell
ollama pull llama3.2:3b
```

3. Verify the Ollama service is running (`http://localhost:11434`):

```powershell
ollama list
```

*(If the service is not running, start it with `ollama serve`.)*

### 6. Initialize the local SQLite database and CSV files

Generated runtime data (`PersonaGeneratorAI/database/personagenerator.db`, `PersonaGeneratorAI/synthetic_job_seekers.csv`, `PersonaGeneratorAI/interaction_history.csv`) and raw datasets (`data/`) are **excluded from GitHub by `.gitignore`**.

On a fresh clone, initialize the SQLite schema (`personas`, `experiments`, `simulation_results`, `feedback`) before starting the backend:

```powershell
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\database\db_manager.py
```

- If `PersonaGeneratorAI/synthetic_job_seekers.csv` already exists, `db_manager.py` imports those personas into SQLite automatically.
- If starting empty, creating/saving personas in the web UI (or running `python .\PersonaGeneratorAI\persona_generator.py`) creates `synthetic_job_seekers.csv` and syncs records to SQLite.
- Conducting AI interviews creates and appends to `PersonaGeneratorAI/interaction_history.csv`.

### Environment Variables (Optional)

- `frontend/.env` (optional):
  - `VITE_API_BASE_URL=http://127.0.0.1:8000` (defaults to `http://127.0.0.1:8000` in `frontend/src/api/client.js` if omitted)

---

## How to Run the Application

### Option A — Full-Stack Web Application (Recommended)

Open **two separate PowerShell terminals** from the project root folder:

**Terminal 1 — Start the FastAPI Backend (`http://127.0.0.1:8000`):**

```powershell
.\.venv\Scripts\uvicorn.exe backend.main:app --reload --host 127.0.0.1 --port 8000
```

- API root: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

**Terminal 2 — Start the React Frontend (`http://localhost:5173`):**

```powershell
npm --prefix frontend run dev
```

Open **`http://localhost:5173`** in your browser.

### Option B — Original CLI Scripts (Milestones 1–3)

```powershell
# Interactive CLI persona generator (M1–M2)
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\persona_generator.py

# Batch product evaluation, journey simulation, & feedback capture (M3)
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\run_batch_evaluation.py
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\run_journey_simulation.py
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\run_feedback_capture.py
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\analyze_feedback.py
```

---

## Major Application Workflows

1. **Workspace Overview (`/`):** Displays live database KPIs, persona distribution charts, evaluation score tiers, feedback sentiment breakdown, and recent simulation activity.
2. **Personas (`/personas`, `/personas/:personaId`):** Search, filter, sort, and inspect full demographic/professional/psychological profiles, validation checks, saved interview memory, and simulation history; edit attributes or safely delete unreferenced personas.
3. **Create Persona (`/create-persona`):** Fill the 5-section form (Basic, Professional, Behavioral, Psychological, Generation Mode), preview the behavioral summary generated via **Ollama (`llama3.2:3b`)** or **rule-based fallback** (clearly badged), and save to both CSV and SQLite.
4. **Interviews & Surveys (`/interviews`):** Select a persona, review their last 5 saved interview turns (interaction memory), ask new interview questions via Ollama or rule-based keyword logic, or inspect the 5-question trait-mapped survey.
5. **Experiments (`/experiments`):** Create a feature evaluation experiment, select target personas, run synchronous batch evaluation (`evaluate_persona`), compare scores and trait drivers, and capture simulated feedback.
6. **User Journeys (`/journeys`):** Run or inspect stored job-discovery journeys (`simulate_user_journey`), filter by outcome (`Converted / Applied`, `Saved / Exploring`, `Postponed`, `Abandoned / Exited`), and trace each step on a visual timeline.
7. **Feedback & Insights (`/feedback`):** Capture simulated feedback for pending experiments and analyze sentiment distributions, recurring concerns, and improvement suggestions.
8. **Analytics & Reports (`/reports`):** View experiment score trends, decision-style distributions, dataset inventory, browser-printable summaries (`window.print()`), and downloadable CSV exports (`/api/reports/experiment/{id}/csv`).
9. **Settings (`/system`):** Inspect real-time health checks for the FastAPI backend, SQLite database, CSV files, and local Ollama (`llama3.2:3b`) availability.

---

## AI-Generated vs. Rule-Based Functionality

| Feature | Mechanism Used | Notes |
|---|---|---|
| Behavioral Summary | **Ollama (`llama3.2:3b`)** with **Rule-Based Fallback** | Uses pretrained Llama 3.2 via local prompts; **not trained or fine-tuned**. Falls back to `generate_behavior_profile()` if Ollama is offline. |
| Synthetic Interviews | **Ollama (`llama3.2:3b`) + 5-Turn Memory** with **Rule-Based Fallback** | AI responses are saved to `interaction_history.csv`; rule-based fallback answers are not saved to memory. |
| Synthetic Surveys | **Rule-Based** | Maps 5 persona traits (`privacy_concern`, `trust_in_platform`, `budget_sensitivity`, `openness_to_opportunities`, `motivation_level`) to fixed answers. |
| Evaluation Scores (`0–100`) | **Rule-Based** | `evaluate_persona()` sums weighted trait scores; scores are simulated heuristics, not real-world probabilities. |
| User Journeys | **Rule-Based** | `simulate_user_journey()` branches on trust, privacy, openness, and decision style. |
| Simulated Feedback | **Rule-Based** | `generate_simulated_feedback()` maps score tiers (`>=75`, `55–74`, `<55`) to sentiment, concern, and suggestion text. |

---

## Running Tests and Checks

```powershell
# Persona generator unit tests (15 tests using temporary CSVs)
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\tests\test_persona_generator.py

# Milestone 3 SQLite verification
.\.venv\Scripts\python.exe .\PersonaGeneratorAI\verify_milestone3.py

# Standalone Ollama connection check
.\.venv\Scripts\python.exe .\test_ollama.py

# Frontend lint & production build
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## Dataset Information

Job-posting datasets were explored and analysed during development to inform the job and internship discovery domain.

One of the datasets evaluated was the **Global Job Postings — Multi-ATS** dataset published by NextGig-Rocks:

- **Dataset:** https://huggingface.co/datasets/NextGig-Rocks/global-job-postings-multi-ats
- **Declared licence:** CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)

Raw dataset files (`data/`) are excluded from this repository via `.gitignore`. Users should verify the dataset source and licence before downloading or redistributing dataset files.

---

## Scope, Limitations, and Disclaimer

- **Synthetic Data Only:** Personas, interview answers, evaluation scores, journeys, and feedback are fictional and simulated. They do not represent real job seekers or validated human research.
- **Pretrained Model:** Ollama runs the pretrained `llama3.2:3b` model locally without custom fine-tuning; generated text may vary across runs.
- **Batch Evaluation vs. Multi-Agent Conversation:** Experiments evaluate selected personas independently in a loop; true persona-to-persona multi-agent dialogue is not implemented.
- **Report Export:** Supports direct **CSV download** and **browser printing** (`window.print()`); server-side PDF file generation is not implemented.
- **Educational Purpose:** Developed for educational purposes as part of the Infosys Springboard AI Virtual Internship.
