import ast
import json
from pathlib import Path

import pandas as pd


# ==========================================
# 1. KONFIGURASI PATH
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "datasets"
RAW_DIR = DATA_DIR / "raw"

DATA_DIR.mkdir(parents=True, exist_ok=True)


# ==========================================
# 2. FUNGSI BANTUAN
# ==========================================

def read_csv(filename, columns=None):
    path = RAW_DIR / filename

    if not path.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {path}"
        )

    print(f"Membaca {filename}...")

    return pd.read_csv(
        path,
        usecols=columns,
        low_memory=False,
        encoding="utf-8-sig"
    )


def save_json(filename, data):
    path = DATA_DIR / filename

    with open(path, "w", encoding="utf-8") as file:
        json.dump(
            data,
            file,
            indent=4,
            ensure_ascii=False,
            allow_nan=False
        )

    print(f"Berhasil membuat: {path.name}")


def parse_list(value):
    if isinstance(value, list):
        return value

    try:
        result = ast.literal_eval(str(value))
        return result if isinstance(result, list) else []
    except (ValueError, SyntaxError):
        return []


def create_chart(chart_type, title, series, unit):
    series = series.dropna()

    return {
        "type": chart_type,
        "title": title,
        "unit": unit,
        "labels": [str(x) for x in series.index],
        "values": [
            round(float(x), 2)
            for x in series.values
        ]
    }


def top_with_others(series, limit=5):
    series = series.sort_values(ascending=False)

    result = series.head(limit).copy()

    if len(series) > limit:
        result.loc["Lainnya"] = series.iloc[limit:].sum()

    return result


# ==========================================
# 3. VIDEO GAME DATASET
# ==========================================

def process_videogames():
    print("\n=== PROCESSING VIDEO GAMES ===")

    df = read_csv("vgsales.csv")

    df["Global_Sales"] = pd.to_numeric(
        df["Global_Sales"],
        errors="coerce"
    )

    df["Year"] = pd.to_numeric(
        df["Year"],
        errors="coerce"
    )

    df = df.dropna(subset=["Global_Sales"])

    df = df[df["Global_Sales"] >= 0]

    # BAR CHART
    # Total penjualan berdasarkan platform

    platform_sales = (
        df.groupby("Platform")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
        .head(10)
    )

    # LINE CHART
    # Total penjualan berdasarkan tahun rilis

    yearly_sales = (
        df.dropna(subset=["Year"])
        .assign(Year=lambda x: x["Year"].astype(int))
        .groupby("Year")["Global_Sales"]
        .sum()
        .sort_index()
    )

    # PIE CHART
    # Distribusi penjualan berdasarkan genre

    genre_sales = (
        df.groupby("Genre")["Global_Sales"]
        .sum()
    )

    genre_sales = top_with_others(genre_sales)

    result = {
        "name": "Video Game Analytics",

        "description": (
            "Visualisasi penjualan video game global."
        ),

        "source": {
            "name": "Video Game Sales - VGChartz",
            "url": (
                "https://www.kaggle.com/datasets/"
                "gregorut/videogamesales"
            )
        },

        "summary": {
            "total_records": int(len(df)),
            "total_platforms": int(
                df["Platform"].nunique()
            ),
            "total_genres": int(
                df["Genre"].nunique()
            ),
            "total_sales": round(
                float(df["Global_Sales"].sum()), 2
            )
        },

        "charts": [
            create_chart(
                "bar",
                "Top 10 Platform Berdasarkan Penjualan",
                platform_sales,
                "Juta unit"
            ),

            create_chart(
                "line",
                "Penjualan Global Berdasarkan Tahun Rilis",
                yearly_sales,
                "Juta unit"
            ),

            create_chart(
                "pie",
                "Distribusi Penjualan Berdasarkan Genre",
                genre_sales,
                "Juta unit"
            )
        ]
    }

    save_json("videogames.json", result)


# ==========================================
# 4. MOVIE DATASET
# ==========================================

def get_primary_genre(value):
    genres = parse_list(value)

    if genres and isinstance(genres[0], dict):
        return genres[0].get(
            "name", "Unknown"
        )

    return "Unknown"


def process_movies():
    print("\n=== PROCESSING MOVIES ===")

    df = read_csv("tmdb_5000_movies.csv")

    df["revenue"] = pd.to_numeric(
        df["revenue"],
        errors="coerce"
    )

    df["release_date"] = pd.to_datetime(
        df["release_date"],
        errors="coerce"
    )

    df["year"] = df["release_date"].dt.year

    df["primary_genre"] = df["genres"].apply(
        get_primary_genre
    )

    known_genres = df[
        df["primary_genre"] != "Unknown"
    ]

    # BAR CHART
    # Pendapatan berdasarkan genre utama
    # Nilai revenue 0 tidak digunakan

    revenue_data = known_genres[
        known_genres["revenue"] > 0
    ]

    genre_revenue = (
        revenue_data
        .groupby("primary_genre")["revenue"]
        .sum()
        .sort_values(ascending=False)
        .head(10)
        / 1_000_000
    )

    # LINE CHART
    # Jumlah film berdasarkan tahun rilis

    yearly_movies = (
        df.dropna(subset=["year"])
        .assign(year=lambda x: x["year"].astype(int))
        .groupby("year")
        .size()
        .sort_index()
    )

    # PIE CHART
    # Komposisi film berdasarkan genre utama

    genre_count = top_with_others(
        df["primary_genre"].value_counts()
    )

    result = {
        "name": "Movie Industry Analytics",

        "description": (
            "Visualisasi industri film berdasarkan "
            "dataset TMDB."
        ),

        "source": {
            "name": "TMDB 5000 Movie Dataset",
            "url": (
                "https://www.kaggle.com/datasets/"
                "tmdb/tmdb-movie-metadata"
            )
        },

        "summary": {
            "total_movies": int(len(df)),

            "total_genres": int(
                known_genres["primary_genre"].nunique()
            ),

            "total_revenue": round(
                float(
                    df.loc[
                        df["revenue"] > 0, "revenue"
                    ].sum()
                ) / 1_000_000,
                2
            )
        },

        "charts": [
            create_chart(
                "bar",
                "Top 10 Genre Berdasarkan Pendapatan",
                genre_revenue,
                "Juta USD"
            ),

            create_chart(
                "line",
                "Jumlah Film Berdasarkan Tahun Rilis",
                yearly_movies,
                "Film"
            ),

            create_chart(
                "pie",
                "Komposisi Genre Utama Film",
                genre_count,
                "Film"
            )
        ]
    }

    save_json("movies.json", result)


# ==========================================
# 5. SPOTIFY DATASET
# ==========================================

def get_first_artist(value):
    artists = parse_list(value)

    return artists[0] if artists else None


def get_first_genre(value):
    genres = parse_list(value)

    return genres[0] if genres else "Unknown"


def process_spotify():
    print("\n=== PROCESSING SPOTIFY ===")

    tracks = read_csv(
        "tracks.csv",
        columns=[
            "id",
            "name",
            "popularity",
            "release_date",
            "explicit",
            "id_artists"
        ]
    )

    artists = read_csv(
        "artists.csv",
        columns=[
            "id",
            "genres"
        ]
    )

    # Membersihkan data popularitas

    tracks["popularity"] = pd.to_numeric(
        tracks["popularity"],
        errors="coerce"
    )

    tracks = tracks.dropna(
        subset=["popularity"]
    )

    tracks = tracks[
        tracks["popularity"].between(0, 100)
    ].copy()

    # Mengambil tahun rilis

    tracks["year"] = pd.to_numeric(
        tracks["release_date"]
        .astype(str)
        .str[:4],
        errors="coerce"
    )

    # Mengambil ID artis pertama

    tracks["artist_id"] = (
        tracks["id_artists"]
        .apply(get_first_artist)
    )

    # Mengambil genre pertama dari artis

    artists["genre"] = artists["genres"].apply(
        get_first_genre
    )

    artists = artists.rename(
        columns={"id": "artist_id"}
    )

    artists = artists[
        ["artist_id", "genre"]
    ].drop_duplicates(
        subset=["artist_id"]
    )

    # Menggabungkan tracks.csv dan artists.csv

    print("Menggabungkan dataset Spotify...")

    merged = tracks.merge(
        artists,
        on="artist_id",
        how="left",
        validate="many_to_one"
    )

    merged["genre"] = merged["genre"].fillna(
        "Unknown"
    )

    # BAR CHART
    # Rata-rata popularitas berdasarkan genre
    # Minimal 100 lagu per genre

    genre_stats = (
        merged[merged["genre"] != "Unknown"]
        .groupby("genre")["popularity"]
        .agg(["mean", "count"])
    )

    genre_popularity = (
        genre_stats[genre_stats["count"] >= 100]
        ["mean"]
        .sort_values(ascending=False)
        .head(10)
    )

    # LINE CHART
    # Rata-rata popularitas berdasarkan tahun rilis

    yearly_data = tracks[
        tracks["year"].between(1921, 2020)
    ].copy()

    yearly_data["year"] = (
        yearly_data["year"].astype(int)
    )

    yearly_popularity = (
        yearly_data
        .groupby("year")["popularity"]
        .mean()
        .sort_index()
    )

    # PIE CHART
    # Explicit dan Non-explicit

    explicit_labels = (
        tracks["explicit"]
        .astype(str)
        .str.lower()
        .str.strip()
        .map({
            "0": "Non-explicit",
            "0.0": "Non-explicit",
            "false": "Non-explicit",
            "1": "Explicit",
            "1.0": "Explicit",
            "true": "Explicit"
        })
    )

    explicit_count = (
        explicit_labels.value_counts()
    )

    result = {
        "name": "Spotify Music Analytics",

        "description": (
            "Visualisasi karakteristik dan "
            "popularitas musik Spotify."
        ),

        "source": {
            "name": "Spotify Dataset 1921-2020",
            "url": (
                "https://www.kaggle.com/datasets/"
                "yamaerenay/"
                "spotify-dataset-19212020-600k-tracks"
            )
        },

        "summary": {
            "total_tracks": int(len(tracks)),

            "total_artists": int(
                artists["artist_id"].nunique()
            ),

            "total_genres": int(
                merged.loc[
                    merged["genre"] != "Unknown",
                    "genre"
                ].nunique()
            ),

            "average_popularity": round(
                float(tracks["popularity"].mean()),
                2
            )
        },

        "charts": [
            create_chart(
                "bar",
                "Top 10 Genre Berdasarkan Popularitas",
                genre_popularity,
                "Skor popularitas (0-100)"
            ),

            create_chart(
                "line",
                "Popularitas Musik Berdasarkan Tahun Rilis",
                yearly_popularity,
                "Skor popularitas (0-100)"
            ),

            create_chart(
                "pie",
                "Komposisi Explicit dan Non-explicit",
                explicit_count,
                "Lagu"
            )
        ]
    }

    save_json("spotify.json", result)


# ==========================================
# 6. MAIN PROGRAM
# ==========================================

def main():
    print("=" * 50)
    print("DATAVISTA - DATA PREPROCESSING")
    print("=" * 50)

    tasks = [
        process_videogames,
        process_movies,
        process_spotify
    ]

    failed = []

    for task in tasks:
        try:
            task()

        except Exception as error:
            failed.append(task.__name__)

            print(f"\nERROR: {error}")

    print("\n" + "=" * 50)

    if failed:
        print("PREPROCESSING BELUM SEPENUHNYA BERHASIL")
        print("Proses gagal:", ", ".join(failed))
        raise SystemExit(1)

    print("SEMUA DATASET BERHASIL DIPROSES!")
    print("=" * 50)

    print("\nOutput:")
    print("- datasets/videogames.json")
    print("- datasets/movies.json")
    print("- datasets/spotify.json")


if __name__ == "__main__":
    main()