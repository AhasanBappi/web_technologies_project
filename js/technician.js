let technician = null;

const statusFlow = ["Scheduled", "Received", "In Progress", "Completed"];

function timeValue(time) {
    let hour = Number(time.substring(0, 2));
    const minute = Number(time.substring(3, 5));
    if (time.indexOf("PM") > -1 && hour !== 12) hour += 12;
    if (time.indexOf("AM") > -1 && hour === 12) hour = 0;
    return hour * 100 + minute;
}

function sortSlots(slots) {
    slots.sort(function (a, b) {
        if (a.date !== b.date) {
            return a.date < b.date ? -1 : 1;
        }
        return timeValue(a.time) - timeValue(b.time);
    });
    return slots;
}

function freeSlots() {
    const slots = getData("ams_slots");
    const free = [];
    for (let i = 0; i < slots.length; i++) {
        if (slots[i].booked === false && slots[i].date >= todayDate()) {
            free.push(slots[i]);
        }
    }
    return sortSlots(free);
}

async function loadTechnicianDashboard() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }

    const repairs = getData("ams_repairs");
    const count = { "Requested": 0, "Scheduled": 0, "Received": 0, "In Progress": 0, "Completed": 0 };
    for (let i = 0; i < repairs.length; i++) {
        if (count[repairs[i].status] !== undefined) {
            count[repairs[i].status]++;
        }
    }
    document.getElementById("newRequests").innerHTML = count["Requested"];
    document.getElementById("scheduledJobs").innerHTML = count["Scheduled"];
    document.getElementById("activeJobs").innerHTML = count["Received"] + count["In Progress"];
    document.getElementById("completedJobs").innerHTML = count["Completed"];
    document.getElementById("freeSlots").innerHTML = freeSlots().length;

    let html = "";
    for (let i = 0; i < repairs.length; i++) {
        const j = repairs[i];
        if (j.status === "Scheduled" || j.status === "Received" || j.status === "In Progress") {
            html += "<tr>";
            html += "<td>" + j.id + "</td>";
            html += "<td>" + j.slot + "</td>";
            html += "<td>" + safe(j.customerName) + "<br><span class='note'>" + safe(j.phone) + "</span></td>";
            html += "<td>" + safe(j.brand + " " + j.model) + "</td>";
            html += "<td>" + safe(j.serviceType) + "</td>";
            html += "<td>" + statusText(j.status) + "</td>";
            html += '<td><a href="job.html?id=' + j.id + '" class="btn">Open Job</a></td>';
            html += "</tr>";
        }
    }
    if (html === "") {
        html = '<tr><td colspan="7">No active jobs.</td></tr>';
    }
    document.getElementById("upcomingTable").innerHTML = html;
}

async function loadRequestsPage() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }
    showRequests();
}

function showRequests() {
    const repairs = getData("ams_repairs");
    const slots = freeSlots();

    let slotOptions = "";
    for (let i = 0; i < slots.length; i++) {
        slotOptions += '<option value="' + slots[i].id + '">' + slots[i].date + " " + slots[i].time + "</option>";
    }

    let html = "";
    for (let i = 0; i < repairs.length; i++) {
        const j = repairs[i];
        if (j.status !== "Requested") continue;

        let slotSelect = "No free slots";
        let acceptButton = "";
        if (slots.length > 0) {
            slotSelect = '<select id="slot_' + j.id + '" class="small-input">' + slotOptions + "</select>";
            acceptButton = '<button class="btn-green" onclick="acceptRequest(\'' + j.id + '\')">Accept</button> ';
        }

        html += "<tr>";
        html += "<td>" + j.id + "</td>";
        html += "<td>" + safe(j.customerName) + "<br><span class='note'>" + safe(j.phone) + "</span></td>";
        html += "<td>" + safe(j.brand + " " + j.model + " (" + j.year + ")") + "<br><span class='note'>" + safe(j.regNo) + "</span></td>";
        html += "<td>" + safe(j.serviceType) + "</td>";
        html += "<td>" + safe(j.problem) + "</td>";
        html += "<td>" + j.preferredDate + "</td>";
        html += "<td>" + slotSelect + "</td>";
        html += "<td>" + acceptButton + '<button class="btn-red" onclick="rejectRequest(\'' + j.id + '\')">Reject</button></td>';
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="8">No new repair requests.</td></tr>';
    }
    document.getElementById("requestTable").innerHTML = html;
}

function acceptRequest(id) {
    const slotId = document.getElementById("slot_" + id).value;
    sendData("technician/acceptRequest", { id: id, slotId: slotId }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showRequests();
    });
}

function rejectRequest(id) {
    const reason = prompt("Reason for rejecting this request:");
    if (reason === null) {
        return;
    }
    sendData("technician/rejectRequest", { id: id, reason: reason.trim() }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showRequests();
    });
}

async function loadSlotsPage() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }
    document.getElementById("slotDate").min = todayDate();
    showSlots();
}

function addSlot() {
    const date = document.getElementById("slotDate").value;
    const time = document.getElementById("slotTime").value;

    if (date === "" || date < todayDate()) {
        showMessage("message", "Please choose today or a future date.", true);
        return false;
    }

    const slots = getData("ams_slots");
    for (let i = 0; i < slots.length; i++) {
        if (slots[i].date === date && slots[i].time === time) {
            showMessage("message", "This slot already exists.", true);
            return false;
        }
    }

    sendData("technician/addSlot", { date: date, time: time }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showSlots();
    });
    return false;
}

function showSlots() {
    const slots = sortSlots(getData("ams_slots"));
    let html = "";
    for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        let booked = s.booked ? "Yes (" + s.repairId + ")" : "No";
        const action = s.booked ? "-" : '<button class="btn-red" onclick="deleteSlot(\'' + s.id + '\')">Delete</button>';
        if (s.date < todayDate() && s.booked === false) {
            booked = "No (date passed)";
        }
        html += "<tr><td>" + s.id + "</td><td>" + s.date + "</td><td>" + s.time + "</td><td>" + booked + "</td><td>" + action + "</td></tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="5">No slots added.</td></tr>';
    }
    document.getElementById("slotTable").innerHTML = html;
}

function deleteSlot(id) {
    if (confirm("Delete this slot?") === false) {
        return;
    }
    sendData("technician/deleteSlot", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showSlots();
    });
}

async function loadJobsPage() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }
    showJobs();
}

function showJobs() {
    const filter = document.getElementById("statusFilter").value;
    const repairs = getData("ams_repairs");
    let html = "";
    for (let i = repairs.length - 1; i >= 0; i--) {
        const j = repairs[i];
        if (j.status === "Requested") continue;
        if (filter !== "all" && j.status !== filter) continue;

        html += "<tr>";
        html += "<td>" + j.id + "</td>";
        html += "<td>" + (j.slot !== "" ? j.slot : "-") + "</td>";
        html += "<td>" + safe(j.customerName) + "</td>";
        html += "<td>" + safe(j.brand + " " + j.model) + "<br><span class='note'>" + safe(j.regNo) + "</span></td>";
        html += "<td>" + safe(j.serviceType) + "</td>";
        html += "<td>" + (j.estimate > 0 ? money(j.estimate) : "-") + "</td>";
        html += "<td>" + statusText(j.status) + "</td>";
        html += '<td><a href="job.html?id=' + j.id + '" class="btn">Open Job</a></td>';
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="8">No jobs found.</td></tr>';
    }
    document.getElementById("jobTable").innerHTML = html;
}

let job = null;
let jobParts = [];

async function loadJobPage() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }

    const id = new URLSearchParams(window.location.search).get("id");
    job = findById("ams_repairs", id);
    if (job === null || job.status === "Requested") {
        document.getElementById("jobTitle").innerHTML = "Job not found or not scheduled yet";
        document.getElementById("jobArea").style.display = "none";
        return;
    }

    document.getElementById("jobTitle").innerHTML = "Repair Job " + job.id;
    jobParts = job.parts.slice();
    document.getElementById("diagnosis").value = job.diagnosis;
    document.getElementById("labor").value = job.labor;

    showJobInfo();
    showParts();
    showProgress();
}

function showJobInfo() {
    let html = "";
    html += "<tr><th>Customer</th><td>" + safe(job.customerName) + " (" + safe(job.phone) + ")</td></tr>";
    html += "<tr><th>Vehicle</th><td>" + safe(job.brand + " " + job.model + " (" + job.year + ")") + "</td></tr>";
    html += "<tr><th>Registration No.</th><td>" + safe(job.regNo) + "</td></tr>";
    html += "<tr><th>Service Type</th><td>" + safe(job.serviceType) + "</td></tr>";
    html += "<tr><th>Reported Problem</th><td>" + safe(job.problem) + "</td></tr>";
    html += "<tr><th>Appointment</th><td>" + (job.slot !== "" ? job.slot : "-") + "</td></tr>";
    html += "<tr><th>Status</th><td>" + statusText(job.status) + "</td></tr>";
    html += '<tr><th>Service History</th><td><a href="history.html?reg=' + encodeURIComponent(job.regNo) + '">See past services of this vehicle</a></td></tr>';
    document.getElementById("jobInfo").innerHTML = html;
}

function showParts() {
    let html = "";
    for (let i = 0; i < jobParts.length; i++) {
        html += "<tr><td>" + safe(jobParts[i].name) + "</td><td>" + money(jobParts[i].cost) + '</td><td><button class="btn-red" onclick="removePart(' + i + ')">Remove</button></td></tr>';
    }
    if (html === "") {
        html = '<tr><td colspan="3">No parts added.</td></tr>';
    }
    document.getElementById("partsTable").innerHTML = html;
    showTotal();
}

function getTotal() {
    let total = 0;
    for (let i = 0; i < jobParts.length; i++) {
        total += jobParts[i].cost;
    }
    const labor = getInteger("labor");
    if (isNaN(labor) === false && labor > 0) {
        total += labor;
    }
    return total;
}

function showTotal() {
    document.getElementById("totalEstimate").innerHTML = money(getTotal());
}

function addPart() {
    const name = document.getElementById("partName").value.trim();
    const cost = getInteger("partCost");
    if (name === "" || isNaN(cost) || cost < 0) {
        showMessage("estimateMessage", "Please enter part name and a valid cost.", true);
        return;
    }
    jobParts.push({ name: name, cost: cost });
    document.getElementById("partName").value = "";
    document.getElementById("partCost").value = "";
    showParts();
}

function removePart(index) {
    jobParts.splice(index, 1);
    showParts();
}

function saveEstimate() {
    const diagnosis = document.getElementById("diagnosis").value.trim();
    const labor = getInteger("labor");

    if (job.status === "Completed" || job.status === "Rejected") {
        showMessage("estimateMessage", "This job is closed. The estimate cannot be changed.", true);
        return;
    }
    if (diagnosis.length < 5) {
        showMessage("estimateMessage", "Please write the diagnosis.", true);
        return;
    }
    if (isNaN(labor) || labor < 0) {
        showMessage("estimateMessage", "Please enter a valid labor charge.", true);
        return;
    }

    const values = { id: job.id, diagnosis: diagnosis, parts: jobParts, labor: labor };
    sendData("technician/saveEstimate", values, function (result) {
        showMessage("estimateMessage", safe(result.message), !result.ok);
        job = findById("ams_repairs", job.id) || job;
        showProgress();
    });
}

function showProgress() {
    document.getElementById("currentStatus").innerHTML = statusText(job.status);

    let options = "";
    const index = statusFlow.indexOf(job.status);
    if (index > -1 && index < statusFlow.length - 1) {
        options += '<option value="' + statusFlow[index + 1] + '">' + statusFlow[index + 1] + "</option>";
    }
    options += '<option value="note">Keep status (add note only)</option>';
    document.getElementById("newStatus").innerHTML = options;
    toggleRecommendation();

    let html = "";
    for (let i = 0; i < job.notes.length; i++) {
        html += "<tr><td>" + job.notes[i].date + "</td><td>" + statusText(job.notes[i].status) + "</td><td>" + safe(job.notes[i].text) + "</td></tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="3">No notes yet.</td></tr>';
    }
    document.getElementById("notesTable").innerHTML = html;
}

function toggleRecommendation() {
    const value = document.getElementById("newStatus").value;
    document.getElementById("recommendationArea").style.display = (value === "Completed") ? "block" : "none";
}

function updateProgress() {
    const newStatus = document.getElementById("newStatus").value;
    const note = document.getElementById("progressNote").value.trim();

    if (newStatus === "note" && note === "") {
        showMessage("progressMessage", "Please write a note.", true);
        return;
    }
    if (newStatus === "Completed" && job.estimate <= 0) {
        showMessage("progressMessage", "Please save the diagnosis and estimate before completing the job.", true);
        return;
    }

    const values = {
        id: job.id,
        newStatus: newStatus,
        note: note,
        recommendation: document.getElementById("recommendation").value.trim()
    };
    sendData("technician/updateProgress", values, function (result) {
        if (result.ok) {
            document.getElementById("progressNote").value = "";
            document.getElementById("recommendation").value = "";
        }
        showMessage("progressMessage", safe(result.message), !result.ok);
        job = findById("ams_repairs", job.id) || job;
        showJobInfo();
        showProgress();
    });
}

async function loadHistoryPage() {
    technician = await checkLogin("technician");
    if (technician === null) {
        return;
    }

    const reg = new URLSearchParams(window.location.search).get("reg");
    if (reg !== null) {
        document.getElementById("search").value = reg;
    }
    document.getElementById("serviceDate").max = todayDate();
    showHistory();
}

function showHistory() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const history = getData("ams_history");
    history.sort(function (a, b) {
        return a.date < b.date ? 1 : -1;
    });

    let html = "";
    for (let i = 0; i < history.length; i++) {
        const h = history[i];
        const text = (h.regNo + " " + h.brand + " " + h.model).toLowerCase();
        if (search !== "" && text.indexOf(search) === -1) continue;

        html += "<tr>";
        html += "<td>" + h.date + "</td>";
        html += "<td>" + safe(h.regNo) + "</td>";
        html += "<td>" + safe(h.brand + " " + h.model) + "</td>";
        html += "<td>" + safe(h.work) + "</td>";
        html += "<td>" + safe(h.parts) + "</td>";
        html += "<td>" + money(h.cost) + "</td>";
        html += "<td>" + safe(h.recommendation) + "</td>";
        html += '<td><button class="btn-red" onclick="deleteHistory(\'' + h.id + '\')">Delete</button></td>';
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="8">No service records found.</td></tr>';
    }
    document.getElementById("historyTable").innerHTML = html;
}

function addHistory() {
    const regNo = document.getElementById("regNo").value.trim().toUpperCase();
    const brand = document.getElementById("brand").value.trim();
    const model = document.getElementById("model").value.trim();
    const date = document.getElementById("serviceDate").value;
    const work = document.getElementById("work").value.trim();
    const parts = document.getElementById("parts").value.trim();
    const cost = getInteger("cost");
    const recommendation = document.getElementById("recommendation").value.trim();

    if (regNo.length < 5 || brand === "" || model === "" || work === "") {
        showMessage("message", "Please fill registration no., brand, model and work done.", true);
        return false;
    }
    if (date === "" || date > todayDate()) {
        showMessage("message", "Service date cannot be in the future.", true);
        return false;
    }
    if (isNaN(cost) || cost < 0) {
        showMessage("message", "Please enter a valid cost.", true);
        return false;
    }

    const values = {
        regNo: regNo,
        brand: brand,
        model: model,
        date: date,
        work: work,
        parts: parts,
        cost: cost,
        recommendation: recommendation
    };
    sendData("technician/addHistory", values, function (result) {
        if (result.ok) {
            document.getElementById("regNo").value = "";
            document.getElementById("brand").value = "";
            document.getElementById("model").value = "";
            document.getElementById("serviceDate").value = "";
            document.getElementById("work").value = "";
            document.getElementById("parts").value = "";
            document.getElementById("cost").value = "0";
            document.getElementById("recommendation").value = "";
        }
        showMessage("message", safe(result.message), !result.ok);
        showHistory();
    });
    return false;
}

function deleteHistory(id) {
    if (confirm("Delete this service record?") === false) {
        return;
    }
    sendData("technician/deleteHistory", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showHistory();
    });
}
