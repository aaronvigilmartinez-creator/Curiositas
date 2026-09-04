"""
Curiositas GPK Watchtower — Observation Intake
===============================================

Purpose:
    Accept an observation, validate it against the Curiositas
    Observation schema, and persist it as an unreviewed observation.

Principle:
    Observe first. Validate before import.

This module intentionally performs no network acquisition.
Acquisition belongs to source-specific adapters and is kept
separate from observation intake.
"""

from __future__ import annotations

import json
from pathlib import Path

from common import load_json, save_json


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
# VALIDATION
# ============================================================

def validate_observation(
    observation: dict,
    schema: dict,
) -> list[str]:
    """
    Validate an observation against the Observation schema.

    Returns:
        Empty list when valid.
        List of error messages when invalid.
    """

    errors: list[str] = []

    required_fields = schema.get(
        "required_fields",
        [],
    )

    if not isinstance(
        required_fields,
        list,
    ):
        errors.append(
            "Schema 'required_fields' must be a list."
        )

        return errors

    for field in required_fields:

        if field not in observation:

            errors.append(
                f"Missing required field: {field}"
            )

            continue

        value = observation[field]

        if value is None:

            errors.append(
                f"Required field is null: {field}"
            )

        elif (
            isinstance(value, str)
            and not value.strip()
        ):

            errors.append(
                f"Required field is empty: {field}"
            )

    allowed_types = schema.get(
        "observation_types",
        [],
    )

    observation_type = observation.get(
        "observation_type"
    )

    if observation_type not in allowed_types:

        errors.append(
            "Invalid observation_type: "
            f"{observation_type!r}. "
            f"Allowed values: {allowed_types}"
        )

    allowed_states = schema.get(
        "validation_states",
        [],
    )

    validation_state = observation.get(
        "validation_state"
    )

    if validation_state not in allowed_states:

        errors.append(
            "Invalid validation_state: "
            f"{validation_state!r}. "
            f"Allowed values: {allowed_states}"
        )

    return errors


# ============================================================
# INTAKE
# ============================================================

def intake_observation(
    observation: dict,
) -> Path:
    """
    Validate and persist an observation.

    The observation is written only when schema validation
    succeeds.

    Returns:
        Path to the persisted observation.

    Raises:
        ValueError:
            When the observation fails schema validation.
        ValueError:
            When observation_id is missing.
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
