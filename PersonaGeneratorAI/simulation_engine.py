
"""
PersonaLab AI - Milestone 3
Product Testing and User Simulation Engine
"""

from database.db_manager import (
    create_experiment,
    save_simulation_result,
    save_feedback,
    get_experiment_results
)
from persona_generator import load_personas
def get_available_personas():
    """Load all saved synthetic personas."""
    return load_personas()


def display_personas(personas):
    """Display available synthetic personas."""

    if not personas:
        print("No personas found. Generate personas first.")
        return

    print("\nAvailable Synthetic Personas")
    print("-" * 45)

    for persona in personas:
        print(
            f"ID: {persona['persona_id']} | "
            f"Name: {persona['name']} | "
            f"Experience: {persona['experience_level']}"
        )


def evaluate_persona(persona):
    """
    Calculate a rule-based evaluation score
    for personalised job recommendations.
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
        motivation_scores.get(
            persona.get("motivation_level"), 5
        )
        + trust_scores.get(
            persona.get("trust_in_platform"), 5
        )
        + openness_scores.get(
            persona.get("openness_to_opportunities"), 5
        )
        + privacy_scores.get(
            persona.get("privacy_concern"), 5
        )
        + budget_scores.get(
            persona.get("budget_sensitivity"), 5
        )
        + decision_scores.get(
            persona.get("decision_style"), 5
        )
    )

    if score >= 75:
        action = "Explore recommended jobs"
    elif score >= 55:
        action = "Review recommendations carefully"
    else:
        action = "Avoid or ignore recommendations"

    return score, action

def simulate_user_journey(persona):
    """
    Simulate a job discovery journey based on
    the synthetic persona's behavioural traits.
    """

    journey = [
        "Discovered the job platform",
        "Viewed personalised job recommendations"
    ]

    trust = persona.get("trust_in_platform", "Medium")
    openness = persona.get(
        "openness_to_opportunities", "Medium"
    )
    privacy = persona.get("privacy_concern", "Medium")
    decision_style = persona.get("decision_style", "")

    journey.append("Evaluated recommended job opportunities")

    if privacy == "High" and trust == "Low":
        journey.append("Expressed privacy concerns")
        journey.append("Exited without saving or applying")
        final_action = "Exited due to privacy concerns"

    elif openness == "Low":
        journey.append("Showed limited interest in recommendations")
        journey.append("Continued searching independently")
        final_action = "Continued independent job search"

    elif decision_style == "Compares several options before deciding":
        journey.append("Compared multiple job recommendations")
        journey.append("Saved a suitable job for later")
        final_action = "Saved a job for later"

    elif decision_style == "Careful and evidence-based":
        journey.append("Reviewed job details and requirements")
        journey.append("Checked suitability before deciding")
        journey.append("Saved a suitable job for later")
        final_action = "Saved a job after careful review"

    elif decision_style == "Seeks advice before making a decision":
        journey.append("Sought additional information")
        journey.append("Postponed the application decision")
        final_action = "Postponed application decision"

    elif openness == "High" and trust in ["High", "Medium"]:
        journey.append("Explored recommended opportunities")
        journey.append("Selected a suitable job")
        journey.append("Started the application process")
        final_action = "Started job application"

    else:
        journey.append("Reviewed available job recommendations")
        journey.append("Continued exploring opportunities")
        final_action = "Continued exploring jobs"

    journey_summary = " -> ".join(journey)

    return journey, final_action, journey_summary

def run_feature_evaluation():
    """Evaluate all personas and save results in SQLite."""

    personas = get_available_personas()

    if not personas:
        print("No personas available for evaluation.")
        return

    experiment_id = create_experiment(
        "Personalised Job Recommendations - Batch Evaluation",
        "Automatic evaluation of personalised job recommendations "
        "using synthetic persona behavioural characteristics."
    )

    scores = []
    action_counts = {
        "Explore recommended jobs": 0,
        "Review recommendations carefully": 0,
        "Avoid or ignore recommendations": 0
    }

    print("\nSTARTING BATCH EVALUATION")
    print("=" * 55)

    for persona in personas:

        score, action = evaluate_persona(persona)

        save_simulation_result(
            experiment_id=experiment_id,
            persona_id=persona["persona_id"],
            evaluation_score=score,
            simulated_action=action,
            response_summary=(
                f"Synthetic evaluation score: {score}/100. "
                f"Simulated action: {action}."
            )
        )

        scores.append(score)
        action_counts[action] += 1

        print(
            f"{persona['name']} | "
            f"Score: {score}/100 | Action: {action}"
        )

    print("\nBATCH EVALUATION SUMMARY")
    print("=" * 55)
    print("Experiment ID:", experiment_id)
    print("Total personas evaluated:", len(scores))
    print("Average score:", round(sum(scores) / len(scores), 2))
    print("Highest score:", max(scores))
    print("Lowest score:", min(scores))

    print("\nAction Distribution:")
    for action, count in action_counts.items():
        print(f"{action}: {count}")

    print("\nAll evaluation results saved in SQLite.")

def generate_simulated_feedback(result):
    """
    Generate rule-based feedback from a simulation result.
    """

    score = result[3]
    action = result[4]

    if score >= 75:
        feedback_type = "Positive"
        feedback_text = (
            "The job discovery experience appears suitable "
            "for this synthetic persona."
        )
        concern = "Some job recommendations may still need improvement."
        suggestion = "Provide more personalised job recommendations."

    elif score >= 55:
        feedback_type = "Neutral"
        feedback_text = (
            "The synthetic persona showed moderate interest "
            "in the job discovery experience."
        )
        concern = "The persona may need more information before deciding."
        suggestion = "Provide clearer job descriptions and requirements."

    else:
        feedback_type = "Negative"
        feedback_text = (
            "The synthetic persona showed low acceptance "
            "of the job discovery experience."
        )
        concern = "The recommendations may not match the persona's preferences."
        suggestion = "Improve personalisation and build platform trust."

    save_feedback(
        result_id=result[0],
        feedback_type=feedback_type,
        feedback_text=feedback_text,
        concern=concern,
        suggestion=suggestion
    )

    return feedback_type
if __name__ == "__main__":
    personas = get_available_personas()
    display_personas(personas)
