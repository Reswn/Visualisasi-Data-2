// =============== DASHBOARD HOAKS KOMDIGI ===============

function pickHeader(headers, candidates) {
    const map = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
    for (const cand of candidates) {
      const key = cand.toLowerCase().trim();
      if (map.has(key)) return map.get(key);
    }
    return null;
  }
  
  function cleanText(s) {
    return String(s || "").replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
  }
  
  function parseCSVWithPapa(path) {
    return new Promise((resolve, reject) => {
      Papa.parse(path, {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: (res) => resolve(res.data),
        error: (err) => reject(err),
      });
    });
  }
  
  let rawRows = [];
  let charts = {};
  
  async function loadData() {
    rawRows = await parseCSVWithPapa("komdigi_hoaks.csv");
    console.log("Data dimuat:", rawRows.length, "entri");
  }
  
  function getYearOptions() {
    const headers = Object.keys(rawRows[0]);
    const tglH = pickHeader(headers, ["published_at", "tanggal"]);
    const years = new Set();
    rawRows.forEach((r) => {
      const t = new Date(r[tglH]);
      if (!isNaN(t)) years.add(t.getFullYear());
    });
    return [...years].sort((a, b) => b - a);
  }
  
  function filterByYear(year) {
    const headers = Object.keys(rawRows[0]);
    const tglH = pickHeader(headers, ["published_at", "tanggal"]);
    if (!tglH) return rawRows;
    return rawRows.filter((r) => {
      const t = new Date(r[tglH]);
      return !isNaN(t) && t.getFullYear() === year;
    });
  }
  
  function renderBarChart(data, elementId, label, titleText) {
    const ctx = document.getElementById(elementId).getContext("2d");
    if (charts[elementId]) charts[elementId].destroy();
    charts[elementId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: data.map(([k]) => k),
        datasets: [
          {
            label,
            data: data.map(([, v]) => v),
            backgroundColor: "#a855f7",
            borderWidth: 1.5,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: titleText, color: "#a855f7" },
          legend: { display: false },
        },
        scales: {
          x: { ticks: { color: "#e2e8f0" }, beginAtZero: true },
          y: { ticks: { color: "#e2e8f0" } },
        },
      },
    });
  }
  
  function renderPieChart(data, elementId, titleText) {
    const ctx = document.getElementById(elementId).getContext("2d");
    if (charts[elementId]) charts[elementId].destroy();
    charts[elementId] = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: data.map(([k]) => k),
        datasets: [
          {
            data: data.map(([, v]) => v),
            backgroundColor: [
              "#3b82f6",
              "#06b6d4",
              "#f59e0b",
              "#ef4444",
              "#8b5cf6",
              "#22c55e",
            ],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: titleText, color: "#a855f7" },
          legend: { position: "bottom", labels: { color: "#e2e8f0" } },
        },
      },
    });
  }
  
  function renderLineChart(data, elementId, titleText) {
    const ctx = document.getElementById(elementId).getContext("2d");
    if (charts[elementId]) charts[elementId].destroy();
    charts[elementId] = new Chart(ctx, {
      type: "line",
      data: {
        labels: data.map(([k]) => k),
        datasets: [
          {
            label: "Jumlah Hoaks",
            data: data.map(([, v]) => v),
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59,130,246,0.2)",
            fill: true,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: titleText, color: "#a855f7" },
        },
        scales: {
          x: { ticks: { color: "#94a3b8" } },
          y: { beginAtZero: true, ticks: { color: "#e2e8f0" } },
        },
      },
    });
  }
  
  function buildVisuals(selectedYear, topN) {
    const data = selectedYear ? filterByYear(selectedYear) : rawRows;
    const headers = Object.keys(rawRows[0]);
    const kategoriH = pickHeader(headers, ["category", "kategori"]);
    const topicH = pickHeader(headers, ["topics", "tag", "tags"]);
    const tglH = pickHeader(headers, ["published_at", "tanggal"]);
  
    // Top kategori
    const catCount = {};
    data.forEach((r) => {
      const c = cleanText(r[kategoriH] || "Tidak Diketahui");
      catCount[c] = (catCount[c] || 0) + 1;
    });
    const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1]).slice(0, topN);
    renderBarChart(topCat, "chartKategori", "Jumlah Hoaks", "Top Kategori Hoaks");
  
    // Top topik
    const topicCount = {};
    data.forEach((r) => {
      const t = cleanText(r[topicH] || "Tidak Diketahui");
      topicCount[t] = (topicCount[t] || 0) + 1;
    });
    const topTopic = Object.entries(topicCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
    renderPieChart(topTopic, "chartTopik", "Topik Hoaks Paling Umum");
  
    // Tren waktu
    const perBulan = {};
    data.forEach((r) => {
      const t = new Date(r[tglH]);
      if (isNaN(t)) return;
      const key = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
      perBulan[key] = (perBulan[key] || 0) + 1;
    });
    const trend = Object.entries(perBulan).sort((a, b) => a[0].localeCompare(b[0]));
    renderLineChart(trend, "chartTrend", "Tren Hoaks per Bulan");
  }
  
  async function init() {
    await loadData();
    const years = getYearOptions();
    const yearSelect = document.getElementById("yearSelect");
    years.forEach((y) => {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    });
    const latestYear = years[0] || new Date().getFullYear();
    yearSelect.value = latestYear;
  
    buildVisuals(latestYear, 10);
  
    document.getElementById("applyBtn").addEventListener("click", () => {
      const y = parseInt(yearSelect.value, 10);
      const topN = parseInt(document.getElementById("topSelect").value, 10);
      buildVisuals(y, topN);
    });
  }
  
  init();
  