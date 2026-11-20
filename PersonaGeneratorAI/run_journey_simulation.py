
from simulation_engine import (
    get_available_personas,
    evaluate_persona,
    simulate_user_journey
)

from database.db_manager import (
    create_experiment,
    save_simulation_result
)


def run_journey_simulation():

    personas = get_available_personas()

    if not personas:
        print("No personas available.")
        return

    experiment_id = create_experiment(
        "Job Discovery User Journey Simulation",
        "Simulates how synthetic job seekers discover, "
        "evaluate and make decisions about job recommendations."
    )

    print("\nUSER JOURNEY SIMULATION")
    print("=" * 60)

    for persona in personas:

        score, _ = evaluate_persona(persona)

        journey, final_action, summary = (
            simulate_user_journey(persona)
        )

        save_simulation_result(
            experiment_id=experiment_id,
            persona_id=persona["persona_id"],
            evaluation_score=score,
            simulated_action=final_action,
            response_summary=summary
        )

        print(f"\nPersona: {persona['name']}")
        print("Journey:", summary)
        print("Final decision:", final_action)

    print("\nJOURNEY SIMULATION COMPLETED")
    print("Experiment ID:", experiment_id)
    print("Total personas simulated:", len(personas))


if __name__ == "__main__":
    run_journey_simulation()
