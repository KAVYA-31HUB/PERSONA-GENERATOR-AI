from database.db_manager import get_experiment_results
from simulation_engine import generate_simulated_feedback


def capture_feedback(experiment_id):

    results = get_experiment_results(experiment_id)

    if not results:
        print("No simulation results found.")
        return

    print("\nSIMULATED FEEDBACK CAPTURE")
    print("=" * 50)

    captured = 0

    for result in results:

        feedback_type = generate_simulated_feedback(result)

        print(
        	f"Result ID: {result[0]} | "
    	        f"Feedback: {feedback_type}"
)

        captured += 1

    print("\nFEEDBACK CAPTURE COMPLETED")
    print("Experiment ID:", experiment_id)
    print("Feedback records created:", captured)


if __name__ == "__main__":
    capture_feedback(3)