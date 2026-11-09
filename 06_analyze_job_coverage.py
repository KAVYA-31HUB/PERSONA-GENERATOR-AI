
from pathlib import Path
import pandas as pd

PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "nextgig_jobs_2026-06.parquet"

df = pd.read_parquet(DATA_FILE)

# Standardise text values for analysis only
for column in ["title", "normalized_title", "country",
               "city", "employment_type", "experience_level",
               "work_model"]:
    df[column] = df[column].astype("string").str.strip()

print("=== 1. COUNTRY COVERAGE ===")

# Group common variations of country names
country = df["country"].str.lower()

country_groups = country.replace({
    "usa": "united states",
    "us": "united states",
    "united states of america": "united states",
    "uk": "united kingdom",
    "uae": "united arab emirates",
})

print(country_groups.value_counts().head(20).to_string())

india = country_groups.eq("india")
print("\nRecords listed in India:", int(india.sum()))

print("\n=== 2. INTERNSHIP-RELATED RECORDS ===")

employment = df["employment_type"].str.lower()
title = df["title"].str.lower()
normalized_title = df["normalized_title"].str.lower()
experience = df["experience_level"].str.lower()

# Three separate indicators: do not assume they mean the same thing
employment_internship = employment.str.contains(
    r"\binternship\b|\bintern\b", na=False
)

title_internship = (
    title.str.contains(r"\bintern(ship)?\b", na=False)
    | normalized_title.str.contains(r"\bintern(ship)?\b", na=False)
)

experience_intern = experience.str.contains(
    r"\bintern(ship)?\b", na=False
)

print("Employment type indicates internship:",
      int(employment_internship.sum()))
print("Title indicates internship:",
      int(title_internship.sum()))
print("Experience level indicates internship:",
      int(experience_intern.sum()))

# Broad candidate set for manual review
candidate = (
    employment_internship
    | title_internship
    | experience_intern
)

print("Combined potential internship records:",
      int(candidate.sum()))

print("\n=== 3. INTERNSHIP CANDIDATES IN INDIA ===")

india_interns = df[india & candidate]

print("Potential internship records in India:",
      len(india_interns))

columns_to_show = [
    "title", "company_name", "city", "country",
    "employment_type", "experience_level",
    "work_model", "skills_required",
    "salary_min", "salary_max", "salary_currency"
]

print("\nSample records:")
print(
    india_interns[columns_to_show]
    .head(20)
    .to_string(index=False, max_colwidth=45)
)

print("\n=== 4. USEFUL FIELD COVERAGE ===")

for column in [
    "title", "company_name", "city", "country",
    "employment_type", "experience_level",
    "skills_required", "work_model",
    "salary_min", "salary_currency"
]:
    available = int(df[column].notna().sum())
    print(
        f"{column}: {available:,}/{len(df):,} "
        f"({available / len(df) * 100:.1f}% available)"
    )

print("\n=== Analysis complete. Original file unchanged. ===")
