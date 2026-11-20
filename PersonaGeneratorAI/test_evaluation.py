
from simulation_engine import get_available_personas, evaluate_persona

# Load all existing synthetic personas
personas = get_available_personas()

if not personas:
    print("No personas found.")
else:
    scores = []

    print("\nPERSONA FEATURE EVALUATION")
    print("=" * 60)

    for persona in personas:
        score, action = evaluate_persona(persona)
        scores.append(score)

        print(
            f"Name: {persona['name']} | "
            f"Score: {score}/100 | "
            f"Action: {action}"
        )

    print("\nEVALUATION SUMMARY")
    print("=" * 60)
    print("Total personas evaluated:", len(scores))
    print("Average score:", round(sum(scores) / len(scores), 2))
    print("Highest score:", max(scores))
    print("Lowest score:", min(scores))
