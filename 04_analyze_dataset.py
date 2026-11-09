
import pandas as pd

# Read the cleaned dataset
df = pd.read_csv("data/jobs_cleaned.csv")

print("=== PERSONALLAB AI: DATASET ANALYSIS ===")

# 1. Dataset overview
print("\n1. Dataset Overview")
print("Total job postings:", len(df))
print("Unique job titles:", df["Job Title"].nunique())
print("Unique companies:", df["Company"].nunique())
print("Unique locations:", df["Location"].nunique())

# 2. Experience level distribution
print("\n2. Experience Level Distribution")
print(df["Experience Level"].value_counts())

# 3. Top 10 job titles
print("\n3. Top 10 Job Titles")
print(df["Job Title"].value_counts().head(10))

# 4. Industry distribution
print("\n4. Industry Distribution")
print(df["Industry"].value_counts())

# 5. Salary statistics
print("\n5. Salary Statistics")
print(df["Salary"].describe())

# 6. Most frequently mentioned skills
print("\n6. Top 15 Required Skills")
skills = (
    df["Required Skills"]
    .dropna()
    .str.split(",")
    .explode()
    .str.strip()
)

print(skills.value_counts().head(15))

print("\nDataset analysis completed.")
