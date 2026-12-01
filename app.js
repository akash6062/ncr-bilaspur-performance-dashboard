{\rtf1\ansi\ansicpg1252\cocoartf2908
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\paperw11900\paperh16840\margl1440\margr1440\vieww29200\viewh18460\viewkind0
\pard\tx720\tx1440\tx2160\tx2880\tx3600\tx4320\tx5040\tx5760\tx6480\tx7200\tx7920\tx8640\pardirnatural\partightenfactor0

\f0\fs24 \cf0 \
// ==========================================\
// NCR BILASPUR DC - PERFORMANCE DASHBOARD\
// ==========================================\
\
// STEP 1: Paste your Google Apps Script URL here.\
\
const API_URL = "AKfycbyqjUpGoYRlnZZ5xC7ia4wjbOJTLc7kfRL2w-nSKN5o36TvwSYUmvfbc9l2ABoLpZrFNA";\
\
// Automatic refresh interval: 60 seconds\
const REFRESH_INTERVAL = 60000;\
\
let records = [];\
let scoreChart = null;\
let operationalChart = null;\
\
let selectedMetrics = new Set([\
  "lpt",\
  "received",\
  "productivity",\
  "misr",\
  "floor",\
  "prime"\
]);\
\
let isLoading = false;\
\
\
// ==========================================\
// KPI CONFIGURATION\
// ==========================================\
\
const metricConfig = \{\
  lpt: \{\
    label: "LPT U/S",\
    field: "lpt",\
    color: "#ff6b78"\
  \},\
\
  received: \{\
    label: "Received to In-Transit",\
    field: "received",\
    color: "#f4ae65"\
  \},\
\
  productivity: \{\
    label: "Productivity",\
    field: "productivity",\
    color: "#43d6a0"\
  \},\
\
  misr: \{\
    label: "MISR",\
    field: "misr",\
    color: "#a78bfa"\
  \},\
\
  floor: \{\
    label: "Floor Miss",\
    field: "floor",\
    color: "#65aaff"\
  \},\
\
  prime: \{\
    label: "Prime Misses",\
    field: "prime",\
    color: "#e6d16d"\
  \}\
\};\
\
\
// ==========================================\
// HELPERS\
// ==========================================\
\
const $ = id => document.getElementById(id);\
\
function numberValue(value) \{\
\
  if (\
    value === null ||\
    value === undefined ||\
    String(value).trim() === "" ||\
    String(value).toUpperCase() === "N/A" ||\
    String(value).trim() === "-"\
  ) \{\
    return null;\
  \}\
\
  const n = Number(value);\
\
  return Number.isFinite(n) ? n : null;\
\}\
\
function formatNumber(value, decimals = 0) \{\
\
  if (value === null || value === undefined) \{\
    return "--";\
  \}\
\
  return Number(value).toFixed(decimals);\
\}\
\
function escapeHTML(value) \{\
\
  return String(value ?? "").replace(\
    /[&<>"']/g,\
    char => (\{\
      "&": "&amp;",\
      "<": "&lt;",\
      ">": "&gt;",\
      '"': "&quot;",\
      "'": "&#39;"\
    \})[char]\
  );\
\}\
\
\
// ==========================================\
// GOOGLE SHEETS CONNECTION\
// JSONP avoids browser CORS restrictions.\
// ==========================================\
\
function fetchSheetData() \{\
\
  return new Promise((resolve, reject) => \{\
\
    const callbackName =\
      "sheetCallback_" + Date.now() + "_" +\
      Math.floor(Math.random() * 10000);\
\
    const script = document.createElement("script");\
\
    const timeout = setTimeout(() => \{\
\
      cleanup();\
\
      reject(new Error("Google Sheets connection timed out."));\
\
    \}, 20000);\
\
\
    function cleanup() \{\
\
      clearTimeout(timeout);\
\
      delete window[callbackName];\
\
      script.remove();\
\
    \}\
\
\
    window[callbackName] = response => \{\
\
      cleanup();\
\
      resolve(response);\
\
    \};\
\
\
    script.onerror = () => \{\
\
      cleanup();\
\
      reject(new Error(\
        "Unable to connect to Google Sheets. Check your Apps Script URL and deployment permissions."\
      ));\
\
    \};\
\
\
    script.src =\
      API_URL +\
      (API_URL.includes("?") ? "&" : "?") +\
      "callback=" + callbackName +\
      "&_=" + Date.now();\
\
    document.body.appendChild(script);\
\
  \});\
\
\}\
\
\
// ==========================================\
// LOAD DATA\
// ==========================================\
\
async function loadDashboardData() \{\
\
  if (isLoading) return;\
\
  isLoading = true;\
\
  $("refreshBtn").textContent = "\'85";\
\
  try \{\
\
    if (!API_URL.startsWith("https://script.google.com/")) \{\
\
      throw new Error(\
        "Please add your Google Apps Script Web App URL in app.js."\
      );\
\
    \}\
\
    const response = await fetchSheetData();\
\
    if (!response.ok) \{\
\
      throw new Error(response.error || "Invalid API response.");\
\
    \}\
\
    if (!Array.isArray(response.rows)) \{\
\
      throw new Error("No valid records received from Google Sheets.");\
\
    \}\
\
    records = response.rows.map(row => (\{\
\
      ...row,\
\
      qtd: numberValue(row.qtd),\
\
      dailyScore: numberValue(row.dailyScore),\
\
      lpt: numberValue(row.lpt),\
\
      received: numberValue(row.received),\
\
      productivity: numberValue(row.productivity),\
\
      misr: numberValue(row.misr),\
\
      floor: numberValue(row.floor),\
\
      prime: numberValue(row.prime)\
\
    \}));\
\
    records.sort((a, b) => a.date.localeCompare(b.date));\
\
    populateMonthFilter();\
\
    renderDashboard();\
\
    $("lastUpdated").textContent =\
      "Updated " + new Date().toLocaleTimeString();\
\
    $("errorMessage").hidden = true;\
\
  \} catch (error) \{\
\
    console.error(error);\
\
    $("errorMessage").textContent = error.message;\
\
    $("errorMessage").hidden = false;\
\
    $("lastUpdated").textContent = "Connection issue";\
\
  \} finally \{\
\
    isLoading = false;\
\
    $("refreshBtn").textContent = "\uc0\u8635 ";\
\
  \}\
\
\}\
\
\
// ==========================================\
// MONTH FILTER\
// ==========================================\
\
function populateMonthFilter() \{\
\
  const select = $("monthFilter");\
\
  const previous = select.value;\
\
  const months = [\
    ...new Set(records.map(row => row.date.slice(0, 7)))\
  ].sort().reverse();\
\
  select.innerHTML =\
    '<option value="all">All Available Dates</option>';\
\
  months.forEach(month => \{\
\
    const option = document.createElement("option");\
\
    option.value = month;\
\
    option.textContent = new Date(\
      month + "-02T12:00:00"\
    ).toLocaleDateString("en-IN", \{\
      month: "long",\
      year: "numeric"\
    \});\
\
    select.appendChild(option);\
\
  \});\
\
  if (months.includes(previous)) \{\
\
    select.value = previous;\
\
  \}\
\
\}\
\
\
// ==========================================\
// FILTERED RECORDS\
// ==========================================\
\
function getFilteredRecords() \{\
\
  const month = $("monthFilter").value;\
\
  if (month === "all") \{\
\
    return records;\
\
  \}\
\
  return records.filter(row =>\
    row.date.startsWith(month)\
  );\
\
\}\
\
\
// ==========================================\
// AVERAGE CALCULATION\
// ==========================================\
\
function average(rows, field) \{\
\
  const values = rows\
    .map(row => row[field])\
    .filter(value => value !== null);\
\
  if (!values.length) return null;\
\
  return values.reduce((a, b) => a + b, 0) /\
    values.length;\
\
\}\
\
\
// ==========================================\
// DASHBOARD RENDER\
// ==========================================\
\
function renderDashboard() \{\
\
  const rows = getFilteredRecords();\
\
  updateKPIs(rows);\
\
  updateScoreChart(rows);\
\
  updateOperationalChart(rows);\
\
  updateTable(rows);\
\
\}\
\
\
// ==========================================\
// KPI CARDS\
// ==========================================\
\
function updateKPIs(rows) \{\
\
  const valid = rows.filter(row =>\
    row.dailyScore !== null\
  );\
\
  const latest = valid.length\
    ? valid[valid.length - 1]\
    : null;\
\
  const best = valid.reduce((previous, current) => \{\
\
    if (!previous || current.dailyScore > previous.dailyScore) \{\
      return current;\
    \}\
\
    return previous;\
\
  \}, null);\
\
  $("averageScore").textContent =\
    formatNumber(average(valid, "dailyScore"), 1);\
\
  $("qtdScore").textContent =\
    formatNumber(latest?.qtd);\
\
  $("bestScore").textContent =\
    formatNumber(best?.dailyScore);\
\
  $("bestDate").textContent =\
    best ? best.dateLabel : "No records";\
\
  $("workingDays").textContent = valid.length;\
\
  $("recordCount").textContent =\
    valid.length + " Working Day Records";\
\
\}\
\
\
// ==========================================\
// CHART DEFAULT SETTINGS\
// ==========================================\
\
const chartDefaults = \{\
\
  responsive: true,\
\
  maintainAspectRatio: false,\
\
  interaction: \{\
    mode: "index",\
    intersect: false\
  \},\
\
  plugins: \{\
\
    legend: \{\
\
      labels: \{\
        color: "#aebdd0",\
        usePointStyle: true,\
        pointStyle: "circle",\
        boxWidth: 8,\
        font: \{\
          family: "DM Sans",\
          size: 10\
        \}\
      \}\
\
    \},\
\
    tooltip: \{\
\
      backgroundColor: "#0b111a",\
\
      borderColor: "#34445a",\
\
      borderWidth: 1,\
\
      titleColor: "#ffffff",\
\
      bodyColor: "#d8e2ef",\
\
      padding: 12\
\
    \}\
\
  \},\
\
  scales: \{\
\
    x: \{\
\
      ticks: \{\
        color: "#8191a6",\
        maxRotation: 0,\
        autoSkip: true,\
        maxTicksLimit: 12\
      \},\
\
      grid: \{\
        color: "#202b39"\
      \}\
\
    \},\
\
    y: \{\
\
      ticks: \{\
        color: "#8191a6"\
      \},\
\
      grid: \{\
        color: "#202b39"\
      \}\
\
    \}\
\
  \}\
\
\};\
\
\
// ==========================================\
// DAILY SCORE LINE GRAPH\
// ==========================================\
\
function updateScoreChart(rows) \{\
\
  if (scoreChart) \{\
\
    scoreChart.destroy();\
\
  \}\
\
  const labels = rows.map(row => row.dateLabel);\
\
  scoreChart = new Chart($("scoreChart"), \{\
\
    type: "line",\
\
    data: \{\
\
      labels,\
\
      datasets: [\
\
        \{\
\
          label: "Daily Score",\
\
          data: rows.map(row => row.dailyScore),\
\
          borderColor: "#65aaff",\
\
          backgroundColor: "rgba(101,170,255,0.10)",\
\
          fill: true,\
\
          tension: 0.35,\
\
          borderWidth: 2.5,\
\
          pointRadius: 3,\
\
          pointHoverRadius: 7,\
\
          spanGaps: false\
\
        \},\
\
        \{\
\
          label: "QTD Score",\
\
          data: rows.map(row => row.qtd),\
\
          borderColor: "#a78bfa",\
\
          backgroundColor: "transparent",\
\
          borderDash: [6, 5],\
\
          tension: 0.35,\
\
          borderWidth: 2,\
\
          pointRadius: 2,\
\
          pointHoverRadius: 6,\
\
          spanGaps: false\
\
        \}\
\
      ]\
\
    \},\
\
    options: \{\
\
      ...chartDefaults,\
\
      scales: \{\
\
        ...chartDefaults.scales,\
\
        y: \{\
\
          ...chartDefaults.scales.y,\
\
          suggestedMin: 50,\
\
          suggestedMax: 100\
\
        \}\
\
      \}\
\
    \}\
\
  \});\
\
\}\
\
\
// ==========================================\
// OPERATIONAL KPI LINE GRAPH\
// ==========================================\
\
function updateOperationalChart(rows) \{\
\
  if (operationalChart) \{\
\
    operationalChart.destroy();\
\
  \}\
\
  const datasets = Object.entries(metricConfig)\
\
    .filter(([key]) => selectedMetrics.has(key))\
\
    .map(([key, config]) => (\{\
\
      label: config.label,\
\
      data: rows.map(row => row[config.field]),\
\
      borderColor: config.color,\
\
      backgroundColor: "transparent",\
\
      tension: 0.3,\
\
      borderWidth: 2,\
\
      pointRadius: 2,\
\
      pointHoverRadius: 6,\
\
      spanGaps: false\
\
    \}));\
\
\
  operationalChart = new Chart(\
    $("operationalChart"),\
    \{\
\
      type: "line",\
\
      data: \{\
\
        labels: rows.map(row => row.dateLabel),\
\
        datasets\
\
      \},\
\
      options: \{\
\
        ...chartDefaults,\
\
        plugins: \{\
\
          ...chartDefaults.plugins,\
\
          legend: \{\
\
            ...chartDefaults.plugins.legend,\
\
            position: "bottom"\
\
          \}\
\
        \},\
\
        scales: \{\
\
          ...chartDefaults.scales,\
\
          y: \{\
\
            ...chartDefaults.scales.y,\
\
            beginAtZero: true\
\
          \}\
\
        \}\
\
      \}\
\
    \}\
\
  );\
\
\}\
\
\
// ==========================================\
// TABLE\
// ==========================================\
\
function updateTable(rows) \{\
\
  const query = $("searchInput").value.toLowerCase();\
\
  const filtered = [...rows]\
    .reverse()\
    .filter(row =>\
\
      Object.values(row)\
        .join(" ")\
        .toLowerCase()\
        .includes(query)\
\
    );\
\
  $("tableBody").innerHTML = filtered.length\
\
    ? filtered.map(row => `\
\
      <tr>\
\
        <td>$\{escapeHTML(row.dateLabel)\}</td>\
\
        <td>$\{formatNumber(row.qtd)\}</td>\
\
        <td>$\{formatNumber(row.dailyScore)\}</td>\
\
        <td>$\{formatNumber(row.lpt)\}</td>\
\
        <td>$\{formatNumber(row.received)\}</td>\
\
        <td>$\{formatNumber(row.productivity)\}</td>\
\
        <td>$\{formatNumber(row.misr)\}</td>\
\
        <td>$\{formatNumber(row.floor)\}</td>\
\
        <td>$\{formatNumber(row.prime)\}</td>\
\
        <td>$\{escapeHTML(row.scan)\}</td>\
\
        <td>$\{escapeHTML(row.remarks)\}</td>\
\
      </tr>\
\
    `).join("")\
\
    : `\
\
      <tr>\
        <td colspan="11" class="empty">\
          No matching records found.\
        </td>\
      </tr>\
\
    `;\
\
\}\
\
\
// ==========================================\
// METRIC BUTTONS\
// ==========================================\
\
$("metricButtons")?.addEventListener("click", event => \{\
\
  const button = event.target.closest("[data-metric]");\
\
  if (!button) return;\
\
  const metric = button.dataset.metric;\
\
  if (selectedMetrics.has(metric)) \{\
\
    selectedMetrics.delete(metric);\
\
    button.classList.remove("active");\
\
  \} else \{\
\
    selectedMetrics.add(metric);\
\
    button.classList.add("active");\
\
  \}\
\
  updateOperationalChart(getFilteredRecords());\
\
\});\
\
\
// The buttons are inside the .metric-buttons container.\
document.querySelector(".metric-buttons").addEventListener(\
  "click",\
  event => \{\
\
    const button = event.target.closest("[data-metric]");\
\
    if (!button) return;\
\
    const metric = button.dataset.metric;\
\
    if (selectedMetrics.has(metric)) \{\
\
      selectedMetrics.delete(metric);\
\
      button.classList.remove("active");\
\
    \} else \{\
\
      selectedMetrics.add(metric);\
\
      button.classList.add("active");\
\
    \}\
\
    updateOperationalChart(getFilteredRecords());\
\
  \}\
);\
\
\
// ==========================================\
// CSV EXPORT\
// ==========================================\
\
$("csvBtn").addEventListener("click", () => \{\
\
  const rows = getFilteredRecords();\
\
  const headers = [\
    "Date",\
    "Region",\
    "Facility",\
    "QTD Score",\
    "Daily Score",\
    "LPT U/S",\
    "Received to In-Transit",\
    "Productivity",\
    "MISR",\
    "Floor Miss",\
    "Prime Misses",\
    "Scan & Deliver",\
    "Remarks"\
  ];\
\
  const values = rows.map(row => [\
\
    row.dateLabel,\
    row.region,\
    row.facility,\
    row.qtd,\
    row.dailyScore,\
    row.lpt,\
    row.received,\
    row.productivity,\
    row.misr,\
    row.floor,\
    row.prime,\
    row.scan,\
    row.remarks\
\
  ]);\
\
  const csv = [headers, ...values]\
\
    .map(row => row.map(value =>\
      '"' + String(value ?? "").replace(/"/g, '""') + '"'\
    ).join(","))\
\
    .join("\\n");\
\
  const blob = new Blob(\
    ["\\uFEFF" + csv],\
    \{ type: "text/csv;charset=utf-8;" \}\
  );\
\
  const url = URL.createObjectURL(blob);\
\
  const link = document.createElement("a");\
\
  link.href = url;\
\
  link.download = "NCR_Bilaspur_Performance.csv";\
\
  link.click();\
\
  URL.revokeObjectURL(url);\
\
\});\
\
\
// ==========================================\
// EVENT LISTENERS\
// ==========================================\
\
$("refreshBtn").addEventListener(\
  "click",\
  loadDashboardData\
);\
\
$("monthFilter").addEventListener(\
  "change",\
  renderDashboard\
);\
\
$("searchInput").addEventListener(\
  "input",\
  () => updateTable(getFilteredRecords())\
);\
\
\
// ==========================================\
// START DASHBOARD\
// ==========================================\
\
loadDashboardData();\
\
setInterval(\
  loadDashboardData,\
  REFRESH_INTERVAL\
);\
}
