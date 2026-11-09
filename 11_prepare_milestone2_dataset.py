
from pathlib import Path
import pandas as pd

# Project paths
PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "nextgig_jobs_2026-06.parquet"
OUTPUT_FILE = PROJECT_FOLDER / "data" / "jobs_milestone2_candidates.csv"

# Load the original dataset without changing it
df = pd.read_parquet(DATA_FILE)

print("=== MILESTONE 2: DATA PREPARATION ===")
print("Original number of records:", len(df))

# Combine location fields to identify possible India-related jobs
location_columns = ["country", "city", "location_resolved", "locations"]

location_text = (
    df[location_columns]
    .fillna("")
    .astype(str)
    .agg(" ".join, axis=1)
)

india_pattern = (
    r"\bindia\b|\bbengaluru\b|\bbangalore\b|\bchennai\b|"
    r"\bhyderabad\b|\bpune\b|\bmumbai\b|\bnoida\b|"
    r"\bgurugram\b|\bgurgaon\b|\bnew delhi\b|\bcoimbatore\b|"
    r"\bkochi\b|\bkolkata\b|\bahmedabad\b"
)

india_mask = location_text.str.contains(
    india_pattern, case=False, regex=True
)

# Identify technology-related job titles
title_text = (
    df["title"].fillna("").astype(str)
    + " "
    + df["normalized_title"].fillna("").astype(str)
)

tech_pattern = (
    r"\bsoftware\b|\bdeveloper\b|\bprogrammer\b|"
    r"\bfrontend\b|\bfront-end\b|\bbackend\b|\bback-end\b|"
    r"\bfull[\s-]?stack\b|\bweb developer\b|"
    r"\bdata analyst\b|\bdata scientist\b|\bdata engineer\b|"
    r"\bmachine learning\b|\bartificial intelligence\b|\bAI engineer\b|"
    r"\bcloud engineer\b|\bdevops\b|\bcybersecurity\b|"
    r"\bcyber security\b|\bQA engineer\b|\btest engineer\b|"
    r"\bquality assurance\b|\bdatabase administrator\b|"
    r"\bnetwork engineer\b|\bsystems engineer\b|"
    r"\bIT support\b|\btechnical support\b|"
    r"\bmobile developer\b|\bandroid developer\b|\biOS developer\b|"
    r"\bsite reliability engineer\b|\bSRE\b"
)

tech_mask = title_text.str.contains(
    tech_pattern, case=False, regex=True
)

# Keep records that appear to be both India-related and technology-related
candidates = df[india_mask & tech_mask].copy()

# Identify possible internships for reporting only
intern_pattern = r"\bintern(?:ship)?\b"

internship_mask = (
    candidates["title"].fillna("").astype(str).str.contains(
        intern_pattern, case=False, regex=True
    )
    | candidates["employment_type"].fillna("").astype(str).str.contains(
        intern_pattern, case=False, regex=True
    )
    | candidates["experience_level"].fillna("").astype(str).str.contains(
        intern_pattern, case=False, regex=True
    )
)

print("Potential India-related technology jobs:", len(candidates))
print("Potential internship records:", int(internship_mask.sum()))

print("\n=== MOST COMMON CANDIDATE TITLES ===")
print(candidates["title"].value_counts().head(20).to_string())

print("\n=== EMPLOYMENT TYPES ===")
print(candidates["employment_type"].value_counts(dropna=False).head(15).to_string())

print("\n=== EXPERIENCE LEVELS ===")
print(candidates["experience_level"].value_counts(dropna=False).to_string())

print("\n=== MISSING VALUES IN CANDIDATES ===")
print(
    candidates[
        ["title", "skills_required", "experience_level",
         "education_level", "employment_type", "country"]
    ].isna().sum().to_string()
)

# Save a separate working file; the original Parquet stays unchanged
candidates.to_csv(OUTPUT_FILE, index=False, encoding="utf-8-sig")

print("\nCandidate dataset saved to:", OUTPUT_FILE)
print("Original Parquet file was not modified.")
