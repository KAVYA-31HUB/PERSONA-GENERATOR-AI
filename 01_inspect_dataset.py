import pandas as pd

# Load the job recommendation dataset
df = pd.read_csv("data/job_recommendation_dataset.csv")

# Display the first five rows
print("\n--- First 5 Rows ---")
print(df.head())

# Display the number of rows and columns
print("\n--- Dataset Size ---")
print(df.shape)

# Display all column names
print("\n--- Column Names ---")
print(df.columns.tolist())

# Display information about each column
print("\n--- Dataset Information ---")
df.info()

# Count missing values in each column
print("\n--- Missing Values ---")
print(df.isnull().sum())

# Count duplicate rows
print("\n--- Duplicate Rows ---")
print(df.duplicated().sum())


# Check salary statistics
print("\n--- Salary Statistics ---")
print(df["Salary"].describe())

# Check experience levels
print("\n--- Experience Levels ---")
print(df["Experience Level"].value_counts())

# Check the most common industries
print("\n--- Top 10 Industries ---")
print(df["Industry"].value_counts().head(10))

# Check the most common job titles
print("\n--- Top 10 Job Titles ---")
print(df["Job Title"].value_counts().head(10))

# Check whether any text columns contain empty spaces
print("\n--- Blank Text Values ---")
text_columns = df.select_dtypes(include="object").columns

for column in text_columns:
    blank_count = df[column].str.strip().eq("").sum()
    print(f"{column}: {blank_count}")
