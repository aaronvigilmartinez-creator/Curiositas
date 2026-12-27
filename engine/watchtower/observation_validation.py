"""
Curiositas Watchtower — Observation Validation
===============================================

Single shared validation implementation for Watchtower
observation consumers.

Principle:
    Observe first. Validate before import.

This module owns observation-schema validation only.
It does not acquire sources, persist observations, or
modify canonical data.
"""

from __future__ import annotations


def validate_observation(
    observation: dict,
    schema: dict,
) -> list[str]:
    """Validate an observation against the Observation schema."""

    errors: list[str] = []

    if not isinstance(observation, dict):
        return ["Observation must be a dictionary."]

    if not isinstance(schema, dict):
        return ["Observation schema must be a dictionary."]

    required_fields = schema.get("required_fields", [])

    if not isinstance(required_fields, list):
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
        elif isinstance(value, str) and not value.strip():
            errors.append(
                f"Required field is empty: {field}"
            )

    allowed_types = schema.get("observation_types", [])
    observation_type = observation.get("observation_type")

    if observation_type not in allowed_types:
        errors.append(
            "Invalid observation_type: "
            f"{observation_type!r}. "
            f"Allowed values: {allowed_types}"
        )

    allowed_states = schema.get("validation_states", [])
    validation_state = observation.get("validation_state")

    if validation_state not in allowed_states:
        errors.append(
            "Invalid validation_state: "
            f"{validation_state!r}. "
            f"Allowed values: {allowed_states}"
        )

    return errors
