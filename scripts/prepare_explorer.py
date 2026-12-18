
import csv
import json
import sys
from pathlib import Path

# ==========================================
# DATAVISTA - EXPLORER PREPROCESSING
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

RAW_DIR = BASE_DIR / "datasets" / "raw"
OUTPUT_DIR = BASE_DIR / "datasets" / "explorer"

PREVIEW_LIMIT = 1000

DATASETS = {
    "vgsales.csv": "videogames.json",
    "tmdb_5000_movies.csv": "movies.json",
    "tracks.csv": "spotify_tracks.json",
    "artists.csv": "spotify_artists.json"
}

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

csv.field_size_limit(10 * 1024 * 1024)


def prepare_dataset(csv_filename, json_filename):

    input_path = RAW_DIR / csv_filename
    output_path = OUTPUT_DIR / json_filename

    if not input_path.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {input_path}"
        )

    print(f"\nProcessing: {csv_filename}")

    preview_rows = []
    total_rows = 0

    with input_path.open(
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.reader(file)

        headers = next(reader, None)

        if not headers:
            raise ValueError("Header CSV tidak ditemukan.")

        for row in reader:

            if not row or not any(
                value.strip() for value in row
            ):
                continue

            total_rows += 1

            if len(preview_rows) < PREVIEW_LIMIT:

                # Menyesuaikan panjang baris dengan header.
                row = (
                    row + [""] * len(headers)
                )[:len(headers)]

                preview_rows.append(row)

    result = {
        "filename": csv_filename,
        "fileBytes": input_path.stat().st_size,
        "totalRows": total_rows,
        "totalColumns": len(headers),
        "previewRows": len(preview_rows),
        "previewLimit": PREVIEW_LIMIT,
        "isPreview": total_rows > len(preview_rows),
        "headers": headers,
        "rows": preview_rows
    }

    with output_path.open(
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            result,
            file,
            ensure_ascii=False,
            separators=(",", ":")
        )

    size = output_path.stat().st_size / 1024

    print(f"Total records : {total_rows:,}")
    print(f"Preview       : {len(preview_rows):,}")
    print(f"Columns       : {len(headers)}")
    print(f"JSON size     : {size:,.2f} KB")
    print(f"Saved         : {output_path.name}")


def main():

    print("=" * 50)
    print("DATAVISTA - PREPARE DATA EXPLORER")
    print("=" * 50)

    failed = []

    for csv_filename, json_filename in DATASETS.items():

        try:
            prepare_dataset(
                csv_filename,
                json_filename
            )

        except Exception as error:

            failed.append(csv_filename)
            print(f"ERROR: {error}")

    print("\n" + "=" * 50)

    if failed:

        print("Some datasets failed:")
        print(", ".join(failed))
        sys.exit(1)

    print("ALL EXPLORER DATASETS READY")
    print("=" * 50)


if __name__ == "__main__":
    main()
