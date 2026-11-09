
"""
PersonaLab AI - Synthetic User Generation Prototype

Uses predefined templates and Python's random module to create
fictional personas. Ollama with Llama 3.2 generates behavior
profiles and synthetic interview responses.

This is an initial prototype using a pretrained language model.
The model has not been trained or fine-tuned for this project.
"""

import csv
import random
import json
import urllib.request
import urllib.error
from pathlib import Path
from uuid import uuid4
from datetime import datetime

DATA_FILE = Path(__file__).with_name("synthetic_job_seekers.csv")
HISTORY_FILE = Path(__file__).with_name("interaction_history.csv")

HISTORY_FIELDS = [
    "persona_id",
    "question",
    "response",
    "timestamp",
]
FIELDS = [
    "persona_id", "name", "age", "education", "experience_level",
    "career_goal", "skills", "job_preference", "motivation",
    "pain_point", "behavior_summary", "decision_style",
    "risk_tolerance", "budget_sensitivity",
    "openness_to_opportunities", "privacy_concern",
    "motivation_level", "trust_in_platform", "created_at"
]

NAMES = [
    "Kiran Shah", "Nisha Kumar", "Vikram Iyer", "Sana Ali",
    "Rohit Patel", "Priya Das", "Aditya Bose", "Ishita Roy",
    "Manoj Reddy", "Aditi Verma"
]

EDUCATION = [
    "B.Tech Information Technology", "B.E. Computer Science",
    "B.Sc Computer Science", "MCA", "B.Com"
]

EXPERIENCE = [
    "Internship seeker", "Recent graduate", "Career switcher",
    "Experienced candidate"
]

GOALS = [
    "Find a software development internship",
    "Get an entry-level IT job",
    "Move into data analytics",
    "Find a remote job",
    "Build experience through an internship",
    "Find a role with career growth"
]

SKILLS = [
    "Python; SQL; HTML; CSS",
    "Java; SQL; Git",
    "Python basics; Pandas; Excel",
    "JavaScript; React basics",
    "Manual testing; Excel; Python basics",
    "C++; Data Structures; Git"
]

PREFERENCES = ["Remote", "Hybrid", "On-site", "Remote or hybrid"]
MOTIVATIONS = ["Low", "Medium", "High"]

PAIN_POINTS = [
    "Many listings ask for prior experience",
    "Job requirements are difficult to understand",
    "Salary information is missing",
    "Worried about fake job postings",
    "Not sure which roles match current skills",
    "Application forms take too long"
]

BEHAVIORS = [
    "Checks eligibility before applying",
    "Compares job descriptions and company reviews",
    "Applies to several suitable openings",
    "Looks for training and skill-development opportunities",
    "Checks employer details before sharing information",
    "Applies selectively based on role and salary"
]

DECISION_STYLES = [
    "Careful and evidence-based",
    "Quick and opportunity-focused",
    "Compares several options before deciding",
    "Seeks advice before making a decision"
]

RISK_TOLERANCE = ["Low", "Medium", "High"]
BUDGET_SENSITIVITY = ["Low", "Medium", "High"]
OPENNESS_TO_OPPORTUNITIES = ["Low", "Medium", "High"]
PRIVACY_CONCERN = ["Low", "Medium", "High"]
MOTIVATION_LEVEL = ["Low", "Medium", "High"]
TRUST_IN_PLATFORM = ["Low", "Medium", "High"]


def validate_persona(persona):
    """Check whether a persona has valid attribute values."""
    errors = []

    # Check required fields.
    for field in FIELDS:
        if not persona.get(field):
            errors.append(f"{field} is missing")

    # Check age and experience consistency.
    try:
        age = int(persona["age"])
        experience = persona["experience_level"]

        age_ranges = {
            "Internship seeker": (18, 24),
            "Recent graduate": (21, 26),
            "Career switcher": (24, 30),
            "Experienced candidate": (25, 35),
        }

        if not 18 <= age <= 100:
            errors.append("Age must be between 18 and 100")
        elif experience in age_ranges:
            minimum, maximum = age_ranges[experience]

            if not minimum <= age <= maximum:
                errors.append(
                    "Age does not match the experience level"
                )

    except (ValueError, TypeError):
        errors.append("Age must be a valid number")

    # Check predefined trait values.
    trait_options = {
        "motivation": MOTIVATIONS,
        "risk_tolerance": RISK_TOLERANCE,
        "budget_sensitivity": BUDGET_SENSITIVITY,
        "openness_to_opportunities": OPENNESS_TO_OPPORTUNITIES,
        "privacy_concern": PRIVACY_CONCERN,
        "motivation_level": MOTIVATION_LEVEL,
        "trust_in_platform": TRUST_IN_PLATFORM,
    }

    for field, allowed_values in trait_options.items():
        if persona.get(field) not in allowed_values:
            errors.append(f"{field} has an invalid value")

    return errors

def check_attribute_consistency(persona):
    """Check for possible conflicts between related persona attributes."""
    warnings = []

    career_goal = persona.get("career_goal", "").lower()
    job_preference = persona.get("job_preference", "").lower()

    if "remote job" in career_goal and job_preference == "on-site":
        warnings.append(
            "Career goal is to find a remote job, but job preference is On-site."
        )

    return warnings

def check_behavior_consistency(persona):
    """Report possible conflicts between persona traits and behavior."""
    warnings = []
    summary = persona.get("behavior_summary", "").lower()

    if not summary.strip():
        warnings.append("Behavior summary is empty.")
        return warnings

    # Check privacy-related behavior.
    if persona.get("privacy_concern") == "High":
        if any(phrase in summary for phrase in [
            "share all personal information freely",
            "shares personal information without checking",
            "does not care about privacy",
            "is not concerned about privacy",
        ]):
            warnings.append(
                "Behavior may conflict with high privacy concern."
            )

    # Check trust-related behavior.
    if persona.get("trust_in_platform") == "Low":
        if any(phrase in summary for phrase in [
            "trusts every job listing",
            "never checks employers",
            "applies without verifying",
            "trusts all employers",
        ]):
            warnings.append(
                "Behavior may conflict with low platform trust."
            )

    # Check motivation-related behavior.
    if persona.get("motivation_level") == "Low":
        if any(phrase in summary for phrase in [
            "actively applies every day",
            "constantly searches for jobs",
            "is highly motivated",
            "spends hours every day applying",
        ]):
            warnings.append(
                "Behavior may conflict with low motivation."
            )

    # Check decision style.
    if persona.get("decision_style") == "Quick and opportunity-focused":
        if any(phrase in summary for phrase in [
            "takes a long time to make decisions",
            "spends weeks deciding",
            "always delays applying",
        ]):
            warnings.append(
                "Behavior may conflict with quick decision-making."
            )

    return warnings


def generate_behavior_profile(persona):
    """Create a rule-based behavior description from persona traits."""
    behaviors = []

    if persona["privacy_concern"] == "High":
        behaviors.append(
            "Carefully checks privacy policies before sharing information"
        )
    elif persona["privacy_concern"] == "Medium":
        behaviors.append(
            "Checks what personal information is required"
        )
    else:
        behaviors.append(
            "Is generally comfortable sharing information when applying"
        )

    if persona["trust_in_platform"] == "Low":
        behaviors.append(
            "Verifies employers and job listings before applying"
        )
    elif persona["trust_in_platform"] == "Medium":
        behaviors.append(
            "Checks employer details when something seems uncertain"
        )
    else:
        behaviors.append(
            "Is generally comfortable using familiar job platforms"
        )

    if persona["budget_sensitivity"] == "High":
        behaviors.append(
            "Pays close attention to salary, travel costs, and unpaid work"
        )
    elif persona["budget_sensitivity"] == "Medium":
        behaviors.append(
            "Considers compensation alongside career growth"
        )
    else:
        behaviors.append(
            "May prioritize role suitability and learning opportunities "
            "over compensation"
        )

    if persona["openness_to_opportunities"] == "High":
        behaviors.append(
            "Explores different roles and new career opportunities"
        )
    elif persona["openness_to_opportunities"] == "Medium":
        behaviors.append(
            "Considers new roles when they match career goals"
        )
    else:
        behaviors.append(
            "Prefers familiar roles that closely match current skills"
        )

    if persona["motivation_level"] == "High":
        behaviors.append(
            "Actively searches for jobs and improves relevant skills"
        )
    elif persona["motivation_level"] == "Medium":
        behaviors.append(
            "Searches regularly when suitable opportunities are available"
        )
    else:
        behaviors.append(
            "May need additional encouragement to continue searching"
        )

    persona["behavior_summary"] = "; ".join(behaviors)
    return persona


def generate_ai_behavior_profile(persona):
    """Use Ollama to generate a behavior profile."""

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
        "model": "llama3.2:3b",
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.3}
    }

    request = urllib.request.Request(
        "http://localhost:11434/api/generate",
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(response.read().decode("utf-8"))

        profile = result.get("response", "").strip()

        if profile:
            return profile

        print("Ollama returned an empty response. Using rule-based profile.")

    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        print(f"AI generation unavailable: {error}")
        print("Using the existing rule-based behavior profile.")

    generate_behavior_profile(persona)
    return persona["behavior_summary"]

def correct_behavior_summary(persona):
    """Ask Ollama to rewrite an inconsistent behavior summary."""
    warnings = check_behavior_consistency(persona)

    if not warnings:
        return persona["behavior_summary"]

    prompt = f"""
Rewrite this fictional job-seeker behavior summary to fix
the listed consistency problems.

Persona traits:
Motivation level: {persona['motivation_level']}
Privacy concern: {persona['privacy_concern']}
Trust in platform: {persona['trust_in_platform']}
Decision style: {persona['decision_style']}
Risk tolerance: {persona['risk_tolerance']}
Career goal: {persona['career_goal']}
Main challenge: {persona['pain_point']}

Current summary:
{persona['behavior_summary']}

Problems to fix:
{'; '.join(warnings)}

Keep all persona traits unchanged.
Write 4 to 6 sentences.
Return only the revised summary.
"""

    data = {
        "model": "llama3.2:3b",
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.2},
    }

    request = urllib.request.Request(
        "http://localhost:11434/api/generate",
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(response.read().decode("utf-8"))

        revised = result.get("response", "").strip()

        if revised:
            return revised

    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        print(f"Could not correct behavior summary: {error}")

    return persona["behavior_summary"]


def save_interaction(persona_id, question, response):
    """Save an interview interaction to the history CSV."""
    interaction = {
        "persona_id": persona_id,
        "question": question,
        "response": response,
        "timestamp": datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),
    }

    file_exists = HISTORY_FILE.exists()
    needs_header = (
        not file_exists or HISTORY_FILE.stat().st_size == 0
    )

    with open(HISTORY_FILE, "a", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=HISTORY_FIELDS)

        if needs_header:
            writer.writeheader()

        writer.writerow(interaction)


def get_interaction_history(persona_id, limit=5):
    """Retrieve recent interview interactions for one persona."""
    if not HISTORY_FILE.exists():
        return []

    interactions = []

    with open(HISTORY_FILE, "r", newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)

        for row in reader:
            if row.get("persona_id") == persona_id:
                interactions.append(row)

    return interactions[-limit:]



def load_personas():
    """Load saved profiles and migrate older CSV files if needed."""
    if not DATA_FILE.exists():
        with DATA_FILE.open("w", newline="", encoding="utf-8") as file:
            csv.DictWriter(file, fieldnames=FIELDS).writeheader()
        return []

    with DATA_FILE.open("r", newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        old_fields = reader.fieldnames or []
        personas = []

        for row in reader:
            persona = {
                field: row.get(field, "") or ""
                for field in FIELDS
            }

            if not persona["persona_id"]:
                persona["persona_id"] = (
                    f"SYN-{uuid4().hex[:10].upper()}"
                )

            personas.append(persona)

    if old_fields != FIELDS:
        save_all_personas(personas)

    return personas


def save_all_personas(personas):
    """Write all profiles to the CSV file."""
    with DATA_FILE.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(personas)


def save_persona(persona):
    """Save one newly generated profile."""
    personas = load_personas()
    personas.append(persona)
    save_all_personas(personas)


def generate_persona():
    """Generate a fictional profile using predefined attributes."""
    experience = random.choice(EXPERIENCE)

    if experience == "Internship seeker":
        age = random.randint(18, 24)
    elif experience == "Recent graduate":
        age = random.randint(21, 26)
    elif experience == "Career switcher":
        age = random.randint(24, 30)
    else:
        age = random.randint(25, 35)

    persona = {
        "persona_id": f"SYN-{uuid4().hex[:10].upper()}",
        "name": random.choice(NAMES),
        "age": age,
        "education": random.choice(EDUCATION),
        "experience_level": experience,
        "career_goal": random.choice(GOALS),
        "skills": random.choice(SKILLS),
        "job_preference": random.choice(PREFERENCES),
        "motivation": random.choice(MOTIVATIONS),
        "pain_point": random.choice(PAIN_POINTS),
        "behavior_summary": random.choice(BEHAVIORS),
        "decision_style": random.choice(DECISION_STYLES),
        "risk_tolerance": random.choice(RISK_TOLERANCE),
        "budget_sensitivity": random.choice(BUDGET_SENSITIVITY),
        "openness_to_opportunities": random.choice(
            OPENNESS_TO_OPPORTUNITIES
        ),
        "privacy_concern": random.choice(PRIVACY_CONCERN),
        "motivation_level": random.choice(MOTIVATION_LEVEL),
        "trust_in_platform": random.choice(TRUST_IN_PLATFORM),
        "created_at": datetime.now().astimezone().isoformat(
            timespec="seconds"
        ),
    }
    
    try:
        persona["behavior_summary"] = generate_ai_behavior_profile(persona)
    except Exception as error:
        print(f"AI profile generation failed: {error}")
        generate_behavior_profile(persona)

    # Check the generated persona's structured attributes.
    validation_errors = validate_persona(persona)

    if validation_errors:
        print("\nPersona validation warnings:")
        for error in validation_errors:
            print(f"- {error}")

    # Check consistency between related persona attributes.
    attribute_warnings = check_attribute_consistency(persona)

    if attribute_warnings:
        print("\nAttribute consistency warnings:")
        for warning in attribute_warnings:
            print(f"- {warning}")
    # Check whether the behavior summary conflicts with its traits.
    behavior_warnings = check_behavior_consistency(persona)

    if behavior_warnings:
        print("\nBehavior consistency warnings detected.")
        persona["behavior_summary"] = correct_behavior_summary(persona)

        # Check the revised summary again.
        remaining_warnings = check_behavior_consistency(persona)

        if remaining_warnings:
            print("Some consistency warnings remain:")
            for warning in remaining_warnings:
                print(f"- {warning}")
        else:
            print("Behavior summary corrected successfully.")

    save_persona(persona)
    return persona




def show_persona(persona):
    """Display one profile."""
    print("\n" + "-" * 55)

    for field in FIELDS:
        label = field.replace("_", " ").title()
        print(f"{label}: {persona.get(field, '')}")

    print("-" * 55)


def find_persona(personas, persona_id):
    """Find a profile by its unique ID."""
    for persona in personas:
        if persona["persona_id"].lower() == persona_id.lower():
            return persona

    return None


def generate_interview_response(persona, question):
    """Generate a rule-based answer as a fallback."""
    question_lower = question.lower()

    if any(word in question_lower for word in
           ["privacy", "personal information", "data", "security"]):
        if persona["privacy_concern"] == "High":
            return (
                "I am concerned about how my personal information is "
                "used. I would check the platform's privacy policy "
                "before sharing my details."
            )
        elif persona["privacy_concern"] == "Medium":
            return (
                "I would like to understand what information is "
                "collected and how it is used before deciding."
            )
        else:
            return (
                "I am generally comfortable sharing the information "
                "needed for an application, provided the platform "
                "appears legitimate."
            )

    elif any(word in question_lower for word in
             ["trust", "fake", "genuine", "reliable", "scam"]):
        if persona["trust_in_platform"] == "Low":
            return (
                "I would verify the employer and job details before "
                "applying because I do not automatically trust every "
                "job listing."
            )
        elif persona["trust_in_platform"] == "Medium":
            return (
                "I would check company information and reviews if "
                "anything about the listing seemed uncertain."
            )
        else:
            return (
                "I feel more comfortable using platforms I recognize, "
                "but I would still check important job details."
            )

    elif any(word in question_lower for word in
             ["salary", "pay", "money", "compensation", "unpaid"]):
        if persona["budget_sensitivity"] == "High":
            return (
                "Salary and expenses are important to me. I would "
                "compare the compensation with the work and costs "
                "involved before applying."
            )
        elif persona["budget_sensitivity"] == "Medium":
            return (
                "I would consider the salary along with the role, "
                "learning opportunities, and career growth."
            )
        else:
            return (
                "I would consider the role and learning opportunities "
                "alongside the compensation."
            )

    elif any(word in question_lower for word in
             ["motivat", "goal", "career", "future", "improve"]):
        return (
            f"My career goal is to {persona['career_goal'].lower()}. "
            f"My motivation level is {persona['motivation_level']}. "
            f"I am interested in opportunities that match my skills: "
            f"{persona['skills']}."
        )

    elif any(word in question_lower for word in
             ["challenge", "problem", "difficult", "struggle", "concern"]):
        return (
            f"One of my main challenges is {persona['pain_point']}. "
            f"I usually {persona['behavior_summary'].lower()}."
        )

    elif any(word in question_lower for word in
             ["remote", "hybrid", "location", "workplace", "onsite"]):
        return (
            f"My preferred work arrangement is "
            f"{persona['job_preference']}. I would consider whether "
            f"the work arrangement suits my needs and career goals."
        )

    elif any(word in question_lower for word in
             ["decision", "choose", "decide", "opportunity"]):
        return (
            f"My decision style is {persona['decision_style'].lower()}. "
            f"My openness to new opportunities is "
            f"{persona['openness_to_opportunities']}. "
            f"I would consider these factors before making a choice."
        )

    else:
        return (
            f"My career goal is {persona['career_goal']}. "
            f"My main job-search challenge is {persona['pain_point']}. "
            f"I prefer {persona['job_preference']} work and have "
            f"these skills: {persona['skills']}."
        )



def generate_ai_interview_response(persona, question):
    """Generate an interview answer using persona details and saved memory."""

    # Retrieve previous interactions for this persona.
    history = get_interaction_history(persona["persona_id"], limit=5)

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
        "model": "llama3.2:3b",
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0.3}
    }

    request = urllib.request.Request(
        "http://localhost:11434/api/generate",
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(response.read().decode("utf-8"))

        answer = result.get("response", "").strip()

        if answer:
            # Save only AI-generated answers to interaction history.
            save_interaction(persona["persona_id"], question, answer)
            return answer

        print("Ollama returned an empty answer. Using the rule-based response.")

    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        print(f"AI interview unavailable: {error}")
        print("Using the rule-based interview response.")

    # Keep the existing fallback if Ollama is unavailable.
    return generate_interview_response(persona, question)



def view_all_personas():
    """Display all saved profiles."""
    personas = load_personas()
    print(f"\nTotal saved personas: {len(personas)}")

    if not personas:
        print("No profiles found. Generate a persona first.")
        return

    for persona in personas:
        show_persona(persona)


def view_one_persona():
    """Display a profile using its ID."""
    personas = load_personas()
    persona_id = input("Enter persona ID: ").strip()
    persona = find_persona(personas, persona_id)

    if persona:
        show_persona(persona)
    else:
        print("Persona ID not found.")



def update_persona():
    """Update an existing profile."""
    personas = load_personas()
    persona_id = input("Enter persona ID to update: ").strip()
    persona = find_persona(personas, persona_id)

    if not persona:
        print("Persona ID not found.")
        return

    # Keep a copy of the original profile.
    original_persona = persona.copy()

    editable_fields = [
        "name", "age", "education", "experience_level",
        "career_goal", "skills", "job_preference", "motivation",
        "pain_point", "behavior_summary", "decision_style",
        "risk_tolerance", "budget_sensitivity",
        "openness_to_opportunities", "privacy_concern",
        "motivation_level", "trust_in_platform"
    ]

    show_persona(persona)
    print("Press Enter to keep an existing value.")

    for field in editable_fields:
        current = persona.get(field, "")
        new_value = input(
            f"{field.replace('_', ' ').title()} [{current}]: "
        ).strip()

        if new_value:
            if field == "age":
                try:
                    age = int(new_value)

                    if not 18 <= age <= 100:
                        print(
                            "Age must be between 18 and 100. "
                            "Keeping old value."
                        )
                        continue

                    persona[field] = str(age)

                except ValueError:
                    print("Invalid age. Keeping old value.")
            else:
                persona[field] = new_value

    # Validate the updated persona.
    validation_errors = validate_persona(persona)

    if validation_errors:
        print("\nUpdated persona has validation errors:")
        for error in validation_errors:
            print(f"- {error}")

        # Restore the original profile.
        persona.clear()
        persona.update(original_persona)

        print("Update cancelled. Original persona retained.")
        return

    # Check consistency between related attributes.
    attribute_warnings = check_attribute_consistency(persona)
    behavior_warnings = check_behavior_consistency(persona)

    all_warnings = attribute_warnings + behavior_warnings

    if all_warnings:
        print("\nConsistency warnings:")
        for warning in all_warnings:
            print(f"- {warning}")

        confirm = input(
            "\nDo you still want to save these changes? (y/n): "
        ).strip().lower()

        if confirm not in ("y", "yes"):
            persona.clear()
            persona.update(original_persona)
            print("Update cancelled. Original persona retained.")
            return

    save_all_personas(personas)
    print("Persona updated successfully.")



def delete_persona():
    """Delete a profile after confirmation."""
    personas = load_personas()
    persona_id = input("Enter persona ID to delete: ").strip()
    persona = find_persona(personas, persona_id)

    if not persona:
        print("Persona ID not found.")
        return

    show_persona(persona)
    confirm = input("Delete this profile? (y/n): ").strip().lower()

    if confirm == "y":
        personas.remove(persona)
        save_all_personas(personas)
        print("Persona deleted successfully.")
    else:
        print("Deletion cancelled.")


def generate_survey_responses(persona):
    """Generate survey answers using the persona's traits."""

    privacy = {
        "Low": "Not very concerned, if the platform is legitimate.",
        "Medium": "I want to understand how my information will be used.",
        "High": "Very concerned. I check privacy policies before sharing data."
    }

    trust = {
        "Low": "I verify the employer and job details carefully.",
        "Medium": "I check company details when I have doubts.",
        "High": "I generally feel comfortable, but still verify important details."
    }

    budget = {
        "Low": "Salary matters, but role and learning opportunities matter too.",
        "Medium": "I consider salary along with career growth.",
        "High": "Salary and related expenses are very important to me."
    }

    openness = {
        "Low": "I prefer familiar roles that match my current skills.",
        "Medium": "I consider new roles if they match my career goals.",
        "High": "I am willing to explore different roles and opportunities."
    }

    motivation = {
        "Low": "I need more encouragement and suitable opportunities.",
        "Medium": "I am reasonably motivated to find a suitable job.",
        "High": "I am highly motivated to improve my career."
    }

    survey = [
        (
            "1. How concerned are you about sharing personal information?",
            privacy.get(
                persona["privacy_concern"], "No response available."
            )
        ),
        (
            "2. How do you check whether a job listing is genuine?",
            trust.get(
                persona["trust_in_platform"], "No response available."
            )
        ),
        (
            "3. How important is salary when choosing a job?",
            budget.get(
                persona["budget_sensitivity"], "No response available."
            )
        ),
        (
            "4. How open are you to exploring new opportunities?",
            openness.get(
                persona["openness_to_opportunities"],
                "No response available."
            )
        ),
        (
            "5. How motivated are you to achieve your career goals?",
            motivation.get(
                persona["motivation_level"], "No response available."
            )
        )
    ]

    print("\n=== Synthetic Survey Results ===")
    print("Persona:", persona["name"])
    print("Persona ID:", persona["persona_id"])

    for question, answer in survey:
        print("\n" + question)
        print("Response:", answer)


def main():
    """Run the interactive synthetic persona application."""
    load_personas()

    while True:
        print("\n=== PersonaLab AI: Synthetic User Platform ===")
        print("1. Generate a synthetic user")
        print("2. View all saved users")
        print("3. View one user by ID")
        print("4. Update a saved user")
        print("5. Delete a saved user")
        print("6. Conduct a synthetic interview")
        print("7. Conduct a synthetic survey")
        print("8. Exit")

        choice = input("Choose an option (1-8): ").strip()

        if choice == "1":
            persona = generate_persona()
            print("\nSynthetic user generated and saved!")
            show_persona(persona)

        elif choice == "2":
            view_all_personas()

        elif choice == "3":
            view_one_persona()

        elif choice == "4":
            update_persona()

        elif choice == "5":
            delete_persona()

        elif choice == "6":
            personas = load_personas()

            if not personas:
                print("Generate a persona first.")
                continue

            persona_id = input("Enter persona ID: ").strip()
            persona = find_persona(personas, persona_id)

            if not persona:
                print("Persona ID not found.")
                continue

            show_persona(persona)

            while True:
                question = input(
                    "\nEnter an interview question "
                    "(or type 'back' to return): "
                ).strip()

                if question.lower() == "back":
                    break

                if question:
                    # Use the AI-powered response, with a rule-based fallback.
                    response = generate_ai_interview_response(
                        persona, question
                    )
                    print("\nSynthetic response:")
                    print(response)

        elif choice == "7":
            personas = load_personas()

            if not personas:
                print("Generate a persona first.")
                continue

            persona_id = input("Enter persona ID: ").strip()
            persona = find_persona(personas, persona_id)

            if not persona:
                print("Persona ID not found.")
                continue

            generate_survey_responses(persona)

        elif choice == "8":
            print("Demo ended. Your CSV data is saved.")
            break

        else:
            print("Please enter a number from 1 to 8.")


if __name__ == "__main__":
    main()
