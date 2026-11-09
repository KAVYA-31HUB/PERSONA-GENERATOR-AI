
from pathlib import Path
import pandas as pd

PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "nextgig_jobs_2026-06.parquet"

df = pd.read_parquet(DATA_FILE)

# Standardise text fields for analysis
for column in [
    "title", "normalized_title", "country",
    "employment_type", "experience_level", "skills_required"
]:
    df[column] = df[column].astype("string").str.strip()

# Combine common country-name variations
country = df["country"].str.lower().replace({
    "usa": "united states",
    "us": "united states",
    "united states of america": "united states",
    "uk": "united kingdom",
})

india = country.eq("india")

# Identify potential internships using three fields
employment = df["employment_type"].str.lower()
title = df["title"].str.lower()
normalized_title = df["normalized_title"].str.lower()
experience = df["experience_level"].str.lower()

internship_candidates = (
    employment.str.contains(r"\bintern(?:ship)?\b", na=False)
    | title.str.contains(r"\bintern(?:ship)?\b", na=False)
    | normalized_title.str.contains(r"\bintern(?:ship)?\b", na=False)
    | experience.str.contains(r"\bintern(?:ship)?\b", na=False)
)

india_internships = df[india & internship_candidates].copy()

# Find potential technology-related roles using titles and skills
it_keywords = (
    r"\bsoftware\b|\bdeveloper\b|\bdevelopment\b|"
    r"\bengineer\b|\bengineering\b|\bprogrammer\b|"
    r"\bdata\b|\banalytics\b|\bartificial intelligence\b|"
    r"\bmachine learning\b|\bAI\b|\bIT\b|"
    r"\bcybersecurity\b|\bcloud\b|\bweb\b|"
    r"\breact\b|\bpython\b|\bjava\b|\bsql\b|"
    r"\bmobile\b|\btechnology\b"
)

search_text = (
    india_internships["title"].fillna("") + " "
    + india_internships["normalized_title"].fillna("") + " "
    + india_internships["skills_required"].fillna("")
)

it_mask = search_text.str.contains(
    it_keywords, case=False, regex=True, na=False
)

it_internships = india_internships[it_mask]

columns = [
    "title", "company_name", "city", "employment_type",
    "experience_level", "skills_required"
]

print("=== INDIA INTERNSHIP CANDIDATES ===")
print("Total candidates:", len(india_internships))

print("\n=== POTENTIAL IT-RELATED INTERNSHIPS IN INDIA ===")
print("Matching records:", len(it_internships))

print("\nCandidate roles:")
if it_internships.empty:
    print("No matching records found.")
else:
    print(
        it_internships[columns]
        .drop_duplicates()
        .to_string(index=False, max_colwidth=70)
    )

print("\n=== IMPORTANT DATA QUALITY CHECK ===")
print(
    "Candidates with missing skills:",
    int(india_internships["skills_required"].isna().sum())
)

print("\nOriginal Parquet dataset was not modified.")
