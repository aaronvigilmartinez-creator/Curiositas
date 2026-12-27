from pathlib import Path
import json
import openpyxl


ROOT = Path(__file__).resolve().parents[1]
WORKBOOK_DIR = ROOT / "data" / "gpk" / "workbooks"
OUTPUT_DIR = ROOT / "data" / "gpk" / "reconnaissance"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def clean(value):
    if value is None:
        return None

    if isinstance(value, str):
        value = value.replace("\x00", "").strip()

        if not value:
            return None

    return value


def inspect_sheet(ws):
    rows = []

    for row in ws.iter_rows(values_only=True):
        cleaned = [clean(value) for value in row]

        if any(value is not None for value in cleaned):
            rows.append(cleaned)

    return rows


def inspect_workbook(path):
    workbook = openpyxl.load_workbook(
        path,
        read_only=True,
        data_only=True
    )

    workbook_result = {
        "workbook": path.name,
        "sheets": []
    }

    for sheet_name in workbook.sheetnames:
        ws = workbook[sheet_name]

        rows = inspect_sheet(ws)

        sheet_result = {
            "sheet_name": sheet_name,
            "row_count": len(rows),
            "preview": rows[:20]
        }

        workbook_result["sheets"].append(sheet_result)

    workbook.close()

    return workbook_result


def main():

    workbooks = sorted(WORKBOOK_DIR.glob("*.xlsx"))

    if not workbooks:
        print("No Excel workbooks found.")
        print(f"Expected location: {WORKBOOK_DIR}")
        return

    print("=" * 70)
    print("CURIOSITAS — GPK WORKBOOK RECONNAISSANCE")
    print("=" * 70)

    print(f"\nFound {len(workbooks)} workbook(s).")

    reconnaissance = []

    for workbook_path in workbooks:

        print("\n" + "-" * 70)
        print(f"WORKBOOK: {workbook_path.name}")
        print("-" * 70)

        try:
            result = inspect_workbook(workbook_path)

            reconnaissance.append(result)

            for sheet in result["sheets"]:
                print(
                    f"{sheet['sheet_name']}: "
                    f"{sheet['row_count']} populated rows"
                )

        except Exception as error:
            print(f"ERROR reading {workbook_path.name}: {error}")

    output_file = OUTPUT_DIR / "gpk_workbook_recon.json"

    with output_file.open("w", encoding="utf-8") as file:
        json.dump(
            reconnaissance,
            file,
            indent=2,
            ensure_ascii=False,
            default=str
        )

    print("\n" + "=" * 70)
    print("RECONNAISSANCE COMPLETE")
    print("=" * 70)

    print(f"\nOutput:")
    print(output_file)


if __name__ == "__main__":
    main()