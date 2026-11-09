
from pathlib import Path
import pandas as pd

PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "jobs.csv"

df = pd.read_csv(DATA_FILE, low_memory=False)

locations = df["locations"].fillna("").astype(str)

india_pattern = (
    r"\bindia\b|\bbengaluru\b|\bbangalore\b|"
    r"\bchennai\b|\bhyderabad\b|\bpune\b|"
    r"\bmumbai\b|\bnoida\b|\bgurgaon\b|"
    r"\bnew delhi\b"
)

india_jobs = df[
    locations.str.contains(india_pattern, case=False, regex=True)
].copy()

print("=== INDIA LOCATION CHECK ===")
print("Potential India records:", len(india_jobs))

print("\n=== LOCATION VALUES ===")
print(india_jobs["locations"].value_counts().head(30).to_string())

print("\n=== POSSIBLE INTERNSHIPS ===")
intern_pattern = r"\bintern(?:ship)?\b"
intern_mask = (
    india_jobs["title"].fillna("").str.contains(
        intern_pattern, case=False, regex=True
    )
    | india_jobs["employmentType"].fillna("").str.contains(
        intern_pattern, case=False, regex=True
    )
)

india_interns = india_jobs[intern_mask]

print("Potential internship records:", len(india_interns))

if not india_interns.empty:
    print(
        india_interns[
            ["company", "title", "locations", "employmentType", "applyUrl"]
        ].head(30).to_string(index=False)
    )

print("\nOriginal CSV unchanged.")
