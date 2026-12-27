"""
Curiositas GPK Watchtower
=========================

Purpose:
    Validate the Watchtower configuration, create a synthetic observation,
    save it to the observations directory, and validate the saved observation
    against the Curiositas Observation schema.

Principle:
    An observation records evidence found at a source at a specific point
    in time.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_DIR = PROJECT_ROOT / "data" / "gpk"
WATCHTOWER_DIR = DATA_DIR / "watchtower"
OBSERVATIONS_DIR = DATA_DIR / "observations"

SOURCES_FILE = WATCHTOWER_DIR / "sources.json"
SCHEMA_FILE = WATCHTOWER_DIR / "observation_schema.json"


# ============================================================
# CONSTANTS
# ============================================================

TEST_OBSERVATION_ID = "OBS-TEST-001"
ACTIVE_SOURCE_ID = "topps_gpk_official"


# ============================================================
# JSON HELPERS
# ============================================================

def load_json(path: Path) -> dict:
    """Load a JSON object from disk."""

    if not path.exists():
        raise FileNotFoundError(
            f"Required file not found: {path}"
        )

    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def save_json(path: Path, data: dict) -> None:
    """Save a JSON object to disk."""

    path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    with path.open("w", encoding="utf-8") as file:
        json.dump(
            data,
            file,
            indent=2,
            ensure_ascii=False,
        )
        file.write("\n")


# ============================================================
# CONFIGURATION
# ============================================================

def load_sources() -> dict:
    """Load Watchtower source configuration."""

    return load_json(SOURCES_FILE)


def load_schema() -> dict:
    """Load the Curiositas Observation schema."""

    return load_json(SCHEMA_FILE)


def get_active_source(sources_config: dict) -> dict:
    """
    Find the configured Watchtower source by its stable ID.

    The canonical field is 'id'.

    For resilience during configuration migration, 'source_id' is also
    accepted and normalized internally to 'id'. This allows Watchtower
    to operate while the source configuration is being standardized.
    """

    sources = sources_config.get("sources")

    if not isinstance(sources, list):
        raise RuntimeError(
            "Watchtower configuration is missing a valid "
            "'sources' list."
        )

    normalized_sources = []

    for source in sources:

        if not isinstance(source, dict):
            continue

        normalized_source = dict(source)

        # Canonical field is "id".
        # Accept "source_id" as a compatibility alias.
        if not normalized_source.get("id"):
            source_id = normalized_source.get("source_id")

            if source_id:
                normalized_source["id"] = source_id

        normalized_sources.append(normalized_source)

        if normalized_source.get("id") == ACTIVE_SOURCE_ID:
            return normalized_source

    available_ids = [
        source.get("id")
        for source in normalized_sources
        if isinstance(source, dict)
    ]

    raise RuntimeError(
        f"Active source '{ACTIVE_SOURCE_ID}' was not found "
        f"in sources.json. Available source IDs: {available_ids}"
    )


def validate_active_source(source: dict) -> None:
    """
    Validate the minimum required configuration for an active source.
    """

    required_fields = [
        "id",
        "name",
        "authority",
        "source_type",
        "status",
        "source_url",
        "observation_targets",
    ]

    missing_fields = [
        field
        for field in required_fields
        if field not in source
    ]

    if missing_fields:
        raise RuntimeError(
            "Active source is missing required field(s): "
            + ", ".join(missing_fields)
        )

    if source["id"] != ACTIVE_SOURCE_ID:
        raise RuntimeError(
            f"Expected active source ID "
            f"'{ACTIVE_SOURCE_ID}', "
            f"found '{source['id']}'."
        )

    if source["status"] != "active":
        raise RuntimeError(
            f"Active source '{source['id']}' "
            "is not marked active."
        )

    if not isinstance(
        source["observation_targets"],
        list,
    ):
        raise RuntimeError(
            "Active source 'observation_targets' "
            "must be a list."
        )

    if not source["source_url"]:
        raise RuntimeError(
            f"Active source '{source['id']}' "
            "is missing source_url."
        )


# ============================================================
# CONFIGURATION INSPECTION
# ============================================================

def inspect_configuration() -> dict:
    """
    Load and validate the Watchtower configuration.

    Returns:
        The validated active source.
    """

    print()
    print("=" * 72)
    print("CURIOSTITAS GPK WATCHTOWER")
    print("=" * 72)
    print()

    sources_config = load_sources()
    schema = load_schema()

    print("Watchtower:")
    print(
        f"  {sources_config.get('watchtower', 'Not specified')}"
    )

    print("Version:")
    print(
        f"  {sources_config.get('version', 'Not specified')}"
    )

    print("Domain:")
    print(
        f"  {sources_config.get('domain', 'Not specified')}"
    )

    print("Principle:")
    print(
        f"  {sources_config.get('principle', 'Not specified')}"
    )

    print()

    print("Observation schema:")
    print(
        f"  {schema.get('schema', 'Not specified')}"
    )

    print("Schema version:")
    print(
        f"  {schema.get('version', 'Not specified')}"
    )

    print()

    active_source = get_active_source(
        sources_config
    )

    validate_active_source(
        active_source
    )

    print("Active source:")
    print(
        f"  ID:          {active_source['id']}"
    )
    print(
        f"  Name:        {active_source['name']}"
    )
    print(
        f"  Authority:   {active_source['authority']}"
    )
    print(
        f"  Type:        {active_source['source_type']}"
    )
    print(
        f"  Status:      {active_source['status']}"
    )
    print(
        f"  Source URL:  {active_source['source_url']}"
    )

    print()

    print("Observation targets:")

    for target in active_source[
        "observation_targets"
    ]:
        print(f"  - {target}")

    print()
    print("=" * 72)
    print("WATCHTOWER CONFIGURATION VALID")
    print("=" * 72)
    print()

    return active_source


# ============================================================
# OBSERVATION CREATION
# ============================================================

def create_test_observation(
    source: dict,
) -> Path:
    """
    Create a synthetic observation.

    This is a pipeline test only.
    It is NOT a real-world discovery.
    """

    validate_active_source(
        source
    )

    observed_at = datetime.now(
        timezone.utc
    ).isoformat()

    observation = {
        "observation_id": TEST_OBSERVATION_ID,
        "source_id": source["id"],
        "observed_at": observed_at,
        "source_url": source["source_url"],
        "title": "Watchtower Test Observation",
        "content": (
            "Synthetic observation created to verify "
            "the Curiositas Watchtower observation "
            "pipeline."
        ),
        "observation_type": "other",
        "validation_state": "unreviewed",
    }

    output_path = (
        OBSERVATIONS_DIR
        / f"{TEST_OBSERVATION_ID}.json"
    )

    save_json(
        output_path,
        observation,
    )

    print("=" * 72)
    print("OBSERVATION CREATED")
    print("=" * 72)
    print()

    print(
        f"Observation ID: "
        f"{observation['observation_id']}"
    )

    print(
        f"Source ID:      "
        f"{observation['source_id']}"
    )

    print(
        f"Observed At:    "
        f"{observation['observed_at']}"
    )

    print(
        f"Type:           "
        f"{observation['observation_type']}"
    )

    print(
        f"State:          "
        f"{observation['validation_state']}"
    )

    print()
    print("Output:")
    print(f"  {output_path}")
    print()

    return output_path


# ============================================================
# OBSERVATION VALIDATION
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


def validate_saved_observations() -> bool:
    """
    Validate all saved observation JSON files.
    """

    print("=" * 72)
    print("VALIDATING SAVED OBSERVATIONS")
    print("=" * 72)
    print()

    schema = load_schema()

    observation_files = sorted(
        OBSERVATIONS_DIR.glob("*.json")
    )

    if not observation_files:

        print(
            "No observation files found."
        )

        print()
        print("Valid:   0")
        print("Invalid: 0")
        print()

        return True

    valid_count = 0
    invalid_count = 0

    for observation_file in observation_files:

        try:

            observation = load_json(
                observation_file
            )

            errors = validate_observation(
                observation,
                schema,
            )

            if errors:

                invalid_count += 1

                print(
                    f"INVALID: "
                    f"{observation_file.name}"
                )

                for error in errors:
                    print(
                        f"  - {error}"
                    )

            else:

                valid_count += 1

                print(
                    f"VALID:   "
                    f"{observation_file.name}"
                )

        except json.JSONDecodeError as error:

            invalid_count += 1

            print(
                f"INVALID: "
                f"{observation_file.name}"
            )

            print(
                f"  - Invalid JSON: {error}"
            )

        except Exception as error:

            invalid_count += 1

            print(
                f"INVALID: "
                f"{observation_file.name}"
            )

            print(
                f"  - Validation error: {error}"
            )

    print()
    print("=" * 72)
    print("OBSERVATION VALIDATION COMPLETE")
    print("=" * 72)
    print()

    print(
        f"Valid:   {valid_count}"
    )

    print(
        f"Invalid: {invalid_count}"
    )

    print()

    return invalid_count == 0


# ============================================================
# MAIN PIPELINE
# ============================================================

def main() -> None:
    """
    Run the complete Watchtower test pipeline.
    """

    # Phase 1 — Configuration
    active_source = (
        inspect_configuration()
    )

    # Phase 2 — Synthetic observation
    create_test_observation(
        active_source
    )

    # Phase 3 — Validation
    validation_passed = (
        validate_saved_observations()
    )

    # Final result
    print("=" * 72)

    if validation_passed:

        print(
            "WATCHTOWER TEST PASSED"
        )

    else:

        print(
            "WATCHTOWER TEST FAILED"
        )

    print("=" * 72)
    print()


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":
    main()