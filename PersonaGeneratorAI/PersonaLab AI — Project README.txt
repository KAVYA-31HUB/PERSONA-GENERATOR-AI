# PersonaLab AI — Milestone 1

## Project Overview

PersonaLab AI is a Synthetic User Generation and Product Validation Platform. For Milestone 1, the selected application domain is **Job and Internship Discovery Platform**.

The current prototype generates fictional job-seeker personas and stores them in a CSV file. It demonstrates basic persona generation and persona management using Python.

## Work Completed

- Inspected the job recommendation dataset using Python and pandas.
- Cleaned and validated the dataset.
- Performed basic data analysis to understand the dataset.
- Developed a synthetic persona generator using predefined attributes and Python's random selection.
- Implemented CRUD operations to create, view, update, and delete synthetic personas.
- Created automated unit tests using Python's `unittest` module.
- Successfully executed all six unit tests.

## Technologies Used

- **Python** — Persona generation and application logic
- **pandas** — Dataset inspection, cleaning, and analysis
- **CSV** — Dataset and persona storage
- **unittest** — Automated testing

## Project Structure

- `data/` — Contains the original dataset and cleaned dataset.
- `01_inspect_dataset.py` — Inspects the dataset.
- `02_clean_dataset.py` — Cleans the dataset.
- `03_validate_cleaned_dataset.py` — Validates the cleaned dataset.
- `04_analyze_dataset.py` — Performs basic dataset analysis.
- `PersonaLabAI_Milestone1/persona_generator.py` — Main synthetic persona generation program.
- `PersonaLabAI_Milestone1/synthetic_job_seekers.csv` — Stores generated personas.
- `PersonaLabAI_Milestone1/tests/test_persona_generator.py` — Contains automated unit tests.

## Requirements

- Python 3.9 or newer
- pandas (required for the dataset processing scripts)

The persona generator and automated tests use Python's standard library.

## How to Run the Persona Generator

1. Extract the project ZIP file.
2. Open PowerShell or Command Prompt in the main `PersonaLabAI` project folder.
3. Run the following command:

   `python .\PersonaLabAI_Milestone1\persona_generator.py`

4. Follow the menu displayed in the terminal to generate and manage synthetic personas.

## How to Run the Automated Tests

From the main project folder, run:

`python .\PersonaLabAI_Milestone1\tests\test_persona_generator.py`

The test suite checks persona generation, finding personas, handling missing IDs, saving and loading personas, updating personas, and deleting personas.

The tests use temporary CSV files so that the actual saved persona data is not modified during testing. All six tests passed successfully.

## Current Limitations

The current prototype uses predefined attributes and Python's random selection to generate synthetic personas. A trained machine learning model or connected Generative AI model has not yet been implemented.

The generated personas are fictional and are intended for demonstrating the current prototype. More advanced AI-based generation and product validation capabilities can be developed in future milestones.


### Dataset Source and Licence

The project uses the **Multi-ATS Job Postings Snapshot (June 2026)** published by NextGig-Rocks on Hugging Face.

- **Source:** https://huggingface.co/datasets/NextGig-Rocks/global-job-postings-multi-ats
- **Declared licence:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Licence details:** https://creativecommons.org/licenses/by/4.0/
- **Changes made:** The dataset will be inspected, filtered, and cleaned for the project's job-discovery use case.

The dataset is a snapshot of job postings, not a live job feed. Some fields may be missing or approximate, and job descriptions are generated summaries.

This project is an educational prototype and does not claim that its synthetic personas represent actual job seekers.
