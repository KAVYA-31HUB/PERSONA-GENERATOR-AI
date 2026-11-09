# PersonaLab AI — Synthetic User Generation Platform

## Project Overview

PersonaLab AI is a synthetic user generation platform developed as part of the Infosys Springboard AI Virtual Internship.

The selected application domain is **Job and Internship Discovery Platform**. The project focuses on generating fictional job-seeker personas with different backgrounds, career goals, preferences, and behavioural characteristics.

The current prototype supports persona generation, management, behavioural profiling, and synthetic user interactions.

## Features Implemented

- **Synthetic Persona Generation:** Creates fictional job-seeker profiles using predefined attributes and Python.
- **AI-Based Behavioural Profiling:** Uses the locally running Llama 3.2 model through Ollama to generate behavioural summaries.
- **Persona Validation:** Checks required fields, demographic constraints, and attribute consistency.
- **Behaviour Consistency Checking:** Identifies possible conflicts between persona traits and generated behavioural summaries.
- **Persona Management (CRUD):** Supports creating, viewing, updating, and deleting personas.
- **Synthetic Interviews:** Generates responses to interview questions based on persona characteristics.
- **Interaction Memory:** Stores interview interactions and uses previous responses as context for subsequent questions.
- **Synthetic Surveys:** Generates survey responses based on persona traits.
- **Automated Testing:** Includes unit tests using Python's `unittest` framework.

## Technologies Used

- **Python** — Application logic and persona generation
- **Ollama** — Local execution of the language model
- **Llama 3.2 (3B)** — Pretrained language model for behavioural summaries and interview responses
- **CSV** — Persona and interaction-history storage
- **unittest** — Automated testing
- **pandas** — Dataset inspection, cleaning, and analysis scripts

## Project Structure

```text
PersonaLabAI/
│
├── PersonaLabAI_Milestone1/
│   ├── persona_generator.py
│   └── tests/
│       └── test_persona_generator.py
│
├── 01_inspect_dataset.py
├── 02_clean_dataset.py
├── 03_check_dataset_quality.py
├── 03_validate_cleaned_dataset.py
├── 04_analyze_dataset.py
├── 05_inspect_new_dataset.py
├── 06_analyze_job_coverage.py
├── 07_analyze_it_internships.py
├── 08_inspect_india_tech_dataset.py
├── 09_inspect_open_jobs.py
├── 10_check_open_jobs_india.py
├── 11_prepare_milestone2_dataset.py
├── test_ollama.py
│
├── .gitignore
└── README.md
```

Generated persona files, interaction history, backup files, and raw datasets are excluded from the repository.

## Requirements

- Python 3.9 or newer
- Ollama
- Llama 3.2 (3B) model

The core persona generator uses Python's standard library. pandas is required for the dataset processing scripts.

## Setup and Installation

### 1. Clone the repository

```bash
git clone https://github.com/KAVYA-31HUB/PERSONA-GENERATOR-AI.git
cd PERSONA-GENERATOR-AI
```

### 2. Install Ollama

Download and install Ollama from:

https://ollama.com/

### 3. Download the language model

Open a terminal and run:

```bash
ollama pull llama3.2:3b
```

Make sure the Ollama service is running before starting the application.

### 4. Install pandas

For the dataset processing scripts, install pandas:

```bash
python -m pip install pandas
```

## How to Run the Project

From the main project folder, run:

```powershell
python .\PersonaLabAI_Milestone1\persona_generator.py
```

Follow the menu displayed in the terminal to generate and manage personas, conduct synthetic interviews, and generate survey responses.

## Running the Tests

From the main project folder, run:

```powershell
python .\PersonaLabAI_Milestone1\tests\test_persona_generator.py
```

The automated tests cover persona generation, validation, consistency checking, saving and loading, CRUD operations, and interaction history.

## Testing the Ollama Connection

To check whether Ollama is responding to requests, run:

```powershell
python .\test_ollama.py
```

This script sends a sample prompt to the locally running Llama 3.2 model and displays its response.

## Dataset Information

Job-posting datasets were explored and analysed during development to understand the job and internship discovery domain.

One of the datasets evaluated was the **Global Job Postings — Multi-ATS** dataset published by NextGig-Rocks.

- Dataset: https://huggingface.co/datasets/NextGig-Rocks/global-job-postings-multi-ats
- Declared licence: CC BY 4.0
- Licence details: https://creativecommons.org/licenses/by/4.0/

The dataset is not included in this repository. Users should check the dataset source and licence before downloading or redistributing dataset files.

## Current Scope and Limitations

- Personas are fictional and generated using predefined attributes and Python's random selection.
- Ollama runs a pretrained Llama 3.2 model locally. The model has not been trained or fine-tuned specifically for this project.
- AI-generated responses may vary between runs.
- The current implementation is a prototype. Advanced product-testing simulations, analytics, and reporting are planned for later development milestones.

## Disclaimer

This project is developed for educational purposes as part of the Infosys Springboard AI Virtual Internship. Synthetic personas do not represent actual individuals or real job seekers.