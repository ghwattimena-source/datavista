
// ==========================================
// DATAVISTA — DATASET CONFIGURATION
// ==========================================

const DATASETS = {

    videogames: {

        label: "Video Games",

        eyebrow: "01 / INDUSTRY OVERVIEW",

        title: "The world of gaming.",

        description:
            "Eksplorasi industri video game global berdasarkan platform, genre, dan tahun rilis melalui visualisasi data interaktif.",

        icon: "gamepad-2",

        accent: "#B66D42",
        darkAccent: "#D9A679",

        soft: "#F0E2D5",
        darkSoft: "#49362B",

        palette: [
            "#B66D42",
            "#D9A679",
            "#8A6049",
            "#DCC6AE",
            "#71856B",
            "#A6AAA0",
            "#C6B49C",
            "#52675B",
            "#E5D6C3",
            "#9B8069"
        ],

        file: "datasets/videogames.json",

        source: "Video Game Sales — VGChartz",

        url: "https://www.kaggle.com/datasets/gregorut/videogamesales",

        files: ["vgsales.csv"],

        sourceDescription:
            "Dataset penjualan video game berdasarkan platform, genre, publisher, dan tahun rilis.",

        summary: {

            total_records: [
                "Total Records",
                "database",
                "Record dalam dataset",
                ""
            ],

            total_platforms: [
                "Gaming Platforms",
                "gamepad-2",
                "Platform permainan",
                ""
            ],

            total_genres: [
                "Game Genres",
                "layers",
                "Kategori permainan",
                ""
            ],

            total_sales: [
                "Global Sales",
                "chart-no-axes-combined",
                "Total penjualan tercatat",
                "jt unit"
            ]
        },

        notes: {

            bar:
                "Total penjualan global berdasarkan platform permainan.",

            line:
                "Penjualan dikelompokkan menurut tahun rilis game, bukan tahun transaksi.",

            pie:
                "Proporsi penjualan global berdasarkan genre permainan."
        }
    },


    movies: {

        label: "Movies",

        eyebrow: "02 / CINEMA OVERVIEW",

        title: "Beyond the silver screen.",

        description:
            "Menjelajahi industri perfilman melalui pendapatan, tahun rilis, dan distribusi genre film.",

        icon: "clapperboard",

        accent: "#A44747",
        darkAccent: "#D99085",

        soft: "#F2DEDA",
        darkSoft: "#4B3030",

        palette: [
            "#A44747",
            "#C97C72",
            "#D8A18D",
            "#E5B8A7",
            "#786B5D",
            "#B5A58C",
            "#8B6A65",
            "#D2C4AE",
            "#BCA5A0",
            "#6F7A69"
        ],

        file: "datasets/movies.json",

        source: "TMDB 5000 Movie Dataset",

        url: "https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata",

        files: ["tmdb_5000_movies.csv"],

        sourceDescription:
            "Dataset film yang memuat genre, tanggal rilis, pendapatan, dan anggaran produksi.",

        summary: {

            total_movies: [
                "Total Movies",
                "film",
                "Film dalam dataset",
                ""
            ],

            total_genres: [
                "Movie Genres",
                "layers",
                "Genre utama film",
                ""
            ],

            total_revenue: [
                "Total Revenue",
                "wallet",
                "Pendapatan tercatat",
                "jt USD"
            ]
        },

        notes: {

            bar:
                "Pendapatan dikelompokkan berdasarkan genre pertama. Revenue nol dikecualikan.",

            line:
                "Jumlah film dalam dataset berdasarkan tahun rilis.",

            pie:
                "Distribusi film berdasarkan genre pertama."
        }
    },


    spotify: {

        label: "Spotify",

        eyebrow: "03 / MUSIC OVERVIEW",

        title: "The rhythm of data.",

        description:
            "Memahami karakteristik musik Spotify melalui popularitas, genre, dan komposisi lagu.",

        icon: "music-2",

        accent: "#46765D",
        darkAccent: "#9DBD91",

        soft: "#DFE8D9",
        darkSoft: "#2F4738",

        palette: [
            "#46765D",
            "#A7BD99",
            "#86A88A",
            "#C3D3B5",
            "#D3B88C",
            "#A0A38A",
            "#617F70",
            "#C6C8A6",
            "#8B9A77",
            "#D8D9C4"
        ],

        file: "datasets/spotify.json",

        source: "Spotify Dataset 1921–2020",

        url: "https://www.kaggle.com/datasets/yamaerenay/spotify-dataset-19212020-600k-tracks",

        files: [
            "tracks.csv",
            "artists.csv"
        ],

        sourceDescription:
            "Dataset musik yang dikumpulkan melalui Spotify Web API, meliputi artis, genre, popularitas, dan karakteristik lagu.",

        summary: {

            total_tracks: [
                "Total Tracks",
                "music",
                "Lagu dalam dataset",
                ""
            ],

            total_artists: [
                "Total Artists",
                "users",
                "Artis dalam dataset",
                ""
            ],

            total_genres: [
                "Music Genres",
                "layers",
                "Genre teridentifikasi",
                ""
            ],

            average_popularity: [
                "Avg. Popularity",
                "activity",
                "Skor popularitas 0–100",
                ""
            ]
        },

        notes: {

            bar:
                "Genre diambil dari genre pertama artis pertama, dengan minimal 100 lagu per genre.",

            line:
                "Rata-rata popularitas lagu menurut tahun rilis, bukan riwayat popularitas tahunan.",

            pie:
                "Distribusi lagu berdasarkan atribut explicit pada dataset Spotify."
        }
    }
};


// ==========================================
// APPLICATION STATE
// ==========================================

let currentPage = "videogames";

let currentDataset = null;

let currentFilter = "all";

let chartInstances = [];

let requestVersion = 0;

let toastTimer;

const datasetCache = {};

const $ = selector =>
    document.querySelector(selector);

const $$ = selector =>
    document.querySelectorAll(selector);


// ==========================================
// HELPERS
// ==========================================

function refreshIcons() {

    if (window.lucide) {
        window.lucide.createIcons();
    }
}


function formatNumber(value) {

    if (value === null || value === undefined) {
        return "—";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return String(value);
    }

    return new Intl.NumberFormat("id-ID", {
        maximumFractionDigits: 2
    }).format(number);
}


function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,

        character => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"

        })[character]
    );
}


function getCSS(variable) {

    return getComputedStyle(
        document.documentElement
    ).getPropertyValue(variable).trim();
}


function hexToRGBA(hex, opacity) {

    const clean = hex.replace("#", "");

    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);

    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}


function showToast(message) {

    const toast = $("#toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 2800);
}


// ==========================================
// THEME
// ==========================================

function isDarkMode() {

    return document.documentElement.dataset.theme
        === "dark";
}


function applyDatasetTheme(config) {

    const root = document.documentElement;

    root.style.setProperty(
        "--accent",
        isDarkMode()
            ? config.darkAccent
            : config.accent
    );

    root.style.setProperty(
        "--accent-soft",
        isDarkMode()
            ? config.darkSoft
            : config.soft
    );
}


function initializeTheme() {

    let theme = "light";

    try {

        theme =
            localStorage.getItem("datavista-theme")
            || "light";

    } catch (error) {

        console.warn(error);
    }

    document.documentElement.dataset.theme =
        theme === "dark" ? "dark" : "light";

    updateThemeIcon();
}


function updateThemeIcon() {

    $("#themeToggle").innerHTML = `

        <i data-lucide="${
            isDarkMode() ? "sun" : "moon"
        }"></i>

    `;

    refreshIcons();
}


function toggleTheme() {

    const theme =
        isDarkMode() ? "light" : "dark";

    document.documentElement.dataset.theme = theme;

    try {

        localStorage.setItem(
            "datavista-theme",
            theme
        );

    } catch (error) {

        console.warn(error);
    }

    updateThemeIcon();

    const config =
        currentPage === "explorer"
            ? DATASETS[window.DataExplorer.activeDataset]
            : DATASETS[currentPage];

    applyDatasetTheme(
        config || DATASETS.videogames
    );

    if (currentDataset && DATASETS[currentPage]) {

        renderCharts(
            currentDataset,
            DATASETS[currentPage]
        );
    }
}


// ==========================================
// NAVIGATION
// ==========================================

function updateNavigation(page) {

    $$(".nav-item").forEach(button => {

        const active =
            button.dataset.page === page;

        button.classList.toggle("active", active);

        if (active) {

            button.setAttribute(
                "aria-current",
                "page"
            );

        } else {

            button.removeAttribute("aria-current");
        }
    });

    const labels = {

        videogames: "Video Games",
        movies: "Movies",
        spotify: "Spotify",
        explorer: "Data Explorer",
        sources: "Data Sources",
        about: "About Project"
    };

    document.title =
        `${labels[page]} — DataVista`;
}


function navigate(page) {

    const validPages = [

        "videogames",
        "movies",
        "spotify",
        "explorer",
        "sources",
        "about"
    ];

    if (!validPages.includes(page)) {

        page = "videogames";
    }

    if (
        currentPage === "explorer" &&
        page !== "explorer"
    ) {

        window.DataExplorer.leave();
    }

    currentPage = page;

    requestVersion++;

    destroyCharts();

    currentDataset = null;
    currentFilter = "all";

    updateNavigation(page);

    [
        "#dashboardPage",
        "#explorerPage",
        "#sourcesPage",
        "#aboutPage"
    ].forEach(selector => {

        $(selector).hidden = true;
    });

    $$(".filter-button").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.filter === "all"
        );
    });

    if (page === "explorer") {

        $("#explorerPage").hidden = false;

        window.DataExplorer.open();

    } else if (page === "sources") {

        $("#sourcesPage").hidden = false;

        applyDatasetTheme(DATASETS.videogames);

        renderSources();

    } else if (page === "about") {

        $("#aboutPage").hidden = false;

        applyDatasetTheme(DATASETS.videogames);

    } else {

        $("#dashboardPage").hidden = false;

        loadDataset(page);
    }

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

    refreshIcons();
}


function changePage(page) {

    if (location.hash === `#${page}`) {

        navigate(page);

    } else {

        location.hash = page;
    }
}


// ==========================================
// LOAD JSON DATASET
// ==========================================

async function loadDataset(page) {

    const config = DATASETS[page];

    const version = ++requestVersion;

    applyDatasetTheme(config);

    $("#pageEyebrow").textContent =
        config.eyebrow;

    $("#pageTitle").textContent =
        config.title;

    $("#pageDescription").textContent =
        config.description;

    $("#introDecoration").innerHTML = `

        <i data-lucide="${config.icon}"></i>

    `;

    $("#loadingState").hidden = false;
    $("#dashboardContent").hidden = true;
    $("#errorState").hidden = true;

    refreshIcons();

    try {

        if (!window.Chart) {

            throw new Error(
                "Chart.js gagal dimuat."
            );
        }

        let data = datasetCache[page];

        if (!data) {

            const response = await fetch(
                config.file,
                { cache: "no-cache" }
            );

            if (!response.ok) {

                throw new Error(
                    `File ${config.file} tidak ditemukan.`
                );
            }

            data = await response.json();

            validateDataset(data);

            datasetCache[page] = data;
        }

        if (version !== requestVersion) {
            return;
        }

        currentDataset = data;

        renderSummary(data, config);

        $("#loadingState").hidden = true;
        $("#dashboardContent").hidden = false;

        renderCharts(data, config);

        $("#sourceName").textContent =
            config.source;

        $("#sourceLink").href =
            config.url;

        refreshIcons();

    } catch (error) {

        if (version !== requestVersion) {
            return;
        }

        console.error(error);

        destroyCharts();

        currentDataset = null;

        $("#loadingState").hidden = true;
        $("#dashboardContent").hidden = true;
        $("#errorState").hidden = false;

        $("#errorMessage").textContent =

            error.message +

            " Pastikan preprocess.py sudah dijalankan dan website dibuka menggunakan Live Server.";

        refreshIcons();
    }
}


// ==========================================
// VALIDATE JSON
// ==========================================

function validateDataset(data) {

    if (
        !data ||
        !data.summary ||
        !Array.isArray(data.charts)
    ) {

        throw new Error(
            "Struktur JSON tidak sesuai."
        );
    }

    const requiredTypes = [
        "bar",
        "line",
        "pie"
    ];

    if (
        data.charts.length !== 3 ||
        !requiredTypes.every(type =>

            data.charts.some(chart =>
                chart.type === type
            )
        )
    ) {

        throw new Error(
            "Dataset harus memiliki Bar, Line, dan Pie Chart."
        );
    }

    data.charts.forEach(chart => {

        if (
            !Array.isArray(chart.labels) ||
            !Array.isArray(chart.values) ||
            chart.labels.length !== chart.values.length ||
            !chart.values.length ||
            !chart.values.every(Number.isFinite)
        ) {

            throw new Error(
                `Chart ${chart.title} tidak valid.`
            );
        }
    });
}


// ==========================================
// SUMMARY
// ==========================================

function renderSummary(data, config) {

    $("#summaryGrid").innerHTML =

        Object.entries(data.summary).map(

            ([key, value], index) => {

                const meta = config.summary[key] || [

                    key.replaceAll("_", " "),

                    "database",

                    "Dataset information",

                    ""
                ];

                return `

                    <article class="summary-card"
                             style="animation-delay:${index * 60}ms">

                        <div class="summary-top">

                            <span class="summary-label">
                                ${escapeHTML(meta[0])}
                            </span>

                            <div class="summary-icon">

                                <i data-lucide="${meta[1]}"></i>

                            </div>

                        </div>

                        <div class="summary-value">

                            ${escapeHTML(formatNumber(value))}

                            <span class="summary-unit">
                                ${escapeHTML(meta[3])}
                            </span>

                        </div>

                        <div class="summary-caption">
                            ${escapeHTML(meta[2])}
                        </div>

                    </article>
                `;
            }

        ).join("");

    refreshIcons();
}


// ==========================================
// CHART RENDERING
// ==========================================

function destroyCharts() {

    chartInstances.forEach(chart => {
        chart.destroy();
    });

    chartInstances = [];
}


function renderCharts(data, config) {

    destroyCharts();

    const charts = data.charts.filter(chart =>

        currentFilter === "all" ||

        chart.type === currentFilter
    );

    const icons = {

        bar: "chart-column",
        line: "chart-line",
        pie: "chart-pie"
    };

    $("#chartsGrid").innerHTML =

        charts.map((chart, index) => `

            <article class="chart-card ${
                currentFilter !== "all"
                    ? "full-width"
                    : ""
            }"

            data-type="${chart.type}">

                <div class="chart-header">

                    <div>

                        <div class="chart-category">

                            <i data-lucide="${icons[chart.type]}"></i>

                            ${chart.type} chart

                        </div>

                        <h4>
                            ${escapeHTML(chart.title)}
                        </h4>

                        <p class="chart-unit">
                            ${escapeHTML(chart.unit)}
                        </p>

                    </div>

                    <button class="icon-button download-chart"
                            data-index="${index}"
                            title="Download PNG"
                            aria-label="Download chart">

                        <i data-lucide="download"></i>

                    </button>

                </div>

                <div class="chart-container">

                    <canvas id="chart-${index}"
                            role="img"
                            aria-label="${escapeHTML(chart.title)}">

                    </canvas>

                </div>

                <div class="chart-footer">

                    <i data-lucide="info"></i>

                    <div>

                        ${escapeHTML(
                            chart.description ||
                            config.notes[chart.type] ||
                            ""
                        )}

                        <br>

                        Sumber:

                        <a href="${config.url}"
                           target="_blank"
                           rel="noopener noreferrer">

                            ${escapeHTML(config.source)}

                        </a>

                    </div>

                </div>

            </article>

        `).join("");

    charts.forEach((chart, index) => {

        const instance = new Chart(

            document.getElementById(
                `chart-${index}`
            ),

            createChartConfig(chart, config)
        );

        chartInstances.push(instance);
    });

    $$(".download-chart").forEach(button => {

        button.addEventListener("click", () => {

            const index = Number(
                button.dataset.index
            );

            downloadChart(
                index,
                charts[index]
            );
        });
    });

    refreshIcons();
}


// ==========================================
// CHART CONFIGURATION
// ==========================================

function createChartConfig(chart, config) {

    const accent = getCSS("--accent");
    const muted = getCSS("--muted");
    const surface = getCSS("--surface");
    const border = getCSS("--border");

    const isPie = chart.type === "pie";
    const isLine = chart.type === "line";

    const total = chart.values.reduce(

        (sum, value) => sum + value,

        0
    );

    const options = {

        responsive: true,

        maintainAspectRatio: false,

        animation: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches

            ? false

            : {
                duration: 750,
                easing: "easeOutQuart"
            },

        interaction: {

            mode: isPie ? "nearest" : "index",

            intersect: isPie
        },

        plugins: {

            legend: {

                display: isPie,

                position: "bottom",

                labels: {

                    color: muted,

                    usePointStyle: true,

                    padding: 15,

                    boxWidth: 10,

                    font: {
                        family: "DM Sans",
                        size: 11
                    }
                }
            },

            tooltip: {

                backgroundColor: "#202823",

                titleColor: "#ffffff",

                bodyColor: "#e4e8df",

                padding: 13,

                cornerRadius: 8,

                callbacks: {

                    label(context) {

                        const value =
                            Number(context.raw);

                        const formatted =
                            formatNumber(value);

                        const unit =
                            chart.unit || "";

                        if (isPie) {

                            const percent = total

                                ? (value / total * 100)
                                    .toFixed(1)

                                : "0";

                            return `${context.label}: ${formatted} ${unit} (${percent}%)`;
                        }

                        return `${formatted} ${unit}`;
                    }
                }
            }
        }
    };

    if (!isPie) {

        options.scales = {

            x: {

                grid: {
                    display: false
                },

                border: {
                    color: border
                },

                ticks: {

                    color: muted,

                    maxRotation: 45,

                    autoSkip: true,

                    maxTicksLimit: 12,

                    font: {
                        family: "DM Sans",
                        size: 11
                    }
                }
            },

            y: {

                beginAtZero: true,

                grid: {
                    color: border
                },

                border: {
                    display: false
                },

                ticks: {

                    color: muted,

                    maxTicksLimit: 6,

                    callback: value =>
                        formatNumber(value)
                },

                title: {

                    display: Boolean(chart.unit),

                    text: chart.unit || "",

                    color: muted
                }
            }
        };

        if (
            String(chart.unit)
                .toLowerCase()
                .includes("popularitas")
        ) {

            options.scales.y.max = 100;
        }
    }

    return {

        type: chart.type,

        data: {

            labels: chart.labels,

            datasets: [{

                label: chart.unit || chart.title,

                data: chart.values,

                backgroundColor: isPie

                    ? chart.values.map((_, index) =>

                        config.palette[
                            index % config.palette.length
                        ]
                    )

                    : isLine

                        ? hexToRGBA(accent, .12)

                        : chart.values.map((_, index) =>

                            index === 0

                                ? accent

                                : hexToRGBA(accent, .55)
                        ),

                borderColor: isPie
                    ? surface
                    : accent,

                borderWidth: isPie
                    ? 3
                    : isLine
                        ? 2.5
                        : 0,

                borderRadius:
                    chart.type === "bar" ? 5 : 0,

                maxBarThickness: 65,

                fill: isLine,

                tension: .3,

                pointRadius: isLine

                    ? chart.values.length > 35
                        ? 0
                        : 3

                    : 0,

                pointHoverRadius: 5,

                pointBackgroundColor: accent,

                hoverOffset: isPie ? 8 : 0
            }]
        },

        options
    };
}


// ==========================================
// DOWNLOAD CHART
// ==========================================

function downloadChart(index, chartData) {

    const chart = chartInstances[index];

    if (!chart) {
        return;
    }

    chart.stop();
    chart.update("none");

    const original = chart.canvas;

    const canvas = document.createElement("canvas");

    const padding = 40;

    canvas.width = Math.max(
        original.width + padding * 2,
        850
    );

    canvas.height = original.height + 190;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = getCSS("--surface");

    ctx.fillRect(
        0, 0,
        canvas.width,
        canvas.height
    );

    ctx.fillStyle = getCSS("--accent");
    ctx.font = "bold 26px sans-serif";

    ctx.fillText("DataVista", padding, 38);

    ctx.fillStyle = getCSS("--text");
    ctx.font = "bold 18px sans-serif";

    ctx.fillText(

        chartData.title,

        padding,

        75,

        canvas.width - padding * 2
    );

    ctx.drawImage(

        original,

        (canvas.width - original.width) / 2,

        110
    );

    ctx.fillStyle = getCSS("--muted");
    ctx.font = "14px sans-serif";

    ctx.fillText(

        `Source: ${DATASETS[currentPage].source}`,

        padding,

        canvas.height - 45,

        canvas.width - padding * 2
    );

    ctx.font = "12px sans-serif";

    ctx.fillText(

        DATASETS[currentPage].url,

        padding,

        canvas.height - 22,

        canvas.width - padding * 2
    );

    const link = document.createElement("a");

    link.download =
        `datavista-${currentPage}-${chartData.type}.png`;

    link.href = canvas.toDataURL("image/png");

    document.body.appendChild(link);

    link.click();

    link.remove();

    showToast("Chart disiapkan untuk diunduh.");
}


// ==========================================
// DATA SOURCES
// ==========================================

function renderSources() {

    $("#sourcesGrid").innerHTML =

        Object.values(DATASETS).map(config => `

            <article class="dataset-card">

                <div class="dataset-card-icon"
                     style="
                        background:${config.soft};
                        color:${config.accent};
                     ">

                    <i data-lucide="${config.icon}"></i>

                </div>

                <h3>${escapeHTML(config.label)}</h3>

                <p>
                    ${escapeHTML(config.sourceDescription)}
                </p>

                <div class="dataset-files">

                    <strong>Dataset Files</strong>

                    ${config.files.map(file => `

                        <div>${escapeHTML(file)}</div>

                    `).join("")}

                </div>

                <a class="outline-button"
                   href="${config.url}"
                   target="_blank"
                   rel="noopener noreferrer">

                    View Original Dataset

                    <i data-lucide="arrow-up-right"></i>

                </a>

            </article>

        `).join("");

    refreshIcons();
}


// ==========================================
// INITIALIZATION
// ==========================================

function initializeApp() {

    initializeTheme();

    window.DataExplorer.init();

    $$(".nav-item").forEach(button => {

        button.addEventListener("click", () => {

            changePage(button.dataset.page);
        });
    });

    $$(".filter-button").forEach(button => {

        button.addEventListener("click", () => {

            currentFilter =
                button.dataset.filter;

            $$(".filter-button").forEach(item => {

                item.classList.toggle(
                    "active",
                    item === button
                );
            });

            if (currentDataset) {

                renderCharts(
                    currentDataset,
                    DATASETS[currentPage]
                );
            }
        });
    });

    $("#themeToggle").addEventListener(
        "click",
        toggleTheme
    );

    $("#retryButton").addEventListener(
        "click",

        () => {

            if (DATASETS[currentPage]) {

                delete datasetCache[currentPage];

                loadDataset(currentPage);
            }
        }
    );

    $("#openExplorer").addEventListener(
        "click",

        () => {

            window.DataExplorer.selectDataset(
                currentPage
            );

            changePage("explorer");
        }
    );

    window.addEventListener(
        "hashchange",

        () => {

            navigate(
                location.hash.slice(1)
                || "videogames"
            );
        }
    );

    navigate(
        location.hash.slice(1)
        || "videogames"
    );

    refreshIcons();
}


document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);
