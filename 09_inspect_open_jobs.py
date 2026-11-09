
from pathlib import Path
import pandas as pd

PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "jobs.csv"

if not DATA_FILE.exists():
    print("ERROR: open_jobs.csv was not found.")
    print("Check the filename and make sure it is inside the data folder.")
    raise SystemExit

print("Loading open_jobs.csv...")

try:
    df = pd.read_csv(DATA_FILE, low_memory=False)
except Exception as error:
    print("Could not read the CSV:", error)
    raise SystemExit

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
        print(f"{column}: {count:,} ({count / len(df) * 100:.1f}%)")

print("\n=== 4. EXACT DUPLICATE ROWS ===")
print(f"{int(df.duplicated().sum()):,}")

print("\n=== 5. SAMPLE RECORDS ===")
print(df.head(5).to_string(index=False, max_cols=15))

# Identify likely fields by their column names
print("\n=== 6. LOCATION, ROLE AND SKILLS SUMMARIES ===")

keywords = [
    "title", "role", "location", "country", "city",
    "employment", "job_type", "type", "description",
    "skill", "company", "source", "url", "date"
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

# Search likely location fields for India
location_columns = [
    column for column in df.columns
    if any(word in column.lower()
           for word in ["location", "country", "city", "address"])
]

print("\n=== 7. INDIA LOCATION CHECK ===")

if location_columns:
    for column in location_columns:
        values = df[column].astype("string")
        india_mask = values.str.contains(
            r"\bindia\b|\bindian\b|\bbengaluru\b|"
            r"\bbangalore\b|\bchennai\b|\bhyderabad\b|"
            r"\bpune\b|\bmumbai\b|\bnoida\b|\bgurgaon\b",
            case=False,
            na=False,
            regex=True
        )

        print(f"{column}: {int(india_mask.sum()):,} possible India matches")
else:
    print("No obvious location columns were identified.")

print("\nInspection complete. Original CSV unchanged.")
