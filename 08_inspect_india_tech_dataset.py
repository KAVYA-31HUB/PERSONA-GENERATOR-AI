
from pathlib import Path
import pandas as pd

PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = (
    PROJECT_FOLDER
    / "data"
    / "indian_tech_career_intelligence_2026.csv"
)

if not DATA_FILE.exists():
    print("Dataset file not found.")
    print("Check that it is saved in the data folder.")
    raise SystemExit

print("Loading dataset...")

df = pd.read_csv(DATA_FILE, low_memory=False)

print("\n=== 1. DATASET SIZE ===")
print("Rows:", f"{len(df):,}")
print("Columns:", len(df.columns))

print("\n=== 2. COLUMN NAMES ===")
for column in df.columns:
    print("-", column)

print("\n=== 3. MISSING VALUES ===")
missing = df.isna().sum()
missing = missing[missing > 0].sort_values(ascending=False)

if missing.empty:
    print("No missing values detected.")
else:
    for column, count in missing.items():
        percentage = count / len(df) * 100
        print(f"{column}: {count:,} ({percentage:.1f}%)")

print("\n=== 4. EXACT DUPLICATE ROWS ===")
print(int(df.duplicated().sum()))

print("\n=== 5. SAMPLE RECORDS ===")
print(df.head(5).to_string(index=False, max_cols=12))

print("\n=== 6. IMPORTANT FIELD SUMMARIES ===")
keywords = [
    "title", "employment", "intern", "country",
    "state", "city", "location", "skill",
    "experience", "work_mode", "work_type",
    "salary", "stipend", "company", "source",
    "license", "url", "posted"
]

for column in df.columns:
    if any(word in column.lower() for word in keywords):
        print(f"\n--- {column} ---")
        print(
            df[column]
            .value_counts(dropna=False)
            .head(12)
            .to_string()
        )

print("\nInspection complete. Original file unchanged.")
