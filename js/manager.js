let manager = null;

async function loadManagerDashboard() {
    manager = await checkLogin("manager");
    if (manager === null) {
        return;
    }

    const cars = getData("ams_cars");
    let available = 0, rented = 0, sold = 0;
    for (let i = 0; i < cars.length; i++) {
        if (cars[i].status === "Available") available++;
        if (cars[i].status === "Rented") rented++;
        if (cars[i].status === "Sold") sold++;
    }
    const purchases = getData("ams_purchases");
    let pendingPurchases = 0;
    for (let i = 0; i < purchases.length; i++) {
        if (purchases[i].status === "Pending") pendingPurchases++;
    }

    const rentals = getData("ams_rentals");
    let pendingRentals = 0;
    let html = "";
    const today = todayDate();
    for (let i = 0; i < rentals.length; i++) {
        const r = rentals[i];
        let todo = "";
        if (r.status === "Pending") {
            pendingRentals++;
        }
        if (r.status === "Approved" && r.startDate <= today) {
            todo = "Hand over the car (record pickup)";
        }
        if (r.status === "Picked Up" && r.endDate === today) {
            todo = "Return is due today";
        }
        if (r.status === "Picked Up" && r.endDate < today) {
            todo = "<span class='s-rejected'>Overdue by " + daysBetween(r.endDate, today) + " day(s)</span>";
        }
        if (todo !== "") {
            html += "<tr><td>" + r.id + "</td><td>" + safe(r.carName) + "</td><td>" + safe(r.customerName) + "</td><td>" + r.startDate + " to " + r.endDate + "</td><td>" + todo + "</td></tr>";
        }
    }
    if (html === "") {
        html = '<tr><td colspan="5">Nothing to do today.</td></tr>';
    }

    document.getElementById("totalCars").innerHTML = cars.length;
    document.getElementById("availableCars").innerHTML = available;
    document.getElementById("rentedCars").innerHTML = rented;
    document.getElementById("soldCars").innerHTML = sold;
    document.getElementById("pendingPurchases").innerHTML = pendingPurchases;
    document.getElementById("pendingRentals").innerHTML = pendingRentals;
    document.getElementById("todoTable").innerHTML = html;
}

async function loadVehiclesPage() {
    manager = await checkLogin("manager");
    if (manager === null) {
        return;
    }

    const categories = getSettings().categories;
    let html = "";
    for (let i = 0; i < categories.length; i++) {
        html += '<option value="' + safe(categories[i]) + '">' + safe(categories[i]) + "</option>";
    }
    document.getElementById("category").innerHTML = html;

    showVehicles();
}

function showVehicles() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const cars = getData("ams_cars");
    let html = "";
    for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        const name = c.brand + " " + c.model;
        if (search !== "" && name.toLowerCase().indexOf(search) === -1) continue;

        const forText = [];
        if (c.forSale) forText.push("Sale");
        if (c.forRent) forText.push("Rent");

        html += "<tr>";
        html += "<td>" + carImageTag(c, "thumb") + "</td>";
        html += "<td>" + c.id + "</td>";
        html += "<td>" + safe(name) + " (" + c.year + ")<br><span class='note'>" + safe(c.fuel + ", " + c.transmission + ", " + c.color) + "</span></td>";
        html += "<td>" + safe(c.category) + "</td>";
        html += "<td>" + money(c.price) + "</td>";
        html += "<td>" + money(c.rentRate) + "</td>";
        html += "<td>" + (forText.length > 0 ? forText.join(", ") : "-") + "</td>";
        html += "<td>" + statusText(c.status) + "</td>";
        html += '<td><button onclick="editVehicle(\'' + c.id + '\')">Edit</button> ';
        html += '<button class="btn-red" onclick="deleteVehicle(\'' + c.id + '\')">Delete</button></td>';
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="9">No vehicles found.</td></tr>';
    }
    document.getElementById("vehicleTable").innerHTML = html;
}

function saveVehicle() {
    const brand = document.getElementById("brand").value.trim();
    const model = document.getElementById("model").value.trim();
    const year = getInteger("year");
    const seats = getInteger("seats");
    const mileage = getInteger("mileage");
    const price = getInteger("price");
    const rentRate = getInteger("rentRate");
    const forSale = document.getElementById("forSale").checked;
    const forRent = document.getElementById("forRent").checked;
    const thisYear = new Date().getFullYear();

    let error = "";
    if (brand === "") {
        error = "Please enter the brand.";
    }
    if (error === "" && model === "") {
        error = "Please enter the model.";
    }
    if (error === "" && (isNaN(year) || year < 1980 || year > thisYear + 1)) {
        error = "Year must be between 1980 and " + (thisYear + 1) + ".";
    }
    if (error === "" && (isNaN(seats) || seats < 2 || seats > 15)) {
        error = "Seats must be between 2 and 15.";
    }
    if (error === "" && document.getElementById("color").value.trim() === "") {
        error = "Please enter the color.";
    }
    if (error === "" && (isNaN(mileage) || mileage < 0)) {
        error = "Please enter a valid mileage.";
    }
    if (error === "" && (isNaN(price) || price < 0 || (forSale === true && price === 0))) {
        error = "Please enter a valid sale price.";
    }
    if (error === "" && (isNaN(rentRate) || rentRate < 0 || (forRent === true && rentRate === 0))) {
        error = "Please enter a valid rent per day.";
    }

    if (error !== "") {
        showMessage("message", error, true);
        window.scrollTo(0, 0);
        return false;
    }

    const car = {
        id: document.getElementById("editId").value,
        brand: brand,
        model: model,
        year: year,
        category: document.getElementById("category").value,
        fuel: document.getElementById("fuel").value,
        transmission: document.getElementById("manual").checked ? "Manual" : "Automatic",
        seats: seats,
        color: document.getElementById("color").value.trim(),
        mileage: mileage,
        price: price,
        rentRate: rentRate,
        forSale: forSale,
        forRent: forRent,
        status: document.getElementById("status").value,
        image: document.getElementById("imagePath").value.trim(),
        description: document.getElementById("description").value.trim()
    };
    sendData("manager/saveVehicle", car, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        if (result.ok) {
            resetVehicleForm();
        }
        showVehicles();
        window.scrollTo(0, 0);
    });
    return false;
}

function editVehicle(id) {
    const c = findById("ams_cars", id);
    document.getElementById("editId").value = c.id;
    document.getElementById("brand").value = c.brand;
    document.getElementById("model").value = c.model;
    document.getElementById("year").value = c.year;
    document.getElementById("category").value = c.category;
    document.getElementById("fuel").value = c.fuel;
    document.getElementById("automatic").checked = (c.transmission === "Automatic");
    document.getElementById("manual").checked = (c.transmission === "Manual");
    document.getElementById("seats").value = c.seats;
    document.getElementById("color").value = c.color;
    document.getElementById("mileage").value = c.mileage;
    document.getElementById("price").value = c.price;
    document.getElementById("rentRate").value = c.rentRate;
    document.getElementById("forSale").checked = c.forSale;
    document.getElementById("forRent").checked = c.forRent;
    document.getElementById("status").value = c.status;
    document.getElementById("description").value = c.description;
    document.getElementById("imagePath").value = c.image;

    document.getElementById("formTitle").innerHTML = "Edit Vehicle " + c.id;
    document.getElementById("saveButton").value = "Save Changes";
    window.scrollTo(0, 0);
}

function resetVehicleForm() {
    document.getElementById("vehicleForm").reset();
    document.getElementById("editId").value = "";
    document.getElementById("formTitle").innerHTML = "Add New Vehicle";
    document.getElementById("saveButton").value = "Add Vehicle";
}

function deleteVehicle(id) {
    const rentals = getData("ams_rentals");
    for (let i = 0; i < rentals.length; i++) {
        if (rentals[i].carId === id && (rentals[i].status === "Approved" || rentals[i].status === "Picked Up")) {
            alert("This car has an active booking (" + rentals[i].id + "). It cannot be deleted now.");
            return;
        }
    }
    if (confirm("Delete vehicle " + id + "?") === false) {
        return;
    }

    sendData("manager/deleteVehicle", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showVehicles();
    });
}

async function loadPurchasesPage() {
    manager = await checkLogin("manager");
    if (manager === null) {
        return;
    }
    showPurchases();
}

function showPurchases() {
    const filter = document.getElementById("statusFilter").value;
    const purchases = getData("ams_purchases");
    let html = "";
    for (let i = purchases.length - 1; i >= 0; i--) {
        const p = purchases[i];
        if (filter !== "all" && p.status !== filter) continue;

        let action = "-";
        if (p.status === "Pending") {
            action = '<button class="btn-green" onclick="approvePurchase(\'' + p.id + '\')">Approve</button> ' +
                '<button class="btn-red" onclick="rejectPurchase(\'' + p.id + '\')">Reject</button>';
        } else if (p.status === "Approved") {
            action = '<button class="btn-green" onclick="confirmSale(\'' + p.id + '\')">Confirm Sale</button> ' +
                '<button class="btn-red" onclick="rejectPurchase(\'' + p.id + '\')">Reject</button>';
        }

        html += "<tr>";
        html += "<td>" + p.id + "</td>";
        html += "<td>" + safe(p.carName) + "</td>";
        html += "<td>" + safe(p.customerName) + "</td>";
        html += "<td>" + money(p.price) + "</td>";
        html += "<td>" + safe(p.payment) + "</td>";
        html += "<td>" + safe(p.note) + "</td>";
        html += "<td>" + p.requestDate + "</td>";
        html += "<td>" + statusText(p.status) + (p.managerNote !== "" ? "<br><span class='note'>" + safe(p.managerNote) + "</span>" : "") + "</td>";
        html += "<td>" + action + "</td>";
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="9">No purchase requests found.</td></tr>';
    }
    document.getElementById("purchaseTable").innerHTML = html;
}

function approvePurchase(id) {
    const p = findById("ams_purchases", id);
    const car = findById("ams_cars", p.carId);
    if (car === null || car.status === "Sold") {
        showMessage("message", "This car is no longer available.", true);
        return;
    }
    sendData("manager/approvePurchase", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showPurchases();
    });
}

function rejectPurchase(id) {
    const reason = prompt("Reason for rejecting:");
    if (reason === null) {
        return;
    }
    sendData("manager/rejectPurchase", { id: id, reason: reason.trim() }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showPurchases();
    });
}

function confirmSale(id) {
    const p = findById("ams_purchases", id);
    const car = findById("ams_cars", p.carId);
    if (car === null) {
        showMessage("message", "This car was removed from the listings.", true);
        return;
    }
    if (car.status === "Rented") {
        showMessage("message", "This car is on rent now. Record the return first.", true);
        return;
    }
    if (confirm("Confirm sale of " + p.carName + " to " + p.customerName + "?") === false) {
        return;
    }

    sendData("manager/confirmSale", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showPurchases();
    });
}

async function loadRentalsPage() {
    manager = await checkLogin("manager");
    if (manager === null) {
        return;
    }
    showRentals();
}

function showRentals() {
    const filter = document.getElementById("statusFilter").value;
    const rentals = getData("ams_rentals");
    let html = "";
    for (let i = rentals.length - 1; i >= 0; i--) {
        const r = rentals[i];
        if (filter !== "all" && r.status !== filter) continue;

        let check = "-";
        let action = "-";
        if (r.status === "Pending") {
            const problem = rentalProblem(r);
            if (problem === "") {
                check = "<span class='s-approved'>Dates are free</span>";
                action = '<button class="btn-green" onclick="approveRental(\'' + r.id + '\')">Approve</button> ';
            } else {
                check = "<span class='s-rejected'>" + problem + "</span>";
                action = '<button disabled>Approve</button> ';
            }
            action += '<button class="btn-red" onclick="rejectRental(\'' + r.id + '\')">Reject</button>';
        }

        html += "<tr>";
        html += "<td>" + r.id + "</td>";
        html += "<td>" + safe(r.carName) + "</td>";
        html += "<td>" + safe(r.customerName) + "</td>";
        html += "<td>" + r.startDate + "</td>";
        html += "<td>" + r.endDate + "</td>";
        html += "<td>" + r.days + "</td>";
        html += "<td>" + money(r.estimatedCost) + "</td>";
        html += "<td>" + check + "</td>";
        html += "<td>" + statusText(r.status) + "</td>";
        html += "<td>" + action + "</td>";
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="10">No rental bookings found.</td></tr>';
    }
    document.getElementById("rentalTable").innerHTML = html;
}

function rentalProblem(rental) {
    const car = findById("ams_cars", rental.carId);
    if (car === null) {
        return "Car was removed";
    }
    if (car.status === "Sold" || car.status === "Unavailable") {
        return "Car is " + car.status.toLowerCase();
    }
    if (rental.startDate < todayDate()) {
        return "Start date has passed";
    }
    const clash = findClash(rental.carId, rental.startDate, rental.endDate, rental.id);
    if (clash !== null) {
        return "Overlaps " + clash.id + " (" + clash.startDate + " to " + clash.endDate + ")";
    }
    return "";
}

function approveRental(id) {
    const r = findById("ams_rentals", id);
    const problem = rentalProblem(r);
    if (problem !== "") {
        showMessage("message", "Cannot approve " + id + ": " + problem, true);
        showRentals();
        return;
    }
    sendData("manager/approveRental", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showRentals();
    });
}

function rejectRental(id) {
    if (confirm("Reject booking " + id + "?") === false) {
        return;
    }
    sendData("manager/rejectRental", { id: id }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showRentals();
    });
}

let returnCalc = null;

async function loadPickupReturnPage() {
    manager = await checkLogin("manager");
    if (manager === null) {
        return;
    }

    const settings = getSettings();
    document.getElementById("lateRule").innerHTML =
        "Late return: each late day is charged the daily rate plus a late fee of " + money(settings.lateFeePerDay) + ".";
    showPickupReturn();
}

function showPickupReturn() {
    const rentals = getData("ams_rentals");
    const today = todayDate();
    let pickupHtml = "";
    let returnHtml = "";
    let returnedHtml = "";

    for (let i = 0; i < rentals.length; i++) {
        const r = rentals[i];

        if (r.status === "Approved") {
            pickupHtml += "<tr>";
            pickupHtml += "<td>" + r.id + "</td>";
            pickupHtml += "<td>" + safe(r.carName) + "</td>";
            pickupHtml += "<td>" + safe(r.customerName) + "</td>";
            pickupHtml += "<td>" + r.startDate + "</td>";
            pickupHtml += "<td>" + r.endDate + "</td>";
            pickupHtml += '<td><input type="date" id="pick_' + r.id + '" class="small-input" value="' + today + '"></td>';
            pickupHtml += '<td><button class="btn-green" onclick="recordPickup(\'' + r.id + '\')">Record Pickup</button></td>';
            pickupHtml += "</tr>";
        }

        if (r.status === "Picked Up") {
            let due = r.endDate;
            if (r.endDate < today) {
                due += "<br><span class='s-rejected'>Overdue</span>";
            }
            returnHtml += "<tr>";
            returnHtml += "<td>" + r.id + "</td>";
            returnHtml += "<td>" + safe(r.carName) + "</td>";
            returnHtml += "<td>" + safe(r.customerName) + "</td>";
            returnHtml += "<td>" + r.pickupDate + "</td>";
            returnHtml += "<td>" + due + "</td>";
            returnHtml += '<td><input type="date" id="ret_' + r.id + '" class="small-input" value="' + today + '"></td>';
            returnHtml += '<td><button onclick="calculateReturn(\'' + r.id + '\')">Calculate Charge</button></td>';
            returnHtml += "</tr>";
        }

        if (r.status === "Returned") {
            returnedHtml += "<tr>";
            returnedHtml += "<td>" + r.id + "</td>";
            returnedHtml += "<td>" + safe(r.carName) + "</td>";
            returnedHtml += "<td>" + safe(r.customerName) + "</td>";
            returnedHtml += "<td>" + r.pickupDate + "</td>";
            returnedHtml += "<td>" + r.returnDate + "</td>";
            returnedHtml += "<td>" + r.lateDays + "</td>";
            returnedHtml += "<td>" + money(r.lateFee) + "</td>";
            returnedHtml += "<td>" + money(r.totalCharge) + "</td>";
            returnedHtml += "</tr>";
        }
    }

    if (pickupHtml === "") pickupHtml = '<tr><td colspan="7">No approved bookings waiting for pickup.</td></tr>';
    if (returnHtml === "") returnHtml = '<tr><td colspan="7">No cars on rent.</td></tr>';
    if (returnedHtml === "") returnedHtml = '<tr><td colspan="8">No returns recorded yet.</td></tr>';

    document.getElementById("pickupTable").innerHTML = pickupHtml;
    document.getElementById("returnTable").innerHTML = returnHtml;
    document.getElementById("returnedTable").innerHTML = returnedHtml;
}

function recordPickup(id) {
    const date = document.getElementById("pick_" + id).value;
    const r = findById("ams_rentals", id);

    if (date === "") {
        showMessage("message", "Please select the pickup date.", true);
        return;
    }
    if (date > r.endDate) {
        showMessage("message", "Pickup date cannot be after the booking end date (" + r.endDate + ").", true);
        return;
    }

    sendData("manager/recordPickup", { id: id, date: date }, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        showPickupReturn();
    });
}

function calculateReturn(id) {
    const r = findById("ams_rentals", id);
    const returnDate = document.getElementById("ret_" + id).value;
    const settings = getSettings();

    if (returnDate === "" || returnDate < r.pickupDate) {
        showMessage("message", "Return date cannot be before the pickup date (" + r.pickupDate + ").", true);
        return;
    }

    let lateDays = daysBetween(r.endDate, returnDate);
    if (lateDays < 0) lateDays = 0;

    const rentCharge = r.days * r.rate;
    const extraRent = lateDays * r.rate;
    const lateFee = lateDays * settings.lateFeePerDay;
    const total = rentCharge + extraRent + lateFee;

    returnCalc = { id: id, date: returnDate };

    let html = "";
    html += "<tr><th>Booking</th><td>" + r.id + " - " + safe(r.carName) + "</td></tr>";
    html += "<tr><th>Booked Days</th><td>" + r.days + " day(s) x " + money(r.rate) + " = " + money(rentCharge) + "</td></tr>";
    html += "<tr><th>Due Date / Returned</th><td>" + r.endDate + " / " + returnDate + "</td></tr>";
    html += "<tr><th>Late Days</th><td>" + lateDays + "</td></tr>";
    html += "<tr><th>Extra Rent</th><td>" + lateDays + " x " + money(r.rate) + " = " + money(extraRent) + "</td></tr>";
    html += "<tr><th>Late Fee</th><td>" + lateDays + " x " + money(settings.lateFeePerDay) + " = " + money(lateFee) + "</td></tr>";
    html += "<tr><th>Total Charge</th><td><b>" + money(total) + "</b></td></tr>";
    document.getElementById("chargeTable").innerHTML = html;
    document.getElementById("chargeBox").style.display = "block";
}

function confirmReturn() {
    if (returnCalc === null) {
        return;
    }

    sendData("manager/confirmReturn", returnCalc, function (result) {
        showMessage("message", safe(result.message), !result.ok);
        if (result.ok) {
            cancelReturn();
        }
        showPickupReturn();
    });
}

function cancelReturn() {
    returnCalc = null;
    document.getElementById("chargeBox").style.display = "none";
}
