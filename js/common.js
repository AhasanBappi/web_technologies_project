let store = {};

let csrfToken = "";

let sending = false;

function getData(key) {
    if (store[key] === undefined) {
        return [];
    }
    return JSON.parse(JSON.stringify(store[key]));
}

function getSettings() {
    return getData("ams_settings");
}

async function loadData() {
    const response = await fetch(rootPath() + "index.php?api=data");
    const result = await response.json();
    csrfToken = result.csrf || "";
    store = result.data || {};
}

async function sendData(api, values, callback) {
    if (sending) {
        return;
    }
    sending = true;

    let result;
    try {
        if (csrfToken === "") {
            await loadData();
        }
        const response = await fetch(rootPath() + "index.php?api=" + api, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
            body: JSON.stringify(values)
        });
        result = await response.json();

        if (response.status === 401) {
            alert(result.message);
            window.location.href = rootPath() + "login.html";
            return;
        }
    } catch (error) {
        result = { ok: false, message: "Cannot connect to the server. Please try again." };
    }
    sending = false;

    if (result.data) {
        store = result.data;
    }
    callback(result);
}

function findById(key, id) {
    const list = getData(key);
    for (let i = 0; i < list.length; i++) {
        if (list[i].id === id) {
            return list[i];
        }
    }
    return null;
}

function formatDate(d) {
    let month = d.getMonth() + 1;
    let day = d.getDate();
    if (month < 10) month = "0" + month;
    if (day < 10) day = "0" + day;
    return d.getFullYear() + "-" + month + "-" + day;
}

function todayDate() {
    return formatDate(new Date());
}

function addDays(dateText, days) {
    const d = new Date(dateText + "T00:00:00");
    d.setDate(d.getDate() + days);
    return formatDate(d);
}

function daysBetween(dateA, dateB) {
    const a = new Date(dateA + "T00:00:00");
    const b = new Date(dateB + "T00:00:00");
    return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function nowTime() {
    const d = new Date();
    let h = d.getHours();
    let m = d.getMinutes();
    if (h < 10) h = "0" + h;
    if (m < 10) m = "0" + m;
    return todayDate() + " " + h + ":" + m;
}

function money(amount) {
    return "Tk " + Number(amount).toLocaleString("en-IN");
}

function getNumber(id) {
    const text = document.getElementById(id).value.trim();
    if (text === "") {
        return NaN;
    }
    return Number(text);
}

function getInteger(id) {
    const value = getNumber(id);
    if (Number.isInteger(value) === false) {
        return NaN;
    }
    return value;
}

function safe(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function showMessage(id, text, isError) {
    const box = document.getElementById(id);
    box.innerHTML = text;
    if (isError) {
        box.className = "form-message error";
    } else {
        box.className = "form-message success";
    }
}

function statusText(status) {
    const cls = "s-" + status.toLowerCase().replace(/ /g, "-");
    return '<span class="status ' + cls + '">' + status + "</span>";
}

function roleName(role) {
    if (role === "admin") return "Administrator";
    if (role === "manager") return "Sales and Rental Manager";
    if (role === "technician") return "Repair Technician";
    return "Customer";
}

function rootPath() {
    const path = window.location.pathname;
    const folders = ["/admin/", "/customer/", "/technician/", "/manager/"];
    for (let i = 0; i < folders.length; i++) {
        if (path.indexOf(folders[i]) > -1) {
            return "../";
        }
    }
    return "";
}

function carImageSrc(car) {
    return safe(rootPath() + car.image);
}

function carImageSize(cls) {
    if (cls === "big-img") return 'width="520" height="320"';
    if (cls === "thumb") return 'width="90" height="60"';
    return 'width="260" height="160"';
}

function carImageTag(car, cls) {
    return '<img src="' + carImageSrc(car) + '" alt="' + safe(car.brand + " " + car.model) + '" ' +
        carImageSize(cls) + ' loading="lazy" class="' + cls + '">';
}

function getCurrentUser() {
    if (store.ams_current_user === undefined) {
        return null;
    }
    return findById("ams_users", store.ams_current_user);
}

async function checkLogin(role) {
    await loadData();
    const user = getCurrentUser();
    if (user === null || user.role !== role || user.status !== "Active") {
        alert("Please log in with a " + roleName(role) + " account.");
        window.location.href = rootPath() + "login.html";
        return null;
    }
    const nameBox = document.getElementById("userName");
    if (nameBox) {
        nameBox.innerHTML = safe(user.name);
    }
    return user;
}

function logout() {
    sendData("auth/logout", {}, function () {
        window.location.href = rootPath() + "login.html";
    });
}

function rentalDays(startDate, endDate) {
    let days = daysBetween(startDate, endDate);
    if (days < 1) {
        days = 1;
    }
    return days;
}

function findClash(carId, startDate, endDate, exceptId) {
    const rentals = getData("ams_rentals");
    for (let i = 0; i < rentals.length; i++) {
        const r = rentals[i];
        if (r.carId !== carId || r.id === exceptId) continue;
        if (r.status !== "Approved" && r.status !== "Picked Up") continue;
        if (startDate <= r.endDate && r.startDate <= endDate) {
            return r;
        }
    }
    return null;
}

function isValidEmail(email) {
    if (email.indexOf("@") === -1 || email.indexOf(".") === -1) {
        return false;
    }
    return true;
}

function isValidPhone(phone) {
    if (isNaN(phone) || phone.length !== 11) {
        return false;
    }
    if (phone.substring(0, 2) !== "01") {
        return false;
    }
    return true;
}

function checkPassword(password) {
    if (password.length < 6) {
        return "Password must be at least 6 characters.";
    }

    if (/[A-Z]/.test(password) === false) {
        return "Password must have at least one capital letter (A-Z).";
    }

    if (/[a-z]/.test(password) === false) {
        return "Password must have at least one small letter (a-z).";
    }

    if (/[0-9]/.test(password) === false) {
        return "Password must have at least one number (0-9).";
    }

    if (/[^A-Za-z0-9]/.test(password) === false) {
        return "Password must have at least one special character (@, #, $, ! etc).";
    }

    return "";
}

function emailExists(email, exceptId) {
    const users = getData("ams_users");
    for (let i = 0; i < users.length; i++) {
        if (users[i].email === email && users[i].id !== exceptId) {
            return true;
        }
    }
    return false;
}
