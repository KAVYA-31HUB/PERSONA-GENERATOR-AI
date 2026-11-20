
from db_manager import create_experiment, get_connection

# Create a sample product-testing experiment
experiment_id = create_experiment(
    "Personalised Job Recommendations",
    "Evaluate how different synthetic job seekers respond to personalised job recommendations."
)

# Retrieve the saved experiment
with get_connection() as connection:
    experiment = connection.execute(
        "SELECT * FROM experiments WHERE experiment_id = ?",
        (experiment_id,)
    ).fetchone()

print("\nSaved Experiment:")
print(experiment)
