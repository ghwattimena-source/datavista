
// ==========================================
// DATAVISTA - OPTIMIZED DATA EXPLORER
// JSON PREVIEW + LAZY LOADING + CACHE
// ==========================================

window.DataExplorer = (() => {

    // ======================================
    // CONFIGURATION
    // ======================================

    const EXPLORER_PATH = "datasets/explorer/";

    const JSON_FILES = {
        "vgsales.csv": "videogames.json",
        "tmdb_5000_movies.csv": "movies.json",
        "tracks.csv": "spotify_tracks.json",
        "artists.csv": "spotify_artists.json"
    };

    const cache = new Map();

    const numberFormat = new Intl.NumberFormat("en-US");

    const collator = new Intl.Collator("en", {
        numeric: true,
        sensitivity: "base"
    });


    // ======================================
    // APPLICATION STATE
    // ======================================

    let activeDataset = "videogames";
    let activeFile = "vgsales.csv";
    let loadedFile = null;

    let headers = [];
    let allRows = [];
    let filteredRows = [];

    let visibleColumns = new Set();

    let currentPageNumber = 1;
    let pageSize = 25;

    let sortColumn = null;
    let sortDirection = "asc";

    let searchTimer = null;
    let controller = null;

    let loadVersion = 0;
    let isLoading = false;
    let initialized = false;

    let datasetInfo = null;


    // ======================================
    // HELPERS
    // ======================================

    function el(selector) {
        return document.querySelector(selector);
    }

    function els(selector) {
        return document.querySelectorAll(selector);
    }

    function number(value) {
        return numberFormat.format(value);
    }

    function escape(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function icons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function notify(message) {

        if (typeof showToast === "function") {
            showToast(message);
        } else {
            console.info(message);
        }
    }

    function formatBytes(bytes) {

        if (!Number.isFinite(bytes)) {
            return "—";
        }

        if (bytes < 1024) {
            return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function totalPages() {

        return Math.max(
            1,
            Math.ceil(filteredRows.length / pageSize)
        );
    }


    // ======================================
    // CANCEL PREVIOUS REQUEST
    // ======================================

    function cancelLoad() {

        loadVersion++;

        clearTimeout(searchTimer);

        if (controller) {
            controller.abort();
        }

        controller = null;
        isLoading = false;
    }


    // ======================================
    // DATASET TABS
    // ======================================

    function updateTabs() {

        els(".dataset-tab").forEach(button => {

            const active =
                button.dataset.dataset === activeDataset;

            button.classList.toggle("active", active);

            button.setAttribute(
                "aria-pressed",
                String(active)
            );
        });

        if (typeof applyDatasetTheme === "function") {

            applyDatasetTheme(
                DATASETS[activeDataset]
            );
        }
    }


    // ======================================
    // DATASET SELECTION
    // ======================================

    function selectDataset(dataset) {

        if (!DATASETS[dataset]) {
            return;
        }

        if (dataset !== activeDataset) {

            cancelLoad();

            activeDataset = dataset;
            activeFile = DATASETS[dataset].files[0];

            loadedFile = null;
            datasetInfo = null;

            headers = [];
            allRows = [];
            filteredRows = [];

            visibleColumns = new Set();

            currentPageNumber = 1;
            sortColumn = null;
            sortDirection = "asc";
        }

        updateTabs();
    }


    // ======================================
    // OPEN EXPLORER
    // ======================================

    function open() {

        updateTabs();

        if (isLoading) {
            return;
        }

        if (
            loadedFile === activeFile &&
            datasetInfo
        ) {

            el("#explorerLoading").hidden = true;
            el("#explorerError").hidden = true;
            el("#explorerContent").hidden = false;

            renderInformation();
            renderColumnOptions();
            applySearch(false);

        } else {

            loadDataset(activeFile);
        }
    }


    // ======================================
    // LEAVE EXPLORER
    // ======================================

    function leave() {

        clearTimeout(searchTimer);

        if (isLoading) {
            cancelLoad();
        }

        el("#columnMenu").hidden = true;

        exitFullscreen();
    }


    // ======================================
    // LOAD OPTIMIZED JSON
    // ======================================

    async function loadDataset(filename) {

        const config = DATASETS[activeDataset];

        if (
            !config.files.includes(filename) ||
            !JSON_FILES[filename]
        ) {
            return;
        }

        cancelLoad();

        const version = loadVersion;

        activeFile = filename;
        loadedFile = null;
        datasetInfo = null;

        headers = [];
        allRows = [];
        filteredRows = [];

        visibleColumns = new Set();

        currentPageNumber = 1;
        sortColumn = null;
        sortDirection = "asc";

        isLoading = true;

        el("#datasetSearch").value = "";
        el("#columnMenu").hidden = true;

        el("#explorerLoading").hidden = false;
        el("#explorerError").hidden = true;
        el("#explorerContent").hidden = true;

        el("#explorerProgress").textContent =
            `Loading preview: ${filename}...`;

        updateTabs();

        let timeoutId = null;

        try {

            let data;

            // ==================================
            // USE MEMORY CACHE
            // ==================================

            if (cache.has(filename)) {

                data = cache.get(filename);

            } else {

                // ==============================
                // FETCH ONLY SELECTED DATASET
                // ==============================

                controller = new AbortController();

                const requestController = controller;

                timeoutId = setTimeout(() => {

                    requestController.abort();

                }, 15000);

                const response = await fetch(

                    EXPLORER_PATH + JSON_FILES[filename],

                    {
                        signal: requestController.signal,
                        cache: "default"
                    }
                );

                if (!response.ok) {

                    throw new Error(
                        `JSON tidak ditemukan (HTTP ${response.status}).`
                    );
                }

                data = await response.json();

                if (version !== loadVersion) {
                    return;
                }

                validateDataset(data);

                cache.set(filename, data);
            }

            if (version !== loadVersion) {
                return;
            }

            validateDataset(data);

            // ==================================
            // PREPARE TABLE DATA
            // ==================================

            datasetInfo = data;

            headers = data.headers;

            allRows = data.rows;

            filteredRows = [...allRows];

            visibleColumns = new Set(
                headers.map((_, index) => index)
            );

            loadedFile = filename;

            currentPageNumber = 1;

            isLoading = false;

            renderInformation();
            renderColumnOptions();
            renderTable();

            el("#explorerLoading").hidden = true;
            el("#explorerError").hidden = true;
            el("#explorerContent").hidden = false;

            icons();

        } catch (error) {

            if (version !== loadVersion) {
                return;
            }

            if (error.name === "AbortError") {

                showError(
                    "Waktu pemuatan dataset melebihi batas 15 detik."
                );

            } else {

                showError(error.message);
            }

        } finally {

            clearTimeout(timeoutId);

            if (version === loadVersion) {

                controller = null;
                isLoading = false;
            }
        }
    }


    // ======================================
    // VALIDATE JSON STRUCTURE
    // ======================================

    function validateDataset(data) {

        if (
            !data ||
            !Array.isArray(data.headers) ||
            !Array.isArray(data.rows) ||
            data.headers.length === 0 ||
            !Number.isInteger(data.totalRows) ||
            data.totalRows < data.rows.length ||
            !data.rows.every(row =>
                Array.isArray(row) &&
                row.length === data.headers.length
            )
        ) {

            throw new Error(
                "Format JSON tidak valid. Jalankan ulang prepare_explorer.py."
            );
        }
    }


    // ======================================
    // ERROR HANDLING
    // ======================================

    function showError(message) {

        isLoading = false;

        loadedFile = null;
        datasetInfo = null;

        el("#explorerLoading").hidden = true;
        el("#explorerContent").hidden = true;
        el("#explorerError").hidden = false;

        el("#explorerErrorMessage").textContent =

            message +

            " Pastikan file JSON tersedia di datasets/explorer dan jalankan website melalui Live Server.";

        icons();
    }


    // ======================================
    // DATASET INFORMATION
    // ======================================

    function renderInformation() {

        if (!datasetInfo) {
            return;
        }

        const config = DATASETS[activeDataset];

        el("#explorerDatasetName").textContent =
            config.source;

        el("#explorerFilename").textContent =
            activeFile;

        el("#totalRows").textContent =
            number(datasetInfo.totalRows);

        el("#totalColumns").textContent =
            number(headers.length);

        el("#fileSize").textContent =
            formatBytes(datasetInfo.fileBytes);

        el("#fileSize").title =
            "Ukuran file CSV asli";

        el("#explorerSourceName").textContent =
            config.source;

        el("#explorerSourceLink").href =
            config.url;

        el("#csvFileSelect").innerHTML =

            config.files.map(file => `

                <option
                    value="${escape(file)}"
                    ${file === activeFile ? "selected" : ""}
                >
                    ${escape(file)}
                </option>

            `).join("");

        renderPreviewNotice();

        const downloadButton = el("#downloadCSV");

        downloadButton.innerHTML = `
            <i data-lucide="download"></i>
            <span>Download Preview</span>
        `;

        downloadButton.title =
            "Download data preview dalam format CSV";

        el("#datasetSearch").placeholder =
            "Search preview records...";

        icons();
    }


    // ======================================
    // PREVIEW INFORMATION
    // ======================================

    function renderPreviewNotice() {

        let notice = el("#datasetPreviewNotice");

        if (!notice) {

            notice = document.createElement("div");

            notice.id = "datasetPreviewNotice";
            notice.className = "dataset-preview-notice";

            el("#explorerTableCard").before(notice);
        }

        notice.innerHTML = `

            <div class="preview-notice-icon">

                <i data-lucide="zap"></i>

            </div>

            <div class="preview-notice-content">

                <strong>
                    Optimized Dataset Preview
                </strong>

                <p>

                    Showing ${number(allRows.length)}
                    of ${number(datasetInfo.totalRows)}
                    original records.

                    Search and sorting apply to this preview.
                    Charts use the complete processed dataset.

                </p>

            </div>

            <a
                href="${escape(DATASETS[activeDataset].url)}"
                target="_blank"
                rel="noopener noreferrer"
                class="preview-source-link"
            >

                Full Dataset

                <i data-lucide="arrow-up-right"></i>

            </a>

        `;

        icons();
    }


    // ======================================
    // SEARCH
    // ======================================

    function applySearch(resetPage = true) {

        if (!datasetInfo) {
            return;
        }

        const query = el("#datasetSearch")
            .value
            .trim()
            .toLowerCase();

        filteredRows = query

            ? allRows.filter(row =>

                row.some(value =>

                    String(value ?? "")
                        .toLowerCase()
                        .includes(query)
                )
            )

            : [...allRows];

        if (sortColumn !== null) {

            sortRows();
        }

        if (resetPage) {

            currentPageNumber = 1;
        }

        renderTable();
    }


    // ======================================
    // SORTING
    // ======================================

    function sortRows() {

        if (sortColumn === null) {
            return;
        }

        const direction =
            sortDirection === "asc" ? 1 : -1;

        filteredRows.sort((a, b) => {

            const first =
                String(a[sortColumn] ?? "").trim();

            const second =
                String(b[sortColumn] ?? "").trim();

            if (!first && !second) {
                return 0;
            }

            if (!first) {
                return 1;
            }

            if (!second) {
                return -1;
            }

            const numericPattern =
                /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

            const numericA =
                numericPattern.test(first);

            const numericB =
                numericPattern.test(second);

            if (numericA && numericB) {

                return (
                    Number(first) - Number(second)
                ) * direction;
            }

            if (numericA !== numericB) {

                return (
                    numericA ? -1 : 1
                ) * direction;
            }

            return collator.compare(
                first,
                second
            ) * direction;
        });
    }

    function changeSort(index) {

        if (index < 0 || index >= headers.length) {
            return;
        }

        if (sortColumn === index) {

            sortDirection =
                sortDirection === "asc"
                    ? "desc"
                    : "asc";

        } else {

            sortColumn = index;
            sortDirection = "asc";
        }

        sortRows();

        currentPageNumber = 1;

        renderTable();
    }


    // ======================================
    // COLUMN SELECTOR
    // ======================================

    function renderColumnOptions() {

        el("#columnOptions").innerHTML =

            headers.map((column, index) => `

                <label class="column-option">

                    <input
                        type="checkbox"
                        data-column-index="${index}"
                        ${visibleColumns.has(index)
                            ? "checked"
                            : ""}
                    >

                    <span>
                        ${escape(column)}
                    </span>

                </label>

            `).join("");

        els("#columnOptions input").forEach(input => {

            input.addEventListener("change", () => {

                const index =
                    Number(input.dataset.columnIndex);

                if (input.checked) {

                    visibleColumns.add(index);

                } else {

                    if (visibleColumns.size <= 1) {

                        input.checked = true;

                        notify(
                            "Minimal satu kolom harus ditampilkan."
                        );

                        return;
                    }

                    visibleColumns.delete(index);
                }

                renderTable();
            });
        });
    }


    // ======================================
    // RENDER TABLE
    // ======================================

    function renderTable() {

        if (!datasetInfo) {
            return;
        }

        const columns = headers

            .map((name, index) => ({
                name,
                index
            }))

            .filter(column =>
                visibleColumns.has(column.index)
            );

        currentPageNumber = Math.min(

            Math.max(currentPageNumber, 1),

            totalPages()
        );

        const start =
            (currentPageNumber - 1) * pageSize;

        const end = Math.min(
            start + pageSize,
            filteredRows.length
        );

        const rows =
            filteredRows.slice(start, end);


        // ==================================
        // TABLE HEADER
        // ==================================

        el("#datasetTableHead").innerHTML = `

            <tr>

                <th scope="col">#</th>

                ${columns.map(column => {

                    const active =
                        sortColumn === column.index;

                    const icon = active

                        ? sortDirection === "asc"

                            ? "arrow-up"

                            : "arrow-down"

                        : "arrow-up-down";

                    const ariaSort = active

                        ? sortDirection === "asc"

                            ? "ascending"

                            : "descending"

                        : "none";

                    return `

                        <th
                            scope="col"
                            aria-sort="${ariaSort}"
                        >

                            <button
                                class="sort-column ${active
                                    ? "active"
                                    : ""}"
                                data-column-index="${column.index}"
                            >

                                ${escape(column.name)}

                                <i data-lucide="${icon}"></i>

                            </button>

                        </th>

                    `;

                }).join("")}

            </tr>

        `;


        // ==================================
        // TABLE BODY
        // ==================================

        if (!rows.length) {

            el("#datasetTableBody").innerHTML = `

                <tr>

                    <td
                        colspan="${columns.length + 1}"
                        class="no-results"
                    >

                        No matching preview records.

                    </td>

                </tr>

            `;

        } else {

            el("#datasetTableBody").innerHTML =

                rows.map((row, index) => `

                    <tr>

                        <td class="row-number">

                            ${number(start + index + 1)}

                        </td>

                        ${columns.map(column => {

                            const value =
                                row[column.index];

                            const empty =
                                value === null ||
                                value === undefined ||
                                value === "";

                            const text =
                                empty ? "—" : String(value);

                            return `

                                <td
                                    class="${empty
                                        ? "empty-cell"
                                        : ""}"
                                    title="${escape(text)}"
                                >

                                    ${escape(text)}

                                </td>

                            `;

                        }).join("")}

                    </tr>

                `).join("");
        }


        // ==================================
        // SORT EVENTS
        // ==================================

        els("#datasetTableHead .sort-column")

            .forEach(button => {

                button.addEventListener("click", () => {

                    changeSort(
                        Number(button.dataset.columnIndex)
                    );
                });
            });


        // ==================================
        // PAGINATION
        // ==================================

        el("#paginationInfo").textContent =

            `Showing ${
                filteredRows.length
                    ? number(start + 1)
                    : 0
            }–${number(end)} of ${
                number(filteredRows.length)
            } preview records`;

        el("#pageIndicator").textContent =

            `${number(currentPageNumber)} / ${
                number(totalPages())
            }`;

        el("#firstPage").disabled =
            currentPageNumber <= 1;

        el("#prevPage").disabled =
            currentPageNumber <= 1;

        el("#nextPage").disabled =
            currentPageNumber >= totalPages();

        el("#lastPage").disabled =
            currentPageNumber >= totalPages();

        icons();
    }


    // ======================================
    // CHANGE PAGE
    // ======================================

    function goToPage(page) {

        currentPageNumber = Math.max(

            1,

            Math.min(page, totalPages())
        );

        renderTable();

        const scrollArea = el(".table-scroll");

        if (scrollArea) {
            scrollArea.scrollTop = 0;
        }
    }


    // ======================================
    // DOWNLOAD CSV PREVIEW
    // ======================================

    function downloadCSV() {

        if (!loadedFile || !datasetInfo) {

            notify("Dataset belum dimuat.");

            return;
        }

        const columns = headers

            .map((_, index) => index)

            .filter(index =>
                visibleColumns.has(index)
            );

        function csvValue(value) {

            let text = String(value ?? "");

            // Protect spreadsheet applications
            // against formula injection.

            if (
                /^[\t\r\n]/.test(text) ||
                /^\s*[=+@-]/.test(text)
            ) {

                if (
                    !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
                        .test(text)
                ) {

                    text = "'" + text;
                }
            }

            return `"${text.replace(/"/g, '""')}"`;
        }

        const csvLines = [

            columns.map(index =>
                csvValue(headers[index])
            ).join(","),

            ...filteredRows.map(row =>

                columns.map(index =>
                    csvValue(row[index])
                ).join(",")
            )
        ];

        const blob = new Blob(

            ["\uFEFF" + csvLines.join("\r\n")],

            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = loadedFile.replace(
            /\.csv$/i,
            "_preview.csv"
        );

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

        notify("CSV preview disiapkan untuk diunduh.");
    }


    // ======================================
    // FULLSCREEN
    // ======================================

    async function toggleFullscreen() {

        const card = el("#explorerTableCard");

        if (

            document.fullscreenElement === card ||

            card.classList.contains(
                "fullscreen-fallback"
            )

        ) {

            exitFullscreen();

            return;
        }

        if (card.requestFullscreen) {

            try {

                await card.requestFullscreen();

            } catch {

                enableFullscreenFallback();
            }

        } else {

            enableFullscreenFallback();
        }

        updateFullscreenIcon();
    }

    function enableFullscreenFallback() {

        el("#explorerTableCard").classList.add(
            "fullscreen-fallback"
        );

        document.body.classList.add(
            "table-fullscreen"
        );
    }

    function exitFullscreen() {

        const card = el("#explorerTableCard");

        if (!card) {
            return;
        }

        if (

            document.fullscreenElement === card &&

            document.exitFullscreen

        ) {

            document.exitFullscreen()
                .catch(console.warn);
        }

        card.classList.remove(
            "fullscreen-fallback"
        );

        document.body.classList.remove(
            "table-fullscreen"
        );

        updateFullscreenIcon();
    }

    function updateFullscreenIcon() {

        const card = el("#explorerTableCard");

        const button = el("#fullscreenTable");

        if (!card || !button) {
            return;
        }

        const fullscreen =

            document.fullscreenElement === card ||

            card.classList.contains(
                "fullscreen-fallback"
            );

        button.innerHTML = `

            <i data-lucide="${fullscreen
                ? "minimize"
                : "maximize"}"></i>

        `;

        button.title = fullscreen

            ? "Exit Fullscreen"

            : "Fullscreen";

        icons();
    }


    // ======================================
    // INITIALIZATION
    // ======================================

    function init() {

        if (initialized) {
            return;
        }

        initialized = true;


        // Dataset tabs

        els(".dataset-tab").forEach(button => {

            button.addEventListener("click", () => {

                selectDataset(
                    button.dataset.dataset
                );

                open();
            });
        });


        // CSV file selection

        el("#csvFileSelect").addEventListener(

            "change",

            event => loadDataset(event.target.value)
        );


        // Search

        el("#datasetSearch").addEventListener(

            "input",

            () => {

                clearTimeout(searchTimer);

                searchTimer = setTimeout(

                    () => applySearch(),

                    150
                );
            }
        );


        // Rows per page

        const rowsSelect = el("#rowsPerPage");

        pageSize = Math.max(
            1,
            Number(rowsSelect.value) || 25
        );

        rowsSelect.addEventListener(

            "change",

            event => {

                pageSize = Math.max(
                    1,
                    Number(event.target.value) || 25
                );

                goToPage(1);
            }
        );


        // Pagination

        el("#firstPage").addEventListener(

            "click",

            () => goToPage(1)
        );

        el("#prevPage").addEventListener(

            "click",

            () => goToPage(currentPageNumber - 1)
        );

        el("#nextPage").addEventListener(

            "click",

            () => goToPage(currentPageNumber + 1)
        );

        el("#lastPage").addEventListener(

            "click",

            () => goToPage(totalPages())
        );


        // Column selector

        el("#columnToggle").addEventListener(

            "click",

            () => {

                el("#columnMenu").hidden =
                    !el("#columnMenu").hidden;
            }
        );

        el("#selectAllColumns").addEventListener(

            "click",

            () => {

                visibleColumns = new Set(

                    headers.map((_, index) => index)
                );

                renderColumnOptions();

                renderTable();
            }
        );

        document.addEventListener(

            "click",

            event => {

                if (

                    !event.target.closest(
                        ".column-dropdown"
                    )

                ) {

                    el("#columnMenu").hidden = true;
                }
            }
        );


        // Download

        el("#downloadCSV").addEventListener(

            "click",

            downloadCSV
        );


        // Fullscreen

        el("#fullscreenTable").addEventListener(

            "click",

            toggleFullscreen
        );

        document.addEventListener(

            "fullscreenchange",

            updateFullscreenIcon
        );


        // Escape key

        document.addEventListener(

            "keydown",

            event => {

                if (event.key === "Escape") {

                    el("#columnMenu").hidden = true;

                    if (

                        el("#explorerTableCard")

                            .classList.contains(
                                "fullscreen-fallback"
                            )

                    ) {

                        exitFullscreen();
                    }
                }
            }
        );


        // Retry loading

        el("#explorerRetry").addEventListener(

            "click",

            () => {

                cache.delete(activeFile);

                loadDataset(activeFile);
            }
        );
    }


    // ======================================
    // PUBLIC API
    // ======================================

    return {

        init,

        open,

        leave,

        selectDataset,

        get activeDataset() {

            return activeDataset;
        }
    };

})();
