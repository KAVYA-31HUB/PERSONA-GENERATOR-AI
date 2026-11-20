
import sqlite3

connection = sqlite3.connect(
    r"PersonaGeneratorAI\database\personagenerator.db"
)

print("\nMILESTONE 3 DATABASE VALIDATION")
print("=" * 55)

experiments = connection.execute("""
    SELECT experiment_id, feature_name
    FROM experiments
    ORDER BY experiment_id
""").fetchall()

for experiment_id, feature_name in experiments:

    results = connection.execute("""
        SELECT COUNT(*)
        FROM simulation_results
        WHERE experiment_id = ?
    """, (experiment_id,)).fetchone()[0]

    feedback = connection.execute("""
        SELECT COUNT(*)
        FROM feedback f
        JOIN simulation_results sr
        ON f.result_id = sr.result_id
        WHERE sr.experiment_id = ?
    """, (experiment_id,)).fetchone()[0]

    print(f"\nExperiment ID: {experiment_id}")
    print("Feature:", feature_name)
    print("Simulation results:", results)
    print("Feedback records:", feedback)

print("\nTOTAL DATABASE RECORDS")

print(
    "Personas:",
    connection.execute(
        "SELECT COUNT(*) FROM personas"
    ).fetchone()[0]
)

print(
    "Experiments:",
    connection.execute(
        "SELECT COUNT(*) FROM experiments"
    ).fetchone()[0]
)

print(
    "Simulation results:",
    connection.execute(
        "SELECT COUNT(*) FROM simulation_results"
    ).fetchone()[0]
)

print(
    "Feedback:",
    connection.execute(
        "SELECT COUNT(*) FROM feedback"
    ).fetchone()[0]
)

connection.close()

print("\nVALIDATION COMPLETED")
