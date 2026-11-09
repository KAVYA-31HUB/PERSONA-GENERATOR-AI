
import pandas as pd

df = pd.read_csv("data/job_recommendation_dataset.csv")

print("--- Unique Locations ---")
print(df["Location"].value_counts())

print("\n--- Unique Experience Levels ---")
print(df["Experience Level"].value_counts())

print("\n--- Industry and Job Title Combinations ---")
print(pd.crosstab(df["Industry"], df["Job Title"]).shape)

print("\n--- Sample Job, Industry and Skills ---")
print(
    df[["Job Title", "Industry", "Required Skills"]]
    .sample(15, random_state=42)
    .to_string(index=False)
)

print("\n--- Salary Values ---")
print(sorted(df["Salary"].unique())[:10])
print("Number of unique salary values:", df["Salary"].nunique())
