
from db_manager import get_connection

trait_columns = [
    "motivation_level",
    "trust_in_platform",
    "privacy_concern",
    "budget_sensitivity",
    "openness_to_opportunities",
    "decision_style"
]

with get_connection() as connection:

    for column in trait_columns:
        query = f"SELECT DISTINCT {column} FROM personas"

        values = connection.execute(query).fetchall()

        print(f"\n{column.upper()}")
        print("-" * 40)

        for value in values:
            print(value[0])
