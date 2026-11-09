
import pandas as pd

# Read the cleaned dataset
df = pd.read_csv("data/jobs_cleaned.csv")

print("=== CLEANED DATASET VALIDATION ===")

# 1. Check dataset size
print("\nDataset shape:", df.shape)

# 2. Check column names
print("\nColumns:")
print(df.columns.tolist())

# 3. Check missing values
print("\nMissing values:")
print(df.isnull().sum())

# 4. Check exact duplicate rows
print("\nDuplicate rows:", df.duplicated().sum())

# 5. Check unique job titles
print("\nNumber of unique job titles:",
      df["Job Title"].nunique())

# 6. Check experience levels
print("\nExperience levels:")
print(df["Experience Level"].value_counts())

# 7. Check industries
print("\nIndustries:")
print(df["Industry"].value_counts())

# 8. Display sample job postings
print("\nSample job postings:")
print(df[["Job Title", "Experience Level",
          "Industry", "Required Skills"]].head(10))

print("\nValidation completed.")
