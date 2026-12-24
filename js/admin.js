let admin = null;

async function loadAdminDashboard() {
    admin = await checkLogin("admin");
    if (admin === null) {
        return;
    }

    const users = getData("ams_users");
    let staff = 0;
    for (let i = 0; i < users.length; i++) {
        if (users[i].role !== "customer") {
            staff++;
        }
    }

    document.getElementById("totalUsers").innerHTML = users.length;
    document.getElementById("totalStaff").innerHTML = staff;
    document.getElementById("totalCars").innerHTML = getData("ams_cars").length;
    document.getElementById("pendingPurchases").innerHTML = countStatus("ams_purchases", "Pending");
    document.getElementById("pendingRentals").innerHTML = countStatus("ams_rentals", "Pending");
    document.getElementById("activeRepairs").innerHTML =
        countStatus("ams_repairs", "Scheduled") + countStatus("ams_repairs", "Received") + countStatus("ams_repairs", "In Progress");

    const logs = getData("ams_log");
    let html = "";
    for (let i = 0; i < logs.length && i < 5; i++) {
        html += "<tr><td>" + logs[i].time + "</td><td>" + safe(logs[i].user) + "</td><td>" + safe(logs[i].action) + "</td></tr>";
    }
    document.getElementById("recentLog").innerHTML = html;
}

function countStatus(key, status) {
    const list = getData(key);
    let count = 0;
    for (let i = 0; i < list.length; i++) {
        if (list[i].status === status) {
            count++;
        }
    }
    return count;
}

async function loadUsersPage() {
    admin = await checkLogin("admin");
    if (admin === null) {
        return;
    }
    showUsers();
}

function addStaff() {
    const name = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const phone = document.getElementById("phone").value.trim();
    const role = document.getElementById("role").value;
    const password = document.getElementById("password").value;

    if (name === "") {
        showMessage("message", "Please enter the full name.", true);
        return false;
    }

    if (name.length < 3) {
        showMessage("message", "Full name must be at least 3 characters.", true);
        return false;
    }

    if (email === "") {
        showMessage("message", "Please enter the email.", true);
        return false;
    }

    if (isValidEmail(email) === false) {
        showMessage("message", "Email is not valid (it needs @ and .).", true);
        return false;
    }

    if (emailExists(email, "") === true) {
        showMessage("message", "This email is already used.", true);
        return false;
    }

    if (isValidPhone(phone) === false) {
        showMessage("message", "Phone number must be 11 digits and start with 01.", true);
        return false;
    }

    const error = checkPassword(password);
    if (error !== "") {
        showMessage("message", error, true);
        return false;
    }

    const values = { name: name, email: email, phone: phone, role: role, password: password };
    sendData("admin/addStaff", values, function (result) {
        if (result.ok) {
            document.getElementById("fullname").value = "";
            document.getElementById("email").value = "";
            document.getElementById("phone").value = "";
            document.getElementById("password").value = "";
        }
        showMessage("message", safe(result.message), !result.ok);
        showUsers();
    });
    return false;
}

function showUsers() {
    const filter = document.getElementById("roleFilter").value;
    const users = getData("ams_users");
    const roles = ["admin", "customer", "technician", "manager"];
    let html = "";

    for (let i = 0; i < users.length; i++) {
        const u = users[i];
        if (filter !== "all" && u.role !== filter) continue;

        const isMe = (u.id === admin.id);
        const disabled = isMe ? " disabled" : "";

        let roleSelect = '<select class="small-input" onchange="changeRole(\'' + u.id + '\', this.value)"' + disabled + ">";
        for (let r = 0; r < roles.length; r++) {
            const selected = (roles[r] === u.role) ? " selected" : "";
            roleSelect += '<option value="' + roles[r] + '"' + selected + ">" + roleName(roles[r]) + "</option>";
        }
        roleSelect += "</select>";

        const buttonText = (u.status === "Active") ? "Deactivate" : "Activate";
        const buttonClass = (u.status === "Active") ? "btn-red" : "btn-green";

        html += "<tr>";
        html += "<td>" + u.id + "</td>";
        html += "<td>" + safe(u.name) + (isMe ? " (you)" : "") + "</td>";
        html += "<td>" + safe(u.email) + "</td>";
        html += "<td>" + safe(u.phone) + "</td>";
        html += "<td>" + roleSelect + "</td>";
        html += "<td>" + statusText(u.status) + "</td>";
        html += '<td><button class="' + buttonClass + '" onclick="toggleStatus(\'' + u.id + '\')"' + disabled + ">" + buttonText + "</button></td>";
        html += "</tr>";
    }
    document.getElementById("userTable").innerHTML = html;
}

function changeRole(id, role) {
    sendData("admin/changeRole", { id: id, role: role }, function (result) {
        if (result.ok === false) {
            alert(result.message);
        }
        showUsers();
    });
}

function toggleStatus(id) {
    sendData("admin/toggleStatus", { id: id }, function (result) {
        if (result.ok === false) {
            alert(result.message);
        }
        showUsers();
    });
}

async function loadSettingsPage() {
    admin = await checkLogin("admin");
    if (admin === null) {
        return;
    }

    const settings = getSettings();
    showCategories();
    showServiceTypes();
    document.getElementById("cancelBeforeDays").value = settings.cancelBeforeDays;
    document.getElementById("lateFeePerDay").value = settings.lateFeePerDay;
    document.getElementById("maxRentalDays").value = settings.maxRentalDays;
}

function showCategories() {
    const list = getSettings().categories;
    let html = "";
    for (let i = 0; i < list.length; i++) {
        html += "<tr><td>" + safe(list[i]) + '</td><td><button class="btn-red" onclick="removeCategory(' + i + ')">Remove</button></td></tr>';
    }
    document.getElementById("categoryTable").innerHTML = html;
}

function addCategory() {
    const name = document.getElementById("category").value.trim();
    const settings = getSettings();
    if (name === "") {
        showMessage("categoryMessage", "Please enter a category name.", true);
        return false;
    }
    if (settings.categories.indexOf(name) > -1) {
        showMessage("categoryMessage", "This category already exists.", true);
        return false;
    }
    sendData("admin/addCategory", { name: name }, function (result) {
        if (result.ok) {
            document.getElementById("category").value = "";
        }
        showMessage("categoryMessage", safe(result.message), !result.ok);
        showCategories();
    });
    return false;
}

function removeCategory(index) {
    const settings = getSettings();
    const name = settings.categories[index];
    if (confirm("Remove category " + name + "?") === false) {
        return;
    }
    sendData("admin/removeCategory", { name: name }, function (result) {
        if (result.ok === false) {
            alert(result.message);
        }
        showCategories();
    });
}

function showServiceTypes() {
    const list = getSettings().serviceTypes;
    let html = "";
    for (let i = 0; i < list.length; i++) {
        html += "<tr><td>" + safe(list[i]) + '</td><td><button class="btn-red" onclick="removeServiceType(' + i + ')">Remove</button></td></tr>';
    }
    document.getElementById("serviceTable").innerHTML = html;
}

function addServiceType() {
    const name = document.getElementById("serviceType").value.trim();
    const settings = getSettings();
    if (name === "") {
        showMessage("serviceMessage", "Please enter a service type.", true);
        return false;
    }
    if (settings.serviceTypes.indexOf(name) > -1) {
        showMessage("serviceMessage", "This service type already exists.", true);
        return false;
    }
    sendData("admin/addServiceType", { name: name }, function (result) {
        if (result.ok) {
            document.getElementById("serviceType").value = "";
        }
        showMessage("serviceMessage", safe(result.message), !result.ok);
        showServiceTypes();
    });
    return false;
}

function removeServiceType(index) {
    const settings = getSettings();
    const name = settings.serviceTypes[index];
    if (confirm("Remove service type " + name + "?") === false) {
        return;
    }
    sendData("admin/removeServiceType", { name: name }, function (result) {
        if (result.ok === false) {
            alert(result.message);
        }
        showServiceTypes();
    });
}

function saveRules() {
    const cancelDays = getInteger("cancelBeforeDays");
    const lateFee = getInteger("lateFeePerDay");
    const maxDays = getInteger("maxRentalDays");

    if (isNaN(cancelDays) || isNaN(lateFee) || isNaN(maxDays) || cancelDays < 0 || lateFee < 0 || maxDays < 1) {
        showMessage("rulesMessage", "Please enter valid numbers.", true);
        return false;
    }

    const values = { cancelBeforeDays: cancelDays, lateFeePerDay: lateFee, maxRentalDays: maxDays };
    sendData("admin/saveRules", values, function (result) {
        showMessage("rulesMessage", safe(result.message), !result.ok);
    });
    return false;
}

function resetDemoData() {
    if (confirm("All records in the database will be deleted. Continue?") === false) {
        return;
    }
    sendData("admin/resetDemoData", {}, function (result) {
        alert(result.message);
        if (result.ok) {
            window.location.href = "../login.html";
        }
    });
}

async function loadReportsPage() {
    admin = await checkLogin("admin");
    if (admin === null) {
        return;
    }

    const purchases = getData("ams_purchases");
    let salesAmount = 0;
    for (let i = 0; i < purchases.length; i++) {
        if (purchases[i].status === "Completed") {
            salesAmount += purchases[i].price;
        }
    }
    let html = "";
    html += "<tr><th>Total purchase requests</th><td>" + purchases.length + "</td></tr>";
    html += "<tr><th>Pending</th><td>" + countStatus("ams_purchases", "Pending") + "</td></tr>";
    html += "<tr><th>Approved (waiting for sale)</th><td>" + countStatus("ams_purchases", "Approved") + "</td></tr>";
    html += "<tr><th>Rejected</th><td>" + countStatus("ams_purchases", "Rejected") + "</td></tr>";
    html += "<tr><th>Completed sales</th><td>" + countStatus("ams_purchases", "Completed") + "</td></tr>";
    html += "<tr><th>Total sales amount</th><td>" + money(salesAmount) + "</td></tr>";
    document.getElementById("salesReport").innerHTML = html;

    const rentals = getData("ams_rentals");
    let rentalIncome = 0;
    let lateFees = 0;
    for (let i = 0; i < rentals.length; i++) {
        if (rentals[i].status === "Returned") {
            rentalIncome += rentals[i].totalCharge;
            lateFees += rentals[i].lateFee;
        }
    }
    html = "";
    html += "<tr><th>Total bookings</th><td>" + rentals.length + "</td></tr>";
    html += "<tr><th>Pending</th><td>" + countStatus("ams_rentals", "Pending") + "</td></tr>";
    html += "<tr><th>Approved</th><td>" + countStatus("ams_rentals", "Approved") + "</td></tr>";
    html += "<tr><th>Picked up (on road)</th><td>" + countStatus("ams_rentals", "Picked Up") + "</td></tr>";
    html += "<tr><th>Returned</th><td>" + countStatus("ams_rentals", "Returned") + "</td></tr>";
    html += "<tr><th>Rejected / Cancelled</th><td>" + (countStatus("ams_rentals", "Rejected") + countStatus("ams_rentals", "Cancelled")) + "</td></tr>";
    html += "<tr><th>Total rental income</th><td>" + money(rentalIncome) + "</td></tr>";
    html += "<tr><th>Late return fees (included above)</th><td>" + money(lateFees) + "</td></tr>";
    document.getElementById("rentalReport").innerHTML = html;

    const repairs = getData("ams_repairs");
    let repairAmount = 0;
    for (let i = 0; i < repairs.length; i++) {
        if (repairs[i].status === "Completed") {
            repairAmount += repairs[i].estimate;
        }
    }
    html = "";
    html += "<tr><th>Total repair requests</th><td>" + repairs.length + "</td></tr>";
    html += "<tr><th>New requests</th><td>" + countStatus("ams_repairs", "Requested") + "</td></tr>";
    html += "<tr><th>Scheduled</th><td>" + countStatus("ams_repairs", "Scheduled") + "</td></tr>";
    html += "<tr><th>Received / In progress</th><td>" + (countStatus("ams_repairs", "Received") + countStatus("ams_repairs", "In Progress")) + "</td></tr>";
    html += "<tr><th>Completed</th><td>" + countStatus("ams_repairs", "Completed") + "</td></tr>";
    html += "<tr><th>Rejected</th><td>" + countStatus("ams_repairs", "Rejected") + "</td></tr>";
    html += "<tr><th>Completed repair amount</th><td>" + money(repairAmount) + "</td></tr>";
    document.getElementById("repairReport").innerHTML = html;

    const users = getData("ams_users");
    const roles = ["admin", "customer", "technician", "manager"];
    html = "";
    for (let r = 0; r < roles.length; r++) {
        let count = 0;
        for (let i = 0; i < users.length; i++) {
            if (users[i].role === roles[r]) count++;
        }
        html += "<tr><th>" + roleName(roles[r]) + "</th><td>" + count + "</td></tr>";
    }
    html += "<tr><th>Inactive accounts</th><td>" + countStatus("ams_users", "Inactive") + "</td></tr>";
    document.getElementById("userReport").innerHTML = html;
}

async function loadActivityPage() {
    admin = await checkLogin("admin");
    if (admin === null) {
        return;
    }
    showLog();
}

function showLog() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const logs = getData("ams_log");
    let html = "";
    for (let i = 0; i < logs.length; i++) {
        const text = (logs[i].user + " " + logs[i].action).toLowerCase();
        if (search !== "" && text.indexOf(search) === -1) continue;
        html += "<tr><td>" + logs[i].time + "</td><td>" + safe(logs[i].user) + "</td><td>" + logs[i].role + "</td><td>" + safe(logs[i].action) + "</td></tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="4">No activity found.</td></tr>';
    }
    document.getElementById("logTable").innerHTML = html;
}

function clearLog() {
    if (confirm("Clear the whole activity log?") === false) {
        return;
    }
    sendData("admin/clearLog", {}, function (result) {
        if (result.ok === false) {
            alert(result.message);
        }
        showLog();
    });
}
