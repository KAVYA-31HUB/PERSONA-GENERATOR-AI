
from pathlib import Path
import pandas as pd

# Locate the new dataset
PROJECT_FOLDER = Path(__file__).resolve().parent
DATA_FILE = PROJECT_FOLDER / "data" / "nextgig_jobs_2026-06.parquet"

print("=== NextGig Job Dataset Inspection ===")

# Check whether the file exists
if not DATA_FILE.exists():
    raise FileNotFoundError(f"Dataset not found: {DATA_FILE}")

# Load the Parquet dataset
df = pd.read_parquet(DATA_FILE)

# 1. Dataset size
print("\n1. Dataset Size")
print("Rows:", df.shape[0])
print("Columns:", df.shape[1])

# 2. Column names
print("\n2. Column Names")
for column in df.columns:
    print("-", column)

# 3. Missing values
print("\n3. Missing Values")
missing = df.isnull().sum()
missing = missing[missing > 0].sort_values(ascending=False)

if missing.empty:
    print("No missing values found.")
else:
    print(missing.to_string())

print("\nTotal missing cells:", int(df.isnull().sum().sum()))

# 4. Duplicate records
print("\n4. Duplicate Records")
print("Exact duplicate rows:", int(df.duplicated().sum()))

# 5. Inspect important fields
print("\n5. Important Field Values")

field_groups = {
    "Job titles": ["title", "job_title", "position"],
    "Employment type": ["employment_type", "job_type"],
    "Country": ["country"],
    "City": ["city"],
    "Location": ["location"],
    "Work arrangement": ["remote", "work_model", "workplace"],
    "Salary details": ["salary", "compensation", "currency", "pay_period"],
    "Skills": ["skill"],
    "Experience": ["experience"],
    "Education": ["education", "qualification"],
}

for label, keywords in field_groups.items():
    matching_columns = [
        column for column in df.columns
        if any(keyword in str(column).lower() for keyword in keywords)
    ]

    print(f"\n{label}:")

    if not matching_columns:
        print("No matching column found.")
        continue

    for column in matching_columns:
        print(f"\n{column}:")
        print(df[column].value_counts(dropna=False).head(10).to_string())

# 6. Sample records
print("\n6. Sample Records (first 5 rows)")
print(df.head().to_string(index=False, max_cols=12, max_colwidth=60))

print("\n=== Inspection Complete ===")
