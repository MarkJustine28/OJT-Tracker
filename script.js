let REQUIRED_HOURS = localStorage.getItem("requiredHours");

if (!REQUIRED_HOURS) {
    window.location.href = "setup.html";
}

REQUIRED_HOURS = parseFloat(REQUIRED_HOURS);

let records = JSON.parse(localStorage.getItem("ojtRecords")) || [];

const form = document.getElementById("form");
const tableBody = document.getElementById("tableBody");
const totalHoursEl = document.getElementById("totalHours");
const remainingHoursEl = document.getElementById("remainingHours");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const searchInput = document.getElementById("search");

const ROWS_PER_PAGE = 5;
let currentPage = 1;

/* ================= LUNCH COMPUTE ================= */
function computeHours(timeIn, timeOut) {
    let start = new Date("1970-01-01T" + timeIn);
    let end = new Date("1970-01-01T" + timeOut);

    if (end <= start) return 0;

    let total = (end - start) / 3600000;

    let lunchStart = new Date("1970-01-01T12:00");
    let lunchEnd = new Date("1970-01-01T13:00");

    let overlapStart = start > lunchStart ? start : lunchStart;
    let overlapEnd = end < lunchEnd ? end : lunchEnd;

    let overlap = (overlapEnd - overlapStart) / 3600000;

    if (overlap > 0) total -= overlap;

    return total > 0 ? total.toFixed(2) : 0;
}

/* ================= RENDER ================= */
function render(filtered = records) {
    tableBody.innerHTML = "";

    let total = 0;

    let start = (currentPage - 1) * ROWS_PER_PAGE;
    let end = start + ROWS_PER_PAGE;

    let paginated = filtered.slice(start, end);

    paginated.forEach(rec => {
        total += parseFloat(rec.hours);

        let realIndex = records.indexOf(rec);

        let row = document.createElement("tr");

        row.innerHTML = `
            <td contenteditable="true" onblur="editRecord(${realIndex}, 'date', this.innerText)">${rec.date}</td>
            <td contenteditable="true" onblur="editRecord(${realIndex}, 'timeIn', this.innerText)">${rec.timeIn}</td>
            <td contenteditable="true" onblur="editRecord(${realIndex}, 'timeOut', this.innerText)">${rec.timeOut}</td>
            <td>${rec.hours}</td>
            <td><button onclick="deleteRecord(${realIndex})">Delete</button></td>
        `;

        tableBody.appendChild(row);
    });

    updateTotals(filtered);
    updatePageInfo(filtered);

    localStorage.setItem("ojtRecords", JSON.stringify(records));
}

/* ================= TOTALS ================= */
function updateTotals(filtered) {
    let total = filtered.reduce((sum, r) => sum + parseFloat(r.hours), 0);

    totalHoursEl.textContent = total.toFixed(2);

    let remaining = REQUIRED_HOURS - total;
    if (remaining < 0) remaining = 0;

    remainingHoursEl.textContent = remaining.toFixed(2);

    updateProgress(total);
}

/* ================= EDIT ================= */
function editRecord(index, field, value) {
    records[index][field] = value;

    if (field === "timeIn" || field === "timeOut") {
        records[index].hours = computeHours(
            records[index].timeIn,
            records[index].timeOut
        );
    }

    render();
}

/* ================= DELETE ================= */
function deleteRecord(index) {
    records.splice(index, 1);
    render();
}

/* ================= ADD ================= */
form.addEventListener("submit", function(e) {
    e.preventDefault();

    let date = document.getElementById("date").value;
    let timeIn = document.getElementById("timeIn").value;
    let timeOut = document.getElementById("timeOut").value;

    let hours = computeHours(timeIn, timeOut);

    records.push({ date, timeIn, timeOut, hours });

    currentPage = 1;
    form.reset();
    render();
});

/* ================= SORT ================= */
function sortRecords() {
    records.sort((a, b) => new Date(a.date) - new Date(b.date));
    currentPage = 1;
    render();
}

/* ================= SEARCH ================= */
searchInput.addEventListener("input", function() {
    let value = this.value.toLowerCase();

    let filtered = records.filter(rec =>
        rec.date.includes(value) ||
        rec.remarks.toLowerCase().includes(value)
    );

    currentPage = 1;
    render(filtered);
});

/* ================= PAGINATION ================= */
function updatePageInfo(filtered) {
    let totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE);
    if (totalPages === 0) totalPages = 1;

    if (currentPage > totalPages) currentPage = totalPages;

    document.getElementById("pageInfo").textContent =
        `Page ${currentPage} / ${totalPages}`;
}

function nextPage() {
    let totalPages = Math.ceil(records.length / ROWS_PER_PAGE);
    if (currentPage < totalPages) {
        currentPage++;
        render();
    }
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        render();
    }
}

/* ================= PROGRESS ================= */
function updateProgress(total) {
    let percent = (total / REQUIRED_HOURS) * 100;
    if (percent > 100) percent = 100;

    progressBar.style.width = percent + "%";
    progressText.textContent = `${total.toFixed(2)} / ${REQUIRED_HOURS} hours`;
}

/* ================= RESET ================= */
function resetSetup() {
    localStorage.removeItem("requiredHours");
    window.location.href = "setup.html";
}

/* ================= INIT ================= */
render();