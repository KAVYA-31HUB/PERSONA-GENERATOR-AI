
import sys
import unittest
import tempfile
import csv
from pathlib import Path
from unittest.mock import patch



# Allow Python to find persona_generator.py
PROJECT_FOLDER = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_FOLDER))

import persona_generator as pg


class TestPersonaGenerator(unittest.TestCase):

    def setUp(self):
        # Create a temporary folder and CSV for each test
        self.temp_dir = tempfile.TemporaryDirectory()
        self.test_csv = Path(self.temp_dir.name) / "test_personas.csv"
        self.test_history_csv = (
    Path(self.temp_dir.name) / "test_interaction_history.csv"
)
        # Redirect file operations away from your real CSV
        self.file_patch = patch.object(pg, "DATA_FILE", self.test_csv)
        self.file_patch.start()
        self.history_patch = patch.object(
    pg, "HISTORY_FILE", self.test_history_csv
)
        self.history_patch.start()
        # Start with an empty CSV containing the correct headers
        with self.test_csv.open(
            "w", newline="", encoding="utf-8"
        ) as file:
            writer = csv.DictWriter(file, fieldnames=pg.FIELDS)
            writer.writeheader()

    def tearDown(self):
        self.history_patch.stop()
        self.file_patch.stop()
        self.temp_dir.cleanup()

    def test_generate_persona(self):
        persona = pg.generate_persona()

        self.assertTrue(persona["persona_id"].startswith("SYN-"))
        self.assertIn(persona["name"], pg.NAMES)
        self.assertIn(persona["experience_level"], pg.EXPERIENCE)
        self.assertIn(persona["education"], pg.EDUCATION)

        # Confirm the generated persona was saved
        saved_personas = pg.load_personas()
        self.assertEqual(len(saved_personas), 1)
        self.assertEqual(
            saved_personas[0]["persona_id"],
            persona["persona_id"]
        )

    def test_find_persona(self):
        persona = pg.generate_persona()

        found = pg.find_persona(
            pg.load_personas(), persona["persona_id"].lower()
        )

        self.assertIsNotNone(found)
        self.assertEqual(found["persona_id"], persona["persona_id"])

    def test_find_missing_persona(self):
        found = pg.find_persona([], "SYN-NOTFOUND")
        self.assertIsNone(found)

    def test_save_and_load_persona(self):
        persona = pg.generate_persona()
        loaded = pg.load_personas()

        self.assertEqual(len(loaded), 1)
        self.assertEqual(loaded[0]["name"], persona["name"])

    def test_update_persona(self):
        persona = pg.generate_persona()

        # Supply the ID, new name, and Enter for the remaining fields.
        # Confirm the update if consistency warnings appear.
        answers = (
            [persona["persona_id"], "Test Candidate"]
            + [""] * 16
            + ["y"]
        )

        with patch("builtins.input", side_effect=answers):
            with patch("builtins.print"):
                pg.update_persona()

        updated = pg.load_personas()[0]
        self.assertEqual(updated["name"], "Test Candidate")

    def test_delete_persona(self):
        persona = pg.generate_persona()

        with patch(
            "builtins.input",
            side_effect=[persona["persona_id"], "y"]
        ):
            with patch("builtins.print"):
                pg.delete_persona()

        self.assertEqual(pg.load_personas(), [])
    def test_save_and_retrieve_interaction(self):
        persona_id = "SYN-TEST123"
        question = "What worries you about job searching?"
        response = "I worry about fake job postings."

        pg.save_interaction(persona_id, question, response)

        history = pg.get_interaction_history(persona_id)

        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["persona_id"], persona_id)
        self.assertEqual(history[0]["question"], question)
        self.assertEqual(history[0]["response"], response)
        self.assertTrue(history[0]["timestamp"])

    def test_history_is_separate_for_each_persona(self):
        pg.save_interaction(
            "SYN-TEST1", "Question 1", "Answer 1"
        )
        pg.save_interaction(
            "SYN-TEST2", "Question 2", "Answer 2"
        )

        history = pg.get_interaction_history("SYN-TEST1")

        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["response"], "Answer 1")
    
    def test_valid_persona_passes_validation(self):
        persona = pg.generate_persona()

        errors = pg.validate_persona(persona)

        self.assertEqual(errors, [])

    def test_invalid_age_experience_combination(self):
        persona = pg.generate_persona()
        persona["age"] = "40"
        persona["experience_level"] = "Internship seeker"

        errors = pg.validate_persona(persona)

        self.assertIn(
            "Age does not match the experience level",
            errors
        )

    def test_invalid_trait_value(self):
        persona = pg.generate_persona()
        persona["trust_in_platform"] = "Very High"

        errors = pg.validate_persona(persona)

        self.assertIn(
            "trust_in_platform has an invalid value",
            errors
        )
    
    def test_behavior_consistency_detects_conflict(self):
        persona = {
            "privacy_concern": "High",
            "trust_in_platform": "Low",
            "motivation_level": "Low",
            "behavior_summary": (
                "Shares personal information without checking."
            ),
        }

        warnings = pg.check_behavior_consistency(persona)

        self.assertTrue(
            any("privacy concern" in warning for warning in warnings)
        )

    def test_behavior_consistency_accepts_empty_warnings(self):
        persona = {
            "privacy_concern": "High",
            "trust_in_platform": "Low",
            "motivation_level": "Low",
            "behavior_summary": (
                "Carefully checks privacy policies and verifies "
                "employers before applying."
            ),
        }

        warnings = pg.check_behavior_consistency(persona)

        self.assertEqual(warnings, [])
    def test_attribute_consistency_detects_conflict(self):
        persona = {
            "career_goal": "Find a remote job",
            "job_preference": "On-site"
        }

        warnings = pg.check_attribute_consistency(persona)

        self.assertTrue(len(warnings) > 0)

    def test_attribute_consistency_accepts_matching_preferences(self):
        persona = {
            "career_goal": "Find a remote job",
            "job_preference": "Remote"
        }

        warnings = pg.check_attribute_consistency(persona)

        self.assertEqual(warnings, [])
if __name__ == "__main__":
    unittest.main(verbosity=2)
