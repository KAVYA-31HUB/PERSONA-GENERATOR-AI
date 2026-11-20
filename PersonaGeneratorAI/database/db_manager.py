
"""
PersonaGeneratorAI - Milestone 3
Database Manager using SQLite
"""

import csv
import sqlite3
from pathlib import Path
from datetime import datetime

# Project paths
DATABASE_DIR = Path(__file__).resolve().parent
DATABASE_FILE = DATABASE_DIR / "personagenerator.db"

PERSONA_CSV = (
    DATABASE_DIR.parent / "synthetic_job_seekers.csv"
)


def get_connection():
    """Create and return a database connection."""

    connection = sqlite3.connect(DATABASE_FILE)
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def initialize_database():
    """Create all required database tables."""

    with get_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS personas (
                persona_id TEXT PRIMARY KEY,
                name TEXT,
                age TEXT,
                education TEXT,
                experience_level TEXT,
                career_goal TEXT,
                skills TEXT,
                job_preference TEXT,
                motivation TEXT,
                pain_point TEXT,
                behavior_summary TEXT,
                decision_style TEXT,
                risk_tolerance TEXT,
                budget_sensitivity TEXT,
                openness_to_opportunities TEXT,
                privacy_concern TEXT,
                motivation_level TEXT,
                trust_in_platform TEXT,
                created_at TEXT
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS experiments (
                experiment_id INTEGER PRIMARY KEY AUTOINCREMENT,
                feature_name TEXT NOT NULL,
                description TEXT,
                status TEXT DEFAULT 'Created',
                created_at TEXT NOT NULL
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS simulation_results (
                result_id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_id INTEGER NOT NULL,
                persona_id TEXT NOT NULL,
                evaluation_score REAL,
                simulated_action TEXT,
                response_summary TEXT,
                created_at TEXT NOT NULL,

                FOREIGN KEY (experiment_id)
                    REFERENCES experiments(experiment_id),

                FOREIGN KEY (persona_id)
                    REFERENCES personas(persona_id),

                UNIQUE (experiment_id, persona_id),

                CHECK (
                    evaluation_score IS NULL
                    OR evaluation_score BETWEEN 0 AND 100
                )
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
                feedback_id INTEGER PRIMARY KEY AUTOINCREMENT,
                result_id INTEGER NOT NULL,
                feedback_type TEXT,
                feedback_text TEXT,
                concern TEXT,
                suggestion TEXT,
                created_at TEXT NOT NULL,

                FOREIGN KEY (result_id)
                    REFERENCES simulation_results(result_id)
            )
        """)

    print("Database tables initialized successfully.")


def import_personas_from_csv():
    """Import existing synthetic personas into SQLite."""

    if not PERSONA_CSV.exists():
        print("Persona CSV file not found.")
        return

    with PERSONA_CSV.open(
        "r", newline="", encoding="utf-8-sig"
    ) as file:

        reader = csv.DictReader(file)
        personas = list(reader)

    if not personas:
        print("No personas available to import.")
        return

    with get_connection() as connection:

        for persona in personas:

            connection.execute("""
                INSERT OR IGNORE INTO personas (
                    persona_id, name, age, education,
                    experience_level, career_goal, skills,
                    job_preference, motivation, pain_point,
                    behavior_summary, decision_style,
                    risk_tolerance, budget_sensitivity,
                    openness_to_opportunities, privacy_concern,
                    motivation_level, trust_in_platform, created_at
                )
                VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
            """, (
                persona.get("persona_id", ""),
                persona.get("name", ""),
                persona.get("age", ""),
                persona.get("education", ""),
                persona.get("experience_level", ""),
                persona.get("career_goal", ""),
                persona.get("skills", ""),
                persona.get("job_preference", ""),
                persona.get("motivation", ""),
                persona.get("pain_point", ""),
                persona.get("behavior_summary", ""),
                persona.get("decision_style", ""),
                persona.get("risk_tolerance", ""),
                persona.get("budget_sensitivity", ""),
                persona.get("openness_to_opportunities", ""),
                persona.get("privacy_concern", ""),
                persona.get("motivation_level", ""),
                persona.get("trust_in_platform", ""),
                persona.get("created_at", "")
            ))

    print(f"Processed {len(personas)} persona records.")


def count_personas():
    """Return the number of personas stored in SQLite."""

    with get_connection() as connection:
        result = connection.execute(
            "SELECT COUNT(*) FROM personas"
        ).fetchone()

    return result[0]

def create_experiment(feature_name, description):
    """Create and store a new product-testing experiment."""

    created_at = datetime.now().isoformat(timespec="seconds")

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO experiments (
                feature_name,
                description,
                status,
                created_at
            )
            VALUES (?, ?, ?, ?)
        """, (
            feature_name,
            description,
            "Created",
            created_at
        ))

        experiment_id = cursor.lastrowid

    print(f"Experiment created successfully. ID: {experiment_id}")

    return experiment_id

def save_simulation_result(
    experiment_id,
    persona_id,
    evaluation_score,
    simulated_action,
    response_summary
):
    """Save one persona's product evaluation result."""

    created_at = datetime.now().isoformat(timespec="seconds")

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO simulation_results (
                experiment_id,
                persona_id,
                evaluation_score,
                simulated_action,
                response_summary,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            experiment_id,
            persona_id,
            evaluation_score,
            simulated_action,
            response_summary,
            created_at
        ))

        result_id = cursor.lastrowid

    print(f"Simulation result saved. ID: {result_id}")

    return result_id

def save_feedback(
    result_id,
    feedback_type,
    feedback_text,
    concern,
    suggestion
):
    """Save simulated feedback for a simulation result."""

    created_at = datetime.now().isoformat(timespec="seconds")

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO feedback (
                result_id,
                feedback_type,
                feedback_text,
                concern,
                suggestion,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            result_id,
            feedback_type,
            feedback_text,
            concern,
            suggestion,
            created_at
        ))

        feedback_id = cursor.lastrowid

    print(f"Feedback saved successfully. ID: {feedback_id}")

    return feedback_id

def get_experiment_results(experiment_id):
    """Retrieve simulation results and feedback for an experiment."""

    with get_connection() as connection:
        results = connection.execute("""
            SELECT
                sr.result_id,
                sr.persona_id,
                p.name,
                sr.evaluation_score,
                sr.simulated_action,
                sr.response_summary,
                f.feedback_type,
                f.feedback_text,
                f.concern,
                f.suggestion
            FROM simulation_results sr
            JOIN personas p
                ON sr.persona_id = p.persona_id
            LEFT JOIN feedback f
                ON sr.result_id = f.result_id
            WHERE sr.experiment_id = ?
            ORDER BY sr.result_id
        """, (experiment_id,)).fetchall()

    return results

def evaluate_persona(persona):
    """
    Calculate a rule-based feature acceptance score
    for personalised job recommendations.

    This is a synthetic evaluation, not real user feedback.
    """

    motivation_scores = {
        "High": 20,
        "Medium": 12,
        "Low": 5
    }

    trust_scores = {
        "High": 20,
        "Medium": 12,
        "Low": 5
    }

    openness_scores = {
        "High": 20,
        "Medium": 12,
        "Low": 5
    }

    privacy_scores = {
        "Low": 15,
        "Medium": 10,
        "High": 5
    }

    budget_scores = {
        "High": 15,
        "Medium": 10,
        "Low": 5
    }

    decision_scores = {
        "Compares several options before deciding": 10,
        "Careful and evidence-based": 10,
        "Seeks advice before making a decision": 8,
        "Quick and opportunity-focused": 8
    }

    score = (
        motivation_scores.get(persona.get("motivation_level"), 5)
        + trust_scores.get(persona.get("trust_in_platform"), 5)
        + openness_scores.get(
            persona.get("openness_to_opportunities"), 5
        )
        + privacy_scores.get(persona.get("privacy_concern"), 5)
        + budget_scores.get(persona.get("budget_sensitivity"), 5)
        + decision_scores.get(persona.get("decision_style"), 5)
    )

    if score >= 75:
        action = "Explore recommended jobs"
    elif score >= 55:
        action = "Review recommendations carefully"
    else:
        action = "Avoid or ignore recommendations"

    return score, action


if __name__ == "__main__":

    initialize_database()
    import_personas_from_csv()

    print("Personas stored in database:", count_personas())
