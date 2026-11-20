
import sqlite3
from pathlib import Path

database_file = Path(__file__).parent / "personagenerator.db"

connection = sqlite3.connect(database_file)

persona_count = connection.execute(
    "SELECT COUNT(*) FROM personas"
).fetchone()[0]

tables = connection.execute(
    "SELECT name FROM sqlite_master WHERE type = ? ORDER BY name",
    ("table",)
).fetchall()

print("Personas:", persona_count)
print("Tables:")

for table in tables:
    print("-", table[0])

connection.close()