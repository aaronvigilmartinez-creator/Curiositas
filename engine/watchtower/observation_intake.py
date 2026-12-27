"""
Curiositas GPK Watchtower — Observation Intake
===============================================

Purpose:
    Accept an observation, validate it through the shared Curiositas
    Observation validator, and persist it as an unreviewed observation.

Principle:
    Observe first. Validate before import.

This module intentionally performs no network acquisition.
Acquisition belongs to source-specific adapters and is kept
separate from observation intake.
"""

from __future__ import annotations

from pathlib import Path

from common import load_json, save_json
from observation_validation import validate_observation


# ============================================================
# PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "data" / "gpk"
WATCHTOWER_DIR = DATA_DIR / "watchtower"
OBSERVATIONS_DIR = DATA_DIR / "observations"

SCHEMA_FILE = WATCHTOWER_DIR / "observation_schema.json"


# ============================================================
# SCHEMA
# ============================================================

def load_schema() -> dict:
    """Load the Curiositas Observation schema."""

    return load_json(SCHEMA_FILE)


# ============================================================
# INTAKE
# ============================================================

def intake_observation(
    observation: dict,
) -> Path:
    """
    Validate and persist an observation.

    The observation is written only when shared schema
    validation succeeds.

    Returns:
        Path to the persisted observation.

    Raises:
        ValueError:
            When the observation is not a dictionary.
        ValueError:
            When observation_id is missing or empty.
        ValueError:
            When schema validation fails.
    """

    if not isinstance(observation, dict):
        raise ValueError(
            "Observation must be a dictionary."
        )

    observation_id = observation.get(
        "observation_id"
    )

    if not isinstance(
        observation_id,
        str,
    ) or not observation_id.strip():

        raise ValueError(
            "Observation must contain a non-empty "
            "'observation_id'."
        )

    schema = load_schema()

    errors = validate_observation(
        observation,
        schema,
    )

    if errors:
        raise ValueError(
            "Observation failed schema validation:\n"
            + "\n".join(
                f"- {error}"
                for error in errors
            )
        )

    output_path = (
        OBSERVATIONS_DIR
        / f"{observation_id}.json"
    )

    save_json(
        output_path,
        observation,
    )

    return output_path


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":
    print(
        "Observation intake module loaded successfully."
    )
