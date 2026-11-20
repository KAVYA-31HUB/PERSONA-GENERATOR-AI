
import sqlite3

connection = sqlite3.connect(
    r"PersonaGeneratorAI\database\personagenerator.db"
)

print("\nPERSONALAB AI - FEEDBACK ANALYSIS")
print("=" * 55)

# Overall feedback statistics
summary = connection.execute("""
    SELECT
        COUNT(*),
        ROUND(AVG(sr.evaluation_score), 2)
    FROM feedback f
    JOIN simulation_results sr
        ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
""").fetchone()

print("Total feedback records:", summary[0])
print("Average evaluation score:", summary[1])

# Feedback category distribution
print("\nFEEDBACK CATEGORY DISTRIBUTION")

categories = connection.execute("""
    SELECT feedback_type, COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
        ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
    GROUP BY feedback_type
    ORDER BY COUNT(*) DESC
""").fetchall()

for category, count in categories:
    print(f"{category}: {count}")

# Common concerns
print("\nCOMMON USER CONCERNS")

concerns = connection.execute("""
    SELECT concern, COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
        ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
    GROUP BY concern
    ORDER BY COUNT(*) DESC
""").fetchall()

for concern, count in concerns:
    print(f"{concern}: {count}")

# Improvement suggestions
print("\nIMPROVEMENT SUGGESTIONS")

suggestions = connection.execute("""
    SELECT suggestion, COUNT(*)
    FROM feedback f
    JOIN simulation_results sr
        ON f.result_id = sr.result_id
    WHERE sr.experiment_id = 3
    GROUP BY suggestion
    ORDER BY COUNT(*) DESC
""").fetchall()

for suggestion, count in suggestions:
    print(f"{suggestion}: {count}")

connection.close()

print("\nFEEDBACK ANALYSIS COMPLETED")
