
from db_manager import get_experiment_results

results = get_experiment_results(1)

print("\nEXPERIMENT RESULTS")
print("-" * 50)

if not results:
    print("No results found.")
else:
    for result in results:
        print("Result ID:", result[0])
        print("Persona:", result[2])
        print("Score:", result[3])
        print("Action:", result[4])
        print("Feedback Type:", result[6])
        print("Feedback:", result[7])
        print("Concern:", result[8])
        print("Suggestion:", result[9])
        print("-" * 50)

    print("Total simulation results:", len(results))
