
import pandas as pd

# Step 1: Read the original dataset
df = pd.read_csv("data/job_recommendation_dataset.csv")

print("Original dataset shape:", df.shape)

# Step 2: Remove extra spaces from column names
df.columns = df.columns.str.strip()

# Step 3: Remove extra spaces from text values
text_columns = df.select_dtypes(include="object").columns

for column in text_columns:
    df[column] = df[column].str.strip()

# Step 4: Remove exact duplicate rows, if any
df = df.drop_duplicates()

# Step 5: Check for missing values after cleaning
print("\nMissing values after cleaning:")
print(df.isnull().sum())

# Step 6: Save the cleaned dataset separately
df.to_csv("data/jobs_cleaned.csv", index=False)

print("\nCleaned dataset shape:", df.shape)
print("Cleaned dataset saved to data/jobs_cleaned.csv")
