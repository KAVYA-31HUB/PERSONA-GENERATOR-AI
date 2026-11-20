
from db_manager import save_feedback, get_connection

# Use the simulation result created in the previous test
result_id = 1

# Save simulated feedback
feedback_id = save_feedback(
    result_id=result_id,
    feedback_type="Positive",
    feedback_text=(
        "The recommendations match the persona's career interests."
    ),
    concern="Some recommended jobs may require more experience.",
    suggestion="Include an experience-level filter."
)

# Verify saved feedback
with get_connection() as connection:
    feedback = connection.execute(
        "SELECT * FROM feedback WHERE feedback_id = ?",
        (feedback_id,)
    ).fetchone()

print("\nSaved Feedback:")
print(feedback)
