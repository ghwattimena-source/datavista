# DataVista
Template website dengan tiga menu dan Chart.js. Jalankan index.html melalui VS Code Live Server. Dataset JSON masih kosong agar tidak menampilkan angka buatan.

## Sumber asli
- Video Games: https://www.kaggle.com/datasets/gregorut/videogamesales (vgsales.csv)
- Film: https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata (tmdb_5000_movies.csv)
- Spotify: https://www.kaggle.com/datasets/yamaerenay/spotify-dataset-19212020-600k-tracks (tracks.csv, artists.csv)

Simpan file asli di datasets/raw/. Olah data ke JSON masing-masing topik dengan format {"charts":[{"type":"bar","title":"Judul","unit":"Satuan","labels":[],"values":[]}]}. Tambahkan tipe line dan pie dengan format sama. Jangan gunakan angka ilustrasi sebagai data asli. Deploy folder melalui GitHub dan Vercel tanpa build command.
