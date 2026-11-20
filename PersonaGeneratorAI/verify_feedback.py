import sqlite3

connection = sqlite3.connect(
    r"PersonaGeneratorAI\database\personagenerator.db"
)

print("\nFEEDBACK VERIFICATION")
print("=" * 45)

# Count feedback records for Experiment 3
total = connection.execute("""
    SELECT COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
    ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
""").fetchone()[0]

print("Total feedback records:", total)

# Check for duplicate feedback
duplicates = connection.execute("""
    SELECT f.result_id, COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
    ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
    GROUP BY f.result_id
    HAVING COUNT(*) > 1
""").fetchall()

print("Duplicate feedback records:", duplicates)

# Count feedback categories
categories = connection.execute("""
    SELECT f.feedback_type, COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
    ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
    GROUP BY f.feedback_type
""").fetchall()

print("\nFeedback Category Distribution:")
for category, count in categories:
    print(f"{category}: {count}")

connection.close()