
from db_manager import save_simulation_result, get_connection

# Get an existing synthetic persona from the database
with get_connection() as connection:
    persona = connection.execute(
        "SELECT persona_id, name FROM personas LIMIT 1"
    ).fetchone()

if persona is None:
    print("No personas found in the database.")
else:
    persona_id, persona_name = persona

    print("Testing with persona:", persona_name)
    print("Persona ID:", persona_id)

    # Save a sample simulation result
    result_id = save_simulation_result(
        experiment_id=1,
        persona_id=persona_id,
        evaluation_score=85,
        simulated_action="Explored recommended jobs",
        response_summary=(
            "The synthetic persona showed strong interest "
            "in personalised job recommendations."
        )
    )

    # Verify that the result was saved
    with get_connection() as connection:
        result = connection.execute(
            """
            SELECT * FROM simulation_results
            WHERE result_id = ?
            """,
            (result_id,)
        ).fetchone()

    print("\nSaved Simulation Result:")
    print(result)
