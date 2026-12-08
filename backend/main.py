from datetime import datetime
from pathlib import Path
from typing import List, Optional
from uuid import uuid4
import csv
import io
import json
import random
import sqlite3
import sys
import urllib.error
import urllib.request

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field


# --------------------------------------------------
# Project paths and imports
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PERSONA_PROJECT = PROJECT_ROOT / "PersonaGeneratorAI"
DATA_DIR = PROJECT_ROOT / "data"

sys.path.insert(0, str(PERSONA_PROJECT))

import persona_generator as pg  # noqa: E402
from simulation_engine import (  # noqa: E402
    evaluate_persona,
    generate_simulated_feedback,
    get_available_personas,
    run_feature_evaluation,
    simulate_user_journey,
)
from database.db_manager import (  # noqa: E402
    DATABASE_FILE,
    create_experiment,
    get_connection,
    get_experiment_results,
    import_personas_from_csv,
    save_simulation_result,
)

OLLAMA_BASE_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.2:3b"

AGE_RANGES = {
    "Internship seeker": [18, 24],
    "Recent graduate": [21, 26],
    "Career switcher": [24, 30],
    "Experienced candidate": [25, 35],
}


# --------------------------------------------------
# FastAPI application
# --------------------------------------------------

app = FastAPI(
    title="PersonaLab AI Backend",
    description="Backend API for the PersonaLab AI Synthetic User Generation Platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Pydantic request schemas
# --------------------------------------------------

class PersonaInput(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    age: int | str
    education: str = Field(..., min_length=1)
    experience_level: str = Field(..., min_length=1)
    career_goal: str = Field(..., min_length=1)
    skills: str = Field(..., min_length=1)
    job_preference: str = Field(..., min_length=1)
    motivation: str = Field(..., min_length=1)
    pain_point: str = Field(..., min_length=1)
    decision_style: str = Field(..., min_length=1)
    risk_tolerance: str = Field(..., min_length=1)
    budget_sensitivity: str = Field(..., min_length=1)
    openness_to_opportunities: str = Field(..., min_length=1)
    privacy_concern: str = Field(..., min_length=1)
    motivation_level: str = Field(..., min_length=1)
    trust_in_platform: str = Field(..., min_length=1)
    behavior_summary: Optional[str] = None
    use_ai: bool = True


class PersonaSaveRequest(BaseModel):
    persona_id: Optional[str] = None
    name: str
    age: int | str
    education: str
    experience_level: str
    career_goal: str
    skills: str
    job_preference: str
    motivation: str
    pain_point: str
    behavior_summary: str
    decision_style: str
    risk_tolerance: str
    budget_sensitivity: str
    openness_to_opportunities: str
    privacy_concern: str
    motivation_level: str
    trust_in_platform: str
    created_at: Optional[str] = None


class PersonaUpdateRequest(BaseModel):
    name: Optional[str] = None
    age: Optional[int | str] = None
    education: Optional[str] = None
    experience_level: Optional[str] = None
    career_goal: Optional[str] = None
    skills: Optional[str] = None
    job_preference: Optional[str] = None
    motivation: Optional[str] = None
    pain_point: Optional[str] = None
    behavior_summary: Optional[str] = None
    decision_style: Optional[str] = None
    risk_tolerance: Optional[str] = None
    budget_sensitivity: Optional[str] = None
    openness_to_opportunities: Optional[str] = None
    privacy_concern: Optional[str] = None
    motivation_level: Optional[str] = None
    trust_in_platform: Optional[str] = None


class InterviewRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    use_ai: bool = True


class ExperimentCreateRequest(BaseModel):
    feature_name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=2, max_length=2000)
    persona_ids: Optional[List[str]] = None
    experiment_type: str = Field(default="evaluation")
    capture_feedback: bool = False


class JourneyRunRequest(BaseModel):
    feature_name: str = Field(
        default="Job Discovery User Journey Simulation",
        min_length=2,
        max_length=200,
    )
    description: str = Field(
        default=(
            "Simulates how synthetic job seekers discover, "
            "evaluate and make decisions about job recommendations."
        ),
        min_length=2,
        max_length=2000,
    )
    persona_ids: Optional[List[str]] = None
    capture_feedback: bool = False


# --------------------------------------------------
# Helper functions (Database, Ollama, CSV Sync)
# --------------------------------------------------

def get_database_counts():
    with get_connection() as connection:
        persona_count = connection.execute(
            "SELECT COUNT(*) FROM personas"
        ).fetchone()[0]
        experiment_count = connection.execute(
            "SELECT COUNT(*) FROM experiments"
        ).fetchone()[0]
        result_count = connection.execute(
            "SELECT COUNT(*) FROM simulation_results"
        ).fetchone()[0]
        feedback_count = connection.execute(
            "SELECT COUNT(*) FROM feedback"
        ).fetchone()[0]

    return {
        "personas": persona_count,
        "experiments": experiment_count,
        "simulation_results": result_count,
        "feedback": feedback_count,
    }


def sync_persona_to_db(persona: dict):
    """Insert or update a persona record in SQLite without altering schema."""
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO personas (
                persona_id, name, age, education,
                experience_level, career_goal, skills,
                job_preference, motivation, pain_point,
                behavior_summary, decision_style,
                risk_tolerance, budget_sensitivity,
                openness_to_opportunities, privacy_concern,
                motivation_level, trust_in_platform, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(persona_id) DO UPDATE SET
                name = excluded.name,
                age = excluded.age,
                education = excluded.education,
                experience_level = excluded.experience_level,
                career_goal = excluded.career_goal,
                skills = excluded.skills,
                job_preference = excluded.job_preference,
                motivation = excluded.motivation,
                pain_point = excluded.pain_point,
                behavior_summary = excluded.behavior_summary,
                decision_style = excluded.decision_style,
                risk_tolerance = excluded.risk_tolerance,
                budget_sensitivity = excluded.budget_sensitivity,
                openness_to_opportunities = excluded.openness_to_opportunities,
                privacy_concern = excluded.privacy_concern,
                motivation_level = excluded.motivation_level,
                trust_in_platform = excluded.trust_in_platform
            """,
            (
                str(persona.get("persona_id", "")),
                str(persona.get("name", "")),
                str(persona.get("age", "")),
                str(persona.get("education", "")),
                str(persona.get("experience_level", "")),
                str(persona.get("career_goal", "")),
                str(persona.get("skills", "")),
                str(persona.get("job_preference", "")),
                str(persona.get("motivation", "")),
                str(persona.get("pain_point", "")),
                str(persona.get("behavior_summary", "")),
                str(persona.get("decision_style", "")),
                str(persona.get("risk_tolerance", "")),
                str(persona.get("budget_sensitivity", "")),
                str(persona.get("openness_to_opportunities", "")),
                str(persona.get("privacy_concern", "")),
                str(persona.get("motivation_level", "")),
                str(persona.get("trust_in_platform", "")),
                str(persona.get("created_at", "")),
            ),
        )


def ensure_personas_synced():
    """Ensure any personas present in CSV are also present in SQLite."""
    if pg.DATA_FILE.exists():
        import_personas_from_csv()


def check_ollama_status():
    """Probe the local Ollama service and verify llama3.2:3b availability."""
    url = f"{OLLAMA_BASE_URL}/api/tags"
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        models = [m.get("name", "") for m in payload.get("models", [])]
        model_available = any(
            name == OLLAMA_MODEL or name.startswith(f"{OLLAMA_MODEL}")
            for name in models
        )
        return {
            "reachable": True,
            "endpoint": OLLAMA_BASE_URL,
            "target_model": OLLAMA_MODEL,
            "model_available": model_available,
            "installed_models": models,
            "error": None if model_available else f"Model '{OLLAMA_MODEL}' is not installed in Ollama.",
        }
    except Exception as error:
        return {
            "reachable": False,
            "endpoint": OLLAMA_BASE_URL,
            "target_model": OLLAMA_MODEL,
            "model_available": False,
            "installed_models": [],
            "error": str(error),
        }


def generate_behavior_with_status(persona: dict, use_ai: bool = True):
    """
    Generate a behavioral summary using Ollama (matching persona_generator.py)
    or fall back cleanly to rule-based generation while preserving exact source metadata.
    """
    if not use_ai:
        pg.generate_behavior_profile(persona)
        return persona["behavior_summary"], "rule_based", None

    prompt = f"""
You are generating a fictional synthetic job-seeker persona
for a user research platform.

Use the supplied attributes consistently. Do not change them
or invent conflicting facts.

Age: {persona['age']}
Education: {persona['education']}
Experience level: {persona['experience_level']}
Career goal: {persona['career_goal']}
Skills: {persona['skills']}
Job preference: {persona['job_preference']}
Motivation: {persona['motivation']}
Risk tolerance: {persona['risk_tolerance']}
Budget sensitivity: {persona['budget_sensitivity']}
Privacy concern: {persona['privacy_concern']}
Motivation level: {persona['motivation_level']}
Trust in platform: {persona['trust_in_platform']}
Main challenge: {persona['pain_point']}

Write a concise behavior profile in 4 to 6 sentences.
Describe job-search habits, decision-making, motivations,
and concerns. Keep the profile consistent with the attributes.
Return only the profile text, without a heading.
"""

    data = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.3},
    }
    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}/api/generate",
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(response.read().decode("utf-8"))
        profile = result.get("response", "").strip()
        if profile:
            persona["behavior_summary"] = profile
            warnings = pg.check_behavior_consistency(persona)
            if warnings:
                persona["behavior_summary"] = pg.correct_behavior_summary(persona)
            return persona["behavior_summary"], "ollama", None

        pg.generate_behavior_profile(persona)
        return (
            persona["behavior_summary"],
            "ollama_unavailable_fallback",
            "Ollama returned an empty response.",
        )
    except Exception as error:
        pg.generate_behavior_profile(persona)
        return (
            persona["behavior_summary"],
            "ollama_unavailable_fallback",
            str(error),
        )


def generate_interview_with_status(persona: dict, question: str, use_ai: bool = True):
    """
    Generate a synthetic interview response using Ollama + interaction memory,
    explicitly reporting whether Ollama succeeded or fell back to rule-based logic.
    """
    history = pg.get_interaction_history(persona["persona_id"], limit=5)

    if not use_ai:
        answer = pg.generate_interview_response(persona, question)
        return answer, "rule_based", None, history

    if history:
        history_text = "\n".join(
            [
                f"Previous question: {item['question']}\n"
                f"Previous answer: {item['response']}"
                for item in history
            ]
        )
    else:
        history_text = "No previous interview interactions."

    prompt = f"""
You are simulating a fictional job seeker in a user research interview.

Answer in the first person, using simple, natural language.
Keep the answer to 2 to 4 sentences.
Answer the current question directly.
Use the persona details and previous interactions as context.
Do not invent specific personal experiences, employers, or achievements.
Do not repeat the entire persona description.
Keep your answer consistent with the persona's attributes and previous answers.
If a previous answer conflicts with a persona attribute, prioritize the persona attribute.
Do not copy a previous answer unless it is relevant to the current question.

Persona details:
Age: {persona['age']}
Education: {persona['education']}
Experience level: {persona['experience_level']}
Career goal: {persona['career_goal']}
Skills: {persona['skills']}
Job preference: {persona['job_preference']}
Motivation: {persona['motivation']}
Main challenge: {persona['pain_point']}
Decision style: {persona['decision_style']}
Risk tolerance: {persona['risk_tolerance']}
Budget sensitivity: {persona['budget_sensitivity']}
Openness to opportunities: {persona['openness_to_opportunities']}
Privacy concern: {persona['privacy_concern']}
Motivation level: {persona['motivation_level']}
Trust in platform: {persona['trust_in_platform']}

Previous interview interactions:
{history_text}

Current interview question: {question}

Return only the interview answer.
"""

    data = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.3},
    }
    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}/api/generate",
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(response.read().decode("utf-8"))
        answer = result.get("response", "").strip()
        if answer:
            pg.save_interaction(persona["persona_id"], question, answer)
            return answer, "ollama", None, history

        fallback = pg.generate_interview_response(persona, question)
        return (
            fallback,
            "ollama_unavailable_fallback",
            "Ollama returned an empty response.",
            history,
        )
    except Exception as error:
        fallback = pg.generate_interview_response(persona, question)
        return fallback, "ollama_unavailable_fallback", str(error), history


def load_all_interactions_for_persona(persona_id: str):
    """Return all recorded interactions from interaction_history.csv for one persona."""
    if not pg.HISTORY_FILE.exists():
        return []
    items = []
    with pg.HISTORY_FILE.open("r", newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)
        for row in reader:
            if (row.get("persona_id") or "").lower() == persona_id.lower():
                items.append(row)
    return items


def build_survey_responses(persona: dict):
    """Structured equivalent of persona_generator.generate_survey_responses()."""
    privacy = {
        "Low": "Not very concerned, if the platform is legitimate.",
        "Medium": "I want to understand how my information will be used.",
        "High": "Very concerned. I check privacy policies before sharing data.",
    }
    trust = {
        "Low": "I verify the employer and job details carefully.",
        "Medium": "I check company details when I have doubts.",
        "High": "I generally feel comfortable, but still verify important details.",
    }
    budget = {
        "Low": "Salary matters, but role and learning opportunities matter too.",
        "Medium": "I consider salary along with career growth.",
        "High": "Salary and related expenses are very important to me.",
    }
    openness = {
        "Low": "I prefer familiar roles that match my current skills.",
        "Medium": "I consider new roles if they match my career goals.",
        "High": "I am willing to explore different roles and opportunities.",
    }
    motivation = {
        "Low": "I need more encouragement and suitable opportunities.",
        "Medium": "I am reasonably motivated to find a suitable job.",
        "High": "I am highly motivated to improve my career.",
    }

    return [
        {
            "number": 1,
            "question": "How concerned are you about sharing personal information?",
            "response": privacy.get(
                persona.get("privacy_concern"), "No response available."
            ),
            "trait_key": "privacy_concern",
            "trait_label": "Privacy Concern",
            "trait_value": persona.get("privacy_concern", ""),
        },
        {
            "number": 2,
            "question": "How do you check whether a job listing is genuine?",
            "response": trust.get(
                persona.get("trust_in_platform"), "No response available."
            ),
            "trait_key": "trust_in_platform",
            "trait_label": "Trust in Platform",
            "trait_value": persona.get("trust_in_platform", ""),
        },
        {
            "number": 3,
            "question": "How important is salary when choosing a job?",
            "response": budget.get(
                persona.get("budget_sensitivity"), "No response available."
            ),
            "trait_key": "budget_sensitivity",
            "trait_label": "Budget Sensitivity",
            "trait_value": persona.get("budget_sensitivity", ""),
        },
        {
            "number": 4,
            "question": "How open are you to exploring new opportunities?",
            "response": openness.get(
                persona.get("openness_to_opportunities"), "No response available."
            ),
            "trait_key": "openness_to_opportunities",
            "trait_label": "Openness to Opportunities",
            "trait_value": persona.get("openness_to_opportunities", ""),
        },
        {
            "number": 5,
            "question": "How motivated are you to achieve your career goals?",
            "response": motivation.get(
                persona.get("motivation_level"), "No response available."
            ),
            "trait_key": "motivation_level",
            "trait_label": "Motivation Level",
            "trait_value": persona.get("motivation_level", ""),
        },
    ]


def get_merged_personas():
    """Load personas from CSV and merge with any personas present only in SQLite."""
    csv_personas = get_available_personas()
    by_id = {p["persona_id"]: p for p in csv_personas if p.get("persona_id")}

    with get_connection() as connection:
        connection.row_factory = sqlite3.Row
        db_rows = connection.execute("SELECT * FROM personas").fetchall()

    for row in db_rows:
        item = dict(row)
        pid = item.get("persona_id")
        if pid and pid not in by_id:
            by_id[pid] = item

    personas = list(by_id.values())
    personas.sort(key=lambda p: p.get("created_at") or "", reverse=True)
    return personas


# --------------------------------------------------
# Health & System Status
# --------------------------------------------------

@app.get("/")
def home():
    return {"message": "PersonaLab AI backend is running"}


@app.get("/api/health")
def health_check():
    db_exists = DATABASE_FILE.exists()
    db_connected = False
    counts = None
    db_error = None

    if db_exists:
        try:
            counts = get_database_counts()
            db_connected = True
        except Exception as error:
            db_error = str(error)

    ollama = check_ollama_status()
    csv_personas_count = len(pg.load_personas()) if pg.DATA_FILE.exists() else 0
    interaction_count = 0
    if pg.HISTORY_FILE.exists():
        with pg.HISTORY_FILE.open("r", newline="", encoding="utf-8") as f:
            interaction_count = sum(1 for _ in csv.DictReader(f))

    return {
        "status": "healthy" if db_connected else "degraded",
        "backend": {
            "status": "connected",
            "version": "2.0.0",
        },
        "database_exists": db_exists,
        "database": {
            "connected": db_connected,
            "path": str(DATABASE_FILE),
            "counts": counts,
            "error": db_error,
        },
        "csv_storage": {
            "personas_file_exists": pg.DATA_FILE.exists(),
            "personas_count": csv_personas_count,
            "interaction_history_exists": pg.HISTORY_FILE.exists(),
            "interaction_history_count": interaction_count,
        },
        "ollama": ollama,
    }


# --------------------------------------------------
# Dashboard statistics
# --------------------------------------------------

@app.get("/api/dashboard/stats")
def dashboard_stats():
    try:
        counts = get_database_counts()
        personas = get_merged_personas()
        with get_connection() as connection:
            avg_row = connection.execute(
                "SELECT ROUND(AVG(evaluation_score), 2) FROM simulation_results WHERE evaluation_score IS NOT NULL"
            ).fetchone()
            avg_score = avg_row[0] if avg_row and avg_row[0] is not None else None

        return {
            "persona_count": len(personas),
            "experiment_count": counts["experiments"],
            "simulation_count": counts["simulation_results"],
            "feedback_count": counts["feedback"],
            "average_evaluation_score": avg_score,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# --------------------------------------------------
# Persona options, library, CRUD, and AI generation
# --------------------------------------------------

@app.get("/api/personas/options")
def persona_options():
    return {
        "names": pg.NAMES,
        "education": pg.EDUCATION,
        "experience_level": pg.EXPERIENCE,
        "career_goal": pg.GOALS,
        "skills": pg.SKILLS,
        "job_preference": pg.PREFERENCES,
        "motivation": pg.MOTIVATIONS,
        "pain_point": pg.PAIN_POINTS,
        "decision_style": pg.DECISION_STYLES,
        "risk_tolerance": pg.RISK_TOLERANCE,
        "budget_sensitivity": pg.BUDGET_SENSITIVITY,
        "openness_to_opportunities": pg.OPENNESS_TO_OPPORTUNITIES,
        "privacy_concern": pg.PRIVACY_CONCERN,
        "motivation_level": pg.MOTIVATION_LEVEL,
        "trust_in_platform": pg.TRUST_IN_PLATFORM,
        "age_ranges": AGE_RANGES,
        "editable_fields": [
            "name", "age", "education", "experience_level",
            "career_goal", "skills", "job_preference", "motivation",
            "pain_point", "behavior_summary", "decision_style",
            "risk_tolerance", "budget_sensitivity",
            "openness_to_opportunities", "privacy_concern",
            "motivation_level", "trust_in_platform",
        ],
    }


@app.get("/api/personas")
def get_personas():
    try:
        personas = get_merged_personas()
        return {
            "total": len(personas),
            "personas": personas,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/personas/{persona_id}")
def get_persona_detail(persona_id: str):
    try:
        personas = get_merged_personas()
        persona = next(
            (p for p in personas if (p.get("persona_id") or "").lower() == persona_id.lower()),
            None,
        )
        if persona is None:
            raise HTTPException(status_code=404, detail="Persona not found")

        validation_errors = pg.validate_persona(persona)
        attribute_warnings = pg.check_attribute_consistency(persona)
        behavior_warnings = pg.check_behavior_consistency(persona)
        interactions = load_all_interactions_for_persona(persona["persona_id"])

        with get_connection() as connection:
            connection.row_factory = sqlite3.Row
            sim_rows = connection.execute(
                """
                SELECT
                    sr.result_id,
                    sr.experiment_id,
                    e.feature_name,
                    sr.evaluation_score,
                    sr.simulated_action,
                    sr.response_summary,
                    sr.created_at,
                    f.feedback_type,
                    f.feedback_text,
                    f.concern,
                    f.suggestion
                FROM simulation_results sr
                JOIN experiments e ON sr.experiment_id = e.experiment_id
                LEFT JOIN feedback f ON sr.result_id = f.result_id
                WHERE sr.persona_id = ?
                ORDER BY sr.created_at DESC
                """,
                (persona["persona_id"],),
            ).fetchall()

        return {
            "persona": persona,
            "validation_errors": validation_errors,
            "attribute_warnings": attribute_warnings,
            "behavior_warnings": behavior_warnings,
            "interactions": interactions,
            "simulations": [dict(r) for r in sim_rows],
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/personas/create-preview")
def preview_custom_persona(payload: PersonaInput):
    """
    Validate user-supplied attributes and generate a behavioral summary
    using Ollama (or rule-based fallback) WITHOUT persisting yet.
    """
    try:
        persona = {
            "persona_id": f"SYN-{uuid4().hex[:10].upper()}",
            "name": payload.name.strip(),
            "age": str(payload.age).strip(),
            "education": payload.education.strip(),
            "experience_level": payload.experience_level.strip(),
            "career_goal": payload.career_goal.strip(),
            "skills": payload.skills.strip(),
            "job_preference": payload.job_preference.strip(),
            "motivation": payload.motivation.strip(),
            "pain_point": payload.pain_point.strip(),
            "behavior_summary": (payload.behavior_summary or "").strip() or "Pending generation",
            "decision_style": payload.decision_style.strip(),
            "risk_tolerance": payload.risk_tolerance.strip(),
            "budget_sensitivity": payload.budget_sensitivity.strip(),
            "openness_to_opportunities": payload.openness_to_opportunities.strip(),
            "privacy_concern": payload.privacy_concern.strip(),
            "motivation_level": payload.motivation_level.strip(),
            "trust_in_platform": payload.trust_in_platform.strip(),
            "created_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        }

        validation_errors = pg.validate_persona(persona)
        if validation_errors:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Persona attributes failed validation",
                    "errors": validation_errors,
                },
            )

        summary, generation_method, ollama_error = generate_behavior_with_status(
            persona, use_ai=payload.use_ai
        )
        persona["behavior_summary"] = summary

        attribute_warnings = pg.check_attribute_consistency(persona)
        behavior_warnings = pg.check_behavior_consistency(persona)
        preview_score, preview_action = evaluate_persona(persona)

        return {
            "persona": persona,
            "generation_method": generation_method,
            "ollama_error": ollama_error,
            "validation_errors": validation_errors,
            "attribute_warnings": attribute_warnings,
            "behavior_warnings": behavior_warnings,
            "preview_evaluation": {
                "score": preview_score,
                "action": preview_action,
                "note": "Simulated rule-based baseline score (0-100), not a real-world probability.",
            },
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/personas")
def save_custom_persona(payload: PersonaSaveRequest):
    """Persist a generated/reviewed persona into CSV and SQLite."""
    try:
        persona = {
            "persona_id": (payload.persona_id or f"SYN-{uuid4().hex[:10].upper()}").strip(),
            "name": payload.name.strip(),
            "age": str(payload.age).strip(),
            "education": payload.education.strip(),
            "experience_level": payload.experience_level.strip(),
            "career_goal": payload.career_goal.strip(),
            "skills": payload.skills.strip(),
            "job_preference": payload.job_preference.strip(),
            "motivation": payload.motivation.strip(),
            "pain_point": payload.pain_point.strip(),
            "behavior_summary": payload.behavior_summary.strip(),
            "decision_style": payload.decision_style.strip(),
            "risk_tolerance": payload.risk_tolerance.strip(),
            "budget_sensitivity": payload.budget_sensitivity.strip(),
            "openness_to_opportunities": payload.openness_to_opportunities.strip(),
            "privacy_concern": payload.privacy_concern.strip(),
            "motivation_level": payload.motivation_level.strip(),
            "trust_in_platform": payload.trust_in_platform.strip(),
            "created_at": payload.created_at
            or datetime.now().astimezone().isoformat(timespec="seconds"),
        }

        validation_errors = pg.validate_persona(persona)
        if validation_errors:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Persona failed validation",
                    "errors": validation_errors,
                },
            )

        existing = pg.load_personas()
        if any(p["persona_id"] == persona["persona_id"] for p in existing):
            persona["persona_id"] = f"SYN-{uuid4().hex[:10].upper()}"

        pg.save_persona(persona)
        sync_persona_to_db(persona)

        return {
            "message": "Persona saved to CSV and SQLite database.",
            "persona": persona,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/personas/generate")
def create_persona(use_ai: bool = True):
    """Generate a random synthetic persona and persist to CSV + SQLite."""
    try:
        experience = random.choice(pg.EXPERIENCE)
        min_age, max_age = AGE_RANGES[experience]
        age = random.randint(min_age, max_age)

        persona = {
            "persona_id": f"SYN-{uuid4().hex[:10].upper()}",
            "name": random.choice(pg.NAMES),
            "age": str(age),
            "education": random.choice(pg.EDUCATION),
            "experience_level": experience,
            "career_goal": random.choice(pg.GOALS),
            "skills": random.choice(pg.SKILLS),
            "job_preference": random.choice(pg.PREFERENCES),
            "motivation": random.choice(pg.MOTIVATIONS),
            "pain_point": random.choice(pg.PAIN_POINTS),
            "behavior_summary": "",
            "decision_style": random.choice(pg.DECISION_STYLES),
            "risk_tolerance": random.choice(pg.RISK_TOLERANCE),
            "budget_sensitivity": random.choice(pg.BUDGET_SENSITIVITY),
            "openness_to_opportunities": random.choice(pg.OPENNESS_TO_OPPORTUNITIES),
            "privacy_concern": random.choice(pg.PRIVACY_CONCERN),
            "motivation_level": random.choice(pg.MOTIVATION_LEVEL),
            "trust_in_platform": random.choice(pg.TRUST_IN_PLATFORM),
            "created_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        }

        summary, generation_method, ollama_error = generate_behavior_with_status(
            persona, use_ai=use_ai
        )
        persona["behavior_summary"] = summary

        pg.save_persona(persona)
        sync_persona_to_db(persona)

        return {
            "message": "Persona generated successfully",
            "persona": persona,
            "generation_method": generation_method,
            "ollama_error": ollama_error,
            "attribute_warnings": pg.check_attribute_consistency(persona),
            "behavior_warnings": pg.check_behavior_consistency(persona),
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.put("/api/personas/{persona_id}")
def update_persona_endpoint(persona_id: str, payload: PersonaUpdateRequest):
    try:
        personas = pg.load_personas()
        target = pg.find_persona(personas, persona_id)
        if target is None:
            raise HTTPException(status_code=404, detail="Persona not found in CSV storage")

        updates = payload.model_dump(exclude_none=True)
        updated = target.copy()
        for key, value in updates.items():
            updated[key] = str(value).strip()

        validation_errors = pg.validate_persona(updated)
        if validation_errors:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Updated persona failed validation",
                    "errors": validation_errors,
                },
            )

        target.clear()
        target.update(updated)
        pg.save_all_personas(personas)
        sync_persona_to_db(updated)

        return {
            "message": "Persona updated successfully",
            "persona": updated,
            "attribute_warnings": pg.check_attribute_consistency(updated),
            "behavior_warnings": pg.check_behavior_consistency(updated),
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.delete("/api/personas/{persona_id}")
def delete_persona_endpoint(persona_id: str):
    try:
        with get_connection() as connection:
            sim_count = connection.execute(
                "SELECT COUNT(*) FROM simulation_results WHERE persona_id = ?",
                (persona_id,),
            ).fetchone()[0]

        if sim_count > 0:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Cannot delete persona {persona_id}: it is referenced by "
                    f"{sim_count} simulation result(s) in the database."
                ),
            )

        personas = pg.load_personas()
        target = pg.find_persona(personas, persona_id)
        if target is None:
            raise HTTPException(status_code=404, detail="Persona not found")

        personas.remove(target)
        pg.save_all_personas(personas)

        with get_connection() as connection:
            connection.execute(
                "DELETE FROM personas WHERE persona_id = ?",
                (target["persona_id"],),
            )

        return {
            "message": f"Persona {target['persona_id']} deleted successfully.",
            "deleted_id": target["persona_id"],
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# --------------------------------------------------
# Synthetic Interviews, Memory & Surveys (Milestone 2)
# --------------------------------------------------

@app.get("/api/personas/{persona_id}/interactions")
def persona_interactions(persona_id: str):
    personas = get_merged_personas()
    persona = next(
        (p for p in personas if (p.get("persona_id") or "").lower() == persona_id.lower()),
        None,
    )
    if persona is None:
        raise HTTPException(status_code=404, detail="Persona not found")

    all_history = load_all_interactions_for_persona(persona["persona_id"])
    recent_context = pg.get_interaction_history(persona["persona_id"], limit=5)

    return {
        "persona_id": persona["persona_id"],
        "persona_name": persona.get("name"),
        "context_window_limit": 5,
        "total_interactions": len(all_history),
        "interactions": all_history,
        "active_context": recent_context,
    }


@app.post("/api/personas/{persona_id}/interview")
def conduct_interview(persona_id: str, payload: InterviewRequest):
    personas = get_merged_personas()
    persona = next(
        (p for p in personas if (p.get("persona_id") or "").lower() == persona_id.lower()),
        None,
    )
    if persona is None:
        raise HTTPException(status_code=404, detail="Persona not found")

    answer, source, ollama_error, memory_used = generate_interview_with_status(
        persona, payload.question.strip(), use_ai=payload.use_ai
    )
    all_history = load_all_interactions_for_persona(persona["persona_id"])

    return {
        "persona_id": persona["persona_id"],
        "persona_name": persona.get("name"),
        "question": payload.question.strip(),
        "response": answer,
        "response_source": source,
        "saved_to_memory": source == "ollama",
        "ollama_error": ollama_error,
        "memory_context_used": memory_used,
        "total_interactions": len(all_history),
        "interactions": all_history,
    }


@app.get("/api/personas/{persona_id}/survey")
def persona_survey(persona_id: str):
    personas = get_merged_personas()
    persona = next(
        (p for p in personas if (p.get("persona_id") or "").lower() == persona_id.lower()),
        None,
    )
    if persona is None:
        raise HTTPException(status_code=404, detail="Persona not found")

    return {
        "persona_id": persona["persona_id"],
        "persona_name": persona.get("name"),
        "method": "rule_based_trait_mapping",
        "responses": build_survey_responses(persona),
    }


# --------------------------------------------------
# Experiments & Batch Evaluations (Milestone 3)
# --------------------------------------------------

@app.get("/api/experiments")
def get_experiments():
    try:
        with get_connection() as connection:
            connection.row_factory = sqlite3.Row
            rows = connection.execute(
                """
                SELECT
                    e.experiment_id,
                    e.feature_name,
                    e.description,
                    e.status,
                    e.created_at,
                    COUNT(DISTINCT sr.result_id) AS result_count,
                    COUNT(DISTINCT f.feedback_id) AS feedback_count,
                    ROUND(AVG(sr.evaluation_score), 2) AS average_score,
                    MAX(CASE WHEN sr.response_summary LIKE '%->%' THEN 1 ELSE 0 END) AS has_journey_steps
                FROM experiments e
                LEFT JOIN simulation_results sr ON e.experiment_id = sr.experiment_id
                LEFT JOIN feedback f ON sr.result_id = f.result_id
                GROUP BY e.experiment_id
                ORDER BY e.experiment_id DESC
                """
            ).fetchall()

        experiments = []
        for row in rows:
            item = dict(row)
            is_journey = bool(item.pop("has_journey_steps", 0)) or (
                "journey" in (item.get("feature_name") or "").lower()
            )
            item["experiment_type"] = "journey" if is_journey else "evaluation"
            experiments.append(item)

        return {
            "total": len(experiments),
            "experiments": experiments,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/experiments")
def create_and_run_experiment(payload: ExperimentCreateRequest):
    try:
        ensure_personas_synced()
        all_personas = get_merged_personas()
        if not all_personas:
            raise HTTPException(status_code=400, detail="No personas available to evaluate.")

        if payload.persona_ids:
            id_set = set(payload.persona_ids)
            selected = [p for p in all_personas if p["persona_id"] in id_set]
            if not selected:
                raise HTTPException(status_code=400, detail="No matching personas found for selection.")
        else:
            selected = all_personas

        experiment_id = create_experiment(
            payload.feature_name.strip(),
            payload.description.strip(),
        )

        created_results = []
        feedback_captured = 0

        for persona in selected:
            sync_persona_to_db(persona)
            score, eval_action = evaluate_persona(persona)

            if payload.experiment_type == "journey":
                _, action, summary = simulate_user_journey(persona)
            else:
                action = eval_action
                summary = (
                    f"Synthetic evaluation score: {score}/100. "
                    f"Simulated action: {action}."
                )

            result_id = save_simulation_result(
                experiment_id=experiment_id,
                persona_id=persona["persona_id"],
                evaluation_score=score,
                simulated_action=action,
                response_summary=summary,
            )

            created_results.append(
                {
                    "result_id": result_id,
                    "persona_id": persona["persona_id"],
                    "persona_name": persona["name"],
                    "evaluation_score": score,
                    "simulated_action": action,
                    "response_summary": summary,
                }
            )

            if payload.capture_feedback:
                generate_simulated_feedback(
                    (result_id, persona["persona_id"], persona["name"], score, action, summary)
                )
                feedback_captured += 1

        with get_connection() as connection:
            connection.execute(
                "UPDATE experiments SET status = ? WHERE experiment_id = ?",
                ("Completed", experiment_id),
            )

        return {
            "message": "Experiment created and simulation completed.",
            "experiment_id": experiment_id,
            "experiment_type": payload.experiment_type,
            "evaluated_count": len(created_results),
            "feedback_captured": feedback_captured,
            "results": created_results,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/experiments/{experiment_id}/results")
def experiment_results(experiment_id: int):
    try:
        with get_connection() as connection:
            connection.row_factory = sqlite3.Row
            exp_row = connection.execute(
                "SELECT * FROM experiments WHERE experiment_id = ?",
                (experiment_id,),
            ).fetchone()

            if exp_row is None:
                raise HTTPException(status_code=404, detail="Experiment not found")

            rows = connection.execute(
                """
                SELECT
                    sr.result_id,
                    sr.persona_id,
                    p.name AS persona_name,
                    p.experience_level,
                    p.education,
                    p.decision_style,
                    p.motivation_level,
                    p.trust_in_platform,
                    p.privacy_concern,
                    p.openness_to_opportunities,
                    p.risk_tolerance,
                    p.budget_sensitivity,
                    sr.evaluation_score,
                    sr.simulated_action,
                    sr.response_summary,
                    sr.created_at,
                    f.feedback_id,
                    f.feedback_type,
                    f.feedback_text,
                    f.concern,
                    f.suggestion
                FROM simulation_results sr
                JOIN personas p ON sr.persona_id = p.persona_id
                LEFT JOIN feedback f ON sr.result_id = f.result_id
                WHERE sr.experiment_id = ?
                ORDER BY sr.result_id
                """,
                (experiment_id,),
            ).fetchall()

        results = [dict(r) for r in rows]
        scores = [r["evaluation_score"] for r in results if r["evaluation_score"] is not None]

        return {
            "experiment": dict(exp_row),
            "experiment_id": experiment_id,
            "total": len(results),
            "summary": {
                "average_score": round(sum(scores) / len(scores), 2) if scores else None,
                "max_score": max(scores) if scores else None,
                "min_score": min(scores) if scores else None,
                "feedback_count": sum(1 for r in results if r.get("feedback_id") is not None),
            },
            "results": results,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/evaluations/run")
def run_evaluation():
    try:
        ensure_personas_synced()
        run_feature_evaluation()

        with get_connection() as connection:
            row = connection.execute(
                "SELECT experiment_id FROM experiments ORDER BY experiment_id DESC LIMIT 1"
            ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=500,
                detail="Evaluation did not create an experiment",
            )

        return {
            "message": "Evaluation completed",
            "experiment_id": row[0],
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# --------------------------------------------------
# User Journey Simulations (Milestone 3)
# --------------------------------------------------

@app.get("/api/personas/{persona_id}/journey")
def persona_journey(persona_id: str):
    try:
        personas = get_merged_personas()
        persona = next(
            (item for item in personas if item.get("persona_id") == persona_id),
            None,
        )
        if persona is None:
            raise HTTPException(status_code=404, detail="Persona not found")

        journey, final_action, summary = simulate_user_journey(persona)
        score, evaluation_action = evaluate_persona(persona)

        return {
            "persona_id": persona_id,
            "persona_name": persona.get("name"),
            "journey_steps": journey,
            "final_action": final_action,
            "journey_summary": summary,
            "evaluation_score": score,
            "evaluation_action": evaluation_action,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/journeys")
def list_journeys(experiment_id: Optional[int] = None):
    try:
        with get_connection() as connection:
            connection.row_factory = sqlite3.Row
            exp_rows = connection.execute(
                """
                SELECT DISTINCT e.experiment_id, e.feature_name, e.description, e.status, e.created_at
                FROM experiments e
                JOIN simulation_results sr ON e.experiment_id = sr.experiment_id
                WHERE sr.response_summary LIKE '%->%' OR LOWER(e.feature_name) LIKE '%journey%'
                ORDER BY e.experiment_id DESC
                """
            ).fetchall()

            target_exp_id = experiment_id or (exp_rows[0]["experiment_id"] if exp_rows else None)

            journeys = []
            if target_exp_id is not None:
                rows = connection.execute(
                    """
                    SELECT
                        sr.result_id,
                        sr.experiment_id,
                        sr.persona_id,
                        p.name AS persona_name,
                        p.experience_level,
                        p.trust_in_platform,
                        p.privacy_concern,
                        p.openness_to_opportunities,
                        p.decision_style,
                        sr.evaluation_score,
                        sr.simulated_action,
                        sr.response_summary,
                        sr.created_at
                    FROM simulation_results sr
                    JOIN personas p ON sr.persona_id = p.persona_id
                    WHERE sr.experiment_id = ?
                    ORDER BY sr.result_id
                    """,
                    (target_exp_id,),
                ).fetchall()

                for r in rows:
                    item = dict(r)
                    summary = item.get("response_summary") or ""
                    item["journey_steps"] = [
                        step.strip() for step in summary.split("->") if step.strip()
                    ]
                    action_lower = (item.get("simulated_action") or "").lower()
                    if "exit" in action_lower or "avoid" in action_lower:
                        item["outcome_category"] = "Abandoned / Exited"
                    elif "postponed" in action_lower:
                        item["outcome_category"] = "Postponed"
                    elif "started" in action_lower:
                        item["outcome_category"] = "Converted / Applied"
                    else:
                        item["outcome_category"] = "Saved / Exploring"
                    journeys.append(item)

        return {
            "experiments": [dict(e) for e in exp_rows],
            "selected_experiment_id": target_exp_id,
            "total": len(journeys),
            "journeys": journeys,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/journeys/run")
def run_journey_experiment(payload: JourneyRunRequest):
    req = ExperimentCreateRequest(
        feature_name=payload.feature_name,
        description=payload.description,
        persona_ids=payload.persona_ids,
        experiment_type="journey",
        capture_feedback=payload.capture_feedback,
    )
    return create_and_run_experiment(req)


# --------------------------------------------------
# Simulated Feedback Capture & Analysis (Milestone 3)
# --------------------------------------------------

@app.get("/api/feedback")
def get_feedback_insights(
    experiment_id: Optional[int] = None,
    feedback_type: Optional[str] = None,
):
    try:
        with get_connection() as connection:
            connection.row_factory = sqlite3.Row

            where_clauses = []
            params = []
            if experiment_id is not None:
                where_clauses.append("sr.experiment_id = ?")
                params.append(experiment_id)
            if feedback_type:
                where_clauses.append("LOWER(f.feedback_type) = LOWER(?)")
                params.append(feedback_type)

            where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

            records = connection.execute(
                f"""
                SELECT
                    f.feedback_id,
                    f.result_id,
                    f.feedback_type,
                    f.feedback_text,
                    f.concern,
                    f.suggestion,
                    f.created_at,
                    sr.experiment_id,
                    e.feature_name,
                    sr.persona_id,
                    p.name AS persona_name,
                    p.experience_level,
                    sr.evaluation_score,
                    sr.simulated_action
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                JOIN experiments e ON sr.experiment_id = e.experiment_id
                JOIN personas p ON sr.persona_id = p.persona_id
                {where_sql}
                ORDER BY f.feedback_id DESC
                """,
                params,
            ).fetchall()

            sentiment_rows = connection.execute(
                f"""
                SELECT f.feedback_type, COUNT(*) AS count
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                {where_sql}
                GROUP BY f.feedback_type
                ORDER BY count DESC
                """,
                params,
            ).fetchall()

            concern_rows = connection.execute(
                f"""
                SELECT f.concern, COUNT(*) AS count
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                {where_sql}
                GROUP BY f.concern
                ORDER BY count DESC
                """,
                params,
            ).fetchall()

            suggestion_rows = connection.execute(
                f"""
                SELECT f.suggestion, COUNT(*) AS count
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                {where_sql}
                GROUP BY f.suggestion
                ORDER BY count DESC
                """,
                params,
            ).fetchall()

            avg_row = connection.execute(
                f"""
                SELECT ROUND(AVG(sr.evaluation_score), 2)
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                {where_sql}
                """,
                params,
            ).fetchone()

            pending_exps = connection.execute(
                """
                SELECT
                    e.experiment_id,
                    e.feature_name,
                    COUNT(sr.result_id) AS total_results,
                    COUNT(f.feedback_id) AS captured_feedback
                FROM experiments e
                JOIN simulation_results sr ON e.experiment_id = sr.experiment_id
                LEFT JOIN feedback f ON sr.result_id = f.result_id
                GROUP BY e.experiment_id
                HAVING total_results > captured_feedback
                ORDER BY e.experiment_id DESC
                """
            ).fetchall()

        return {
            "total": len(records),
            "average_score": avg_row[0] if avg_row else None,
            "sentiment_distribution": [dict(r) for r in sentiment_rows],
            "top_concerns": [dict(r) for r in concern_rows],
            "top_suggestions": [dict(r) for r in suggestion_rows],
            "experiments_pending_feedback": [dict(r) for r in pending_exps],
            "records": [dict(r) for r in records],
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/experiments/{experiment_id}/feedback/capture")
def capture_experiment_feedback(experiment_id: int):
    try:
        results = get_experiment_results(experiment_id)
        if not results:
            raise HTTPException(
                status_code=404,
                detail="No simulation results found for this experiment.",
            )

        with get_connection() as connection:
            existing_rows = connection.execute(
                """
                SELECT f.result_id
                FROM feedback f
                JOIN simulation_results sr ON f.result_id = sr.result_id
                WHERE sr.experiment_id = ?
                """,
                (experiment_id,),
            ).fetchall()
        existing_ids = {r[0] for r in existing_rows}

        captured = 0
        for result in results:
            if result[0] in existing_ids:
                continue
            generate_simulated_feedback(result)
            captured += 1

        return {
            "message": f"Captured {captured} simulated feedback record(s) for experiment {experiment_id}.",
            "experiment_id": experiment_id,
            "captured_count": captured,
            "skipped_existing": len(results) - captured,
        }
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


# --------------------------------------------------
# Analytics & Reports (Milestone 4)
# --------------------------------------------------

@app.get("/api/analytics/overview")
def analytics_overview():
    try:
        personas = get_merged_personas()

        def count_by(field):
            counts = {}
            for p in personas:
                val = p.get(field) or "Unspecified"
                counts[val] = counts.get(val, 0) + 1
            return [
                {"name": k, "count": v}
                for k, v in sorted(counts.items(), key=lambda x: -x[1])
            ]

        with get_connection() as connection:
            connection.row_factory = sqlite3.Row
            counts = get_database_counts()

            score_rows = connection.execute(
                """
                SELECT
                    CASE
                        WHEN evaluation_score < 55 THEN 'Below 55 (Avoid)'
                        WHEN evaluation_score < 75 THEN '55-74 (Review)'
                        ELSE '75-100 (Explore)'
                    END AS range_label,
                    COUNT(*) AS count
                FROM simulation_results
                WHERE evaluation_score IS NOT NULL
                GROUP BY range_label
                """
            ).fetchall()

            action_rows = connection.execute(
                """
                SELECT COALESCE(simulated_action, 'Unknown') AS name, COUNT(*) AS count
                FROM simulation_results
                GROUP BY simulated_action
                ORDER BY count DESC
                """
            ).fetchall()

            feedback_rows = connection.execute(
                """
                SELECT COALESCE(feedback_type, 'Unknown') AS name, COUNT(*) AS count
                FROM feedback
                GROUP BY feedback_type
                ORDER BY count DESC
                """
            ).fetchall()

            exp_trend_rows = connection.execute(
                """
                SELECT
                    e.experiment_id,
                    e.feature_name,
                    e.created_at,
                    COUNT(sr.result_id) AS run_count,
                    ROUND(AVG(sr.evaluation_score), 1) AS average_score
                FROM experiments e
                LEFT JOIN simulation_results sr ON e.experiment_id = sr.experiment_id
                GROUP BY e.experiment_id
                ORDER BY e.experiment_id ASC
                """
            ).fetchall()

            recent_sims = connection.execute(
                """
                SELECT
                    sr.result_id,
                    sr.experiment_id,
                    e.feature_name,
                    sr.persona_id,
                    p.name AS persona_name,
                    sr.evaluation_score,
                    sr.simulated_action,
                    sr.created_at
                FROM simulation_results sr
                JOIN experiments e ON sr.experiment_id = e.experiment_id
                JOIN personas p ON sr.persona_id = p.persona_id
                ORDER BY sr.result_id DESC
                LIMIT 10
                """
            ).fetchall()

            avg_row = connection.execute(
                "SELECT ROUND(AVG(evaluation_score), 2) FROM simulation_results WHERE evaluation_score IS NOT NULL"
            ).fetchone()

        dataset_files = []
        if DATA_DIR.exists():
            for f in sorted(DATA_DIR.iterdir()):
                if f.is_file():
                    dataset_files.append(
                        {
                            "name": f.name,
                            "size_mb": round(f.stat().st_size / (1024 * 1024), 2),
                            "extension": f.suffix.lower(),
                        }
                    )

        return {
            "kpis": {
                "persona_count": len(personas),
                "experiment_count": counts["experiments"],
                "simulation_count": counts["simulation_results"],
                "feedback_count": counts["feedback"],
                "average_score": avg_row[0] if avg_row else None,
            },
            "persona_distributions": {
                "experience_level": count_by("experience_level"),
                "education": count_by("education"),
                "decision_style": count_by("decision_style"),
                "trust_in_platform": count_by("trust_in_platform"),
                "privacy_concern": count_by("privacy_concern"),
                "motivation_level": count_by("motivation_level"),
            },
            "score_distribution": [dict(r) for r in score_rows],
            "action_distribution": [dict(r) for r in action_rows],
            "feedback_distribution": [dict(r) for r in feedback_rows],
            "experiment_trends": [dict(r) for r in exp_trend_rows],
            "recent_simulations": [dict(r) for r in recent_sims],
            "datasets": dataset_files,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/reports/experiment/{experiment_id}/csv")
def export_experiment_csv(experiment_id: int):
    try:
        data = experiment_results(experiment_id)
        rows = data["results"]

        buffer = io.StringIO()
        fieldnames = [
            "result_id",
            "persona_id",
            "persona_name",
            "experience_level",
            "education",
            "decision_style",
            "evaluation_score",
            "simulated_action",
            "response_summary",
            "feedback_type",
            "feedback_text",
            "concern",
            "suggestion",
            "created_at",
        ]
        writer = csv.DictWriter(buffer, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({k: row.get(k, "") for k in fieldnames})

        buffer.seek(0)
        filename = f"personalab_experiment_{experiment_id}_report.csv"
        return StreamingResponse(
            iter([buffer.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))
