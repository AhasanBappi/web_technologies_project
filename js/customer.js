let customer = null;

function myList(key) {
    const list = getData(key);
    const mine = [];
    for (let i = 0; i < list.length; i++) {
        if (list[i].customerId === customer.id) {
            mine.push(list[i]);
        }
    }
    return mine;
}

async function loadCustomerDashboard() {
    customer = await checkLogin("customer");
    if (customer === null) {
        return;
    }

    const cars = getData("ams_cars");
    let available = 0;
    for (let i = 0; i < cars.length; i++) {
        if (cars[i].status === "Available") available++;
    }

    const purchases = myList("ams_purchases");
    const rentals = myList("ams_rentals");
    const repairs = myList("ams_repairs");

    document.getElementById("availableCars").innerHTML = available;
    document.getElementById("myPurchases").innerHTML = purchases.length;
    document.getElementById("myRentals").innerHTML = rentals.length;
    document.getElementById("myRepairs").innerHTML = repairs.length;

    let html = "";
    for (let i = purchases.length - 1; i >= 0; i--) {
        const p = purchases[i];
        html += "<tr><td>Purchase</td><td>" + p.id + "</td><td>" + safe(p.carName) + " - " + money(p.price) + "</td><td>" + statusText(p.status) + "</td></tr>";
    }
    for (let i = rentals.length - 1; i >= 0; i--) {
        const r = rentals[i];
        html += "<tr><td>Rental</td><td>" + r.id + "</td><td>" + safe(r.carName) + " (" + r.startDate + " to " + r.endDate + ")</td><td>" + statusText(r.status) + "</td></tr>";
    }
    for (let i = repairs.length - 1; i >= 0; i--) {
        const j = repairs[i];
        let lastNote = "";
        if (j.notes.length > 0) {
            lastNote = "<br><span class='note'>Latest note: " + safe(j.notes[j.notes.length - 1].text) + "</span>";
        }
        html += "<tr><td>Repair</td><td>" + j.id + "</td><td>" + safe(j.brand + " " + j.model) + " - " + safe(j.serviceType) + lastNote + "</td><td>" + statusText(j.status) + "</td></tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="4">You have no requests yet. <a href="cars.html">Browse cars</a> to get started.</td></tr>';
    }
    document.getElementById("updatesTable").innerHTML = html;
}

async function loadCarsPage() {
    customer = await checkLogin("customer");
    if (customer === null) {
        return;
    }

    const cars = getData("ams_cars");
    const brands = [];
    for (let i = 0; i < cars.length; i++) {
        if (brands.indexOf(cars[i].brand) === -1) {
            brands.push(cars[i].brand);
        }
    }
    brands.sort();
    const brandSelect = document.getElementById("brand");
    for (let i = 0; i < brands.length; i++) {
        brandSelect.innerHTML += '<option value="' + safe(brands[i]) + '">' + safe(brands[i]) + "</option>";
    }

    const categories = getSettings().categories;
    const categorySelect = document.getElementById("category");
    for (let i = 0; i < categories.length; i++) {
        categorySelect.innerHTML += '<option value="' + safe(categories[i]) + '">' + safe(categories[i]) + "</option>";
    }

    showCars();
}

function showCars() {
    const brand = document.getElementById("brand").value;
    const model = document.getElementById("model").value.trim().toLowerCase();
    const category = document.getElementById("category").value;
    const minPrice = getNumber("minPrice");
    const maxPrice = getNumber("maxPrice");
    const availability = document.getElementById("availability").value;

    const cars = getData("ams_cars");
    let html = "";
    let count = 0;

    for (let i = 0; i < cars.length; i++) {
        const car = cars[i];

        if (car.status === "Sold" || car.status === "Unavailable") continue;
        if (car.forSale === false && car.forRent === false) continue;
        if (brand !== "all" && car.brand !== brand) continue;
        if (model !== "" && car.model.toLowerCase().indexOf(model) === -1) continue;
        if (category !== "all" && car.category !== category) continue;
        if (isNaN(minPrice) === false && car.price < minPrice) continue;
        if (isNaN(maxPrice) === false && car.price > maxPrice) continue;
        if (availability === "sale" && car.forSale === false) continue;
        if (availability === "rent" && car.forRent === false) continue;

        count++;
        html += '<article class="car-card">';
        html += carImageTag(car, "car-img");
        html += "<h3>" + safe(car.brand + " " + car.model) + " (" + car.year + ")</h3>";
        html += "<p>" + safe(car.category) + " | " + safe(car.fuel) + " | " + safe(car.transmission) + "</p>";
        if (car.forSale) {
            html += "<p><b>Sale Price:</b> " + money(car.price) + "</p>";
        }
        if (car.forRent) {
            html += "<p><b>Rent:</b> " + money(car.rentRate) + " / day</p>";
        }
        html += "<p><b>Status:</b> " + statusText(car.status) + "</p>";
        html += '<a href="car-details.html?id=' + car.id + '" class="btn">View Details</a>';
        html += "</article>";
    }

    if (count === 0) {
        html = "<p>No cars match your search.</p>";
    }
    document.getElementById("resultCount").innerHTML = count + " car(s) found";
    document.getElementById("carList").innerHTML = html;
}

function clearFilters() {
    document.getElementById("brand").value = "all";
    document.getElementById("model").value = "";
    document.getElementById("category").value = "all";
    document.getElementById("minPrice").value = "";
    document.getElementById("maxPrice").value = "";
    document.getElementById("availability").value = "all";
    showCars();
}

let selectedCar = null;

async function loadCarDetails() {
    customer = await checkLogin("customer");
    if (customer === null) {
        return;
    }

    const id = new URLSearchParams(window.location.search).get("id");
    selectedCar = findById("ams_cars", id);

    if (selectedCar === null) {
        document.getElementById("carTitle").innerHTML = "Car not found";
        document.getElementById("purchaseBox").style.display = "none";
        document.getElementById("rentalBox").style.display = "none";
        return;
    }

    const car = selectedCar;
    document.getElementById("carTitle").innerHTML = safe(car.brand + " " + car.model) + " (" + car.year + ")";
    document.getElementById("carImage").innerHTML = carImageTag(car, "big-img");

    let html = "";
    html += "<tr><th>Car ID</th><td>" + car.id + "</td></tr>";
    html += "<tr><th>Brand</th><td>" + safe(car.brand) + "</td></tr>";
    html += "<tr><th>Model</th><td>" + safe(car.model) + "</td></tr>";
    html += "<tr><th>Year</th><td>" + car.year + "</td></tr>";
    html += "<tr><th>Category</th><td>" + safe(car.category) + "</td></tr>";
    html += "<tr><th>Fuel</th><td>" + safe(car.fuel) + "</td></tr>";
    html += "<tr><th>Transmission</th><td>" + safe(car.transmission) + "</td></tr>";
    html += "<tr><th>Seats</th><td>" + car.seats + "</td></tr>";
    html += "<tr><th>Color</th><td>" + safe(car.color) + "</td></tr>";
    html += "<tr><th>Mileage</th><td>" + Number(car.mileage).toLocaleString("en-IN") + " km</td></tr>";
    html += "<tr><th>Sale Price</th><td>" + (car.forSale ? money(car.price) : "Not for sale") + "</td></tr>";
    html += "<tr><th>Rent per Day</th><td>" + (car.forRent ? money(car.rentRate) : "Not for rent") + "</td></tr>";
    html += "<tr><th>Status</th><td>" + statusText(car.status) + "</td></tr>";
    html += "<tr><th>Description</th><td>" + safe(car.description) + "</td></tr>";
    document.getElementById("specTable").innerHTML = html;

    if (car.forSale === false || car.status === "Sold") {
        document.getElementById("purchaseBox").style.display = "none";
    }
    if (car.forRent === false || car.status === "Sold") {
        document.getElementById("rentalBox").style.display = "none";
    }

    const settings = getSettings();
    document.getElementById("startDate").min = todayDate();
    document.getElementById("endDate").min = todayDate();
    document.getElementById("rentalRules").innerHTML =
        "Maximum " + settings.maxRentalDays + " days per booking. " +
        "Cancel at least " + settings.cancelBeforeDays + " day(s) before the start date. " +
        "Late return: daily rate + " + money(settings.lateFeePerDay) + " fee for each late day.";

    showBookedDates();
}

function showBookedDates() {
    const rentals = getData("ams_rentals");
    let html = "";
    for (let i = 0; i < rentals.length; i++) {
        const r = rentals[i];
        if (r.carId === selectedCar.id && (r.status === "Approved" || r.status === "Picked Up")) {
            html += "<tr><td>" + r.startDate + "</td><td>" + r.endDate + "</td><td>" + statusText(r.status) + "</td></tr>";
        }
    }
    if (html === "") {
        html = '<tr><td colspan="3">No confirmed bookings. All dates are free.</td></tr>';
    }
    document.getElementById("bookedTable").innerHTML = html;
}

function showRentalCost() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    const costBox = document.getElementById("rentalCost");

    if (start === "" || end === "") {
        costBox.innerHTML = "Select dates";
        return;
    }
    if (end < start) {
        costBox.innerHTML = "End date must be after start date";
        return;
    }
    const days = rentalDays(start, end);
    costBox.innerHTML = days + " day(s) x " + money(selectedCar.rentRate) + " = <b>" + money(days * selectedCar.rentRate) + "</b>";
}

function submitPurchase() {
    const car = findById("ams_cars", selectedCar.id);
    if (car.status === "Sold") {
        showMessage("purchaseMessage", "Sorry, this car is already sold.", true);
        return false;
    }

    const purchases = getData("ams_purchases");
    for (let i = 0; i < purchases.length; i++) {
        const p = purchases[i];
        if (p.carId === car.id && p.customerId === customer.id && (p.status === "Pending" || p.status === "Approved")) {
            showMessage("purchaseMessage", "You already have an open request (" + p.id + ") for this car.", true);
            return false;
        }
    }

    const values = {
        carId: car.id,
        payment: document.getElementById("payment").value,
        note: document.getElementById("purchaseNote").value.trim()
    };
    sendData("customer/addPurchase", values, function (result) {
        if (result.ok === false) {
            showMessage("purchaseMessage", safe(result.message), true);
            return;
        }
        document.getElementById("purchaseNote").value = "";
        showMessage("purchaseMessage", safe(result.message) + " <a href='my-requests.html'>Track it here</a>.", false);
    });
    return false;
}

function submitRental() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    const settings = getSettings();

    if (start === "" || end === "") {
        showMessage("rentalMessage", "Please select start and end dates.", true);
        return false;
    }
    if (start < todayDate()) {
        showMessage("rentalMessage", "Start date cannot be in the past.", true);
        return false;
    }
    if (end < start) {
        showMessage("rentalMessage", "End date must be after the start date.", true);
        return false;
    }
    const days = rentalDays(start, end);
    if (days > settings.maxRentalDays) {
        showMessage("rentalMessage", "You can rent for maximum " + settings.maxRentalDays + " days.", true);
        return false;
    }

    const clash = findClash(selectedCar.id, start, end, "");
    if (clash !== null) {
        showMessage("rentalMessage", "This car is already booked from " + clash.startDate + " to " + clash.endDate + ". Please choose other dates.", true);
        return false;
    }

    const values = { carId: selectedCar.id, startDate: start, endDate: end };
    sendData("customer/addRental", values, function (result) {
        if (result.ok === false) {
            showMessage("rentalMessage", safe(result.message), true);
            showBookedDates();
            return;
        }
        showMessage("rentalMessage", safe(result.message) + " <a href='my-requests.html'>Track it here</a>.", false);
    });
    return false;
}

async function loadMyRequestsPage() {
    customer = await checkLogin("customer");
    if (customer === null) {
        return;
    }

    const settings = getSettings();
    document.getElementById("cancelRule").innerHTML =
        "You can cancel a Pending or Approved booking at least " + settings.cancelBeforeDays + " day(s) before the start date.";

    showMyPurchases();
    showMyRentals();
}

function showMyPurchases() {
    const list = myList("ams_purchases");
    let html = "";
    for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        html += "<tr>";
        html += "<td>" + p.id + "</td>";
        html += "<td>" + safe(p.carName) + "</td>";
        html += "<td>" + money(p.price) + "</td>";
        html += "<td>" + safe(p.payment) + "</td>";
        html += "<td>" + p.requestDate + "</td>";
        html += "<td>" + statusText(p.status) + "</td>";
        html += "<td>" + safe(p.managerNote) + "</td>";
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="7">No purchase requests yet.</td></tr>';
    }
    document.getElementById("purchaseTable").innerHTML = html;
}

function canCancel(rental) {
    if (rental.status !== "Pending" && rental.status !== "Approved") {
        return false;
    }
    const daysLeft = daysBetween(todayDate(), rental.startDate);
    return daysLeft >= getSettings().cancelBeforeDays;
}

function showMyRentals() {
    const list = myList("ams_rentals");
    let html = "";
    for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i];
        let action = "-";
        if (canCancel(r)) {
            action = '<button class="btn-red" onclick="cancelRental(\'' + r.id + '\')">Cancel</button>';
        }
        let finalCharge = "-";
        if (r.status === "Returned") {
            finalCharge = money(r.totalCharge);
            if (r.lateDays > 0) {
                finalCharge += "<br><span class='note'>" + r.lateDays + " late day(s)</span>";
            }
        }
        html += "<tr>";
        html += "<td>" + r.id + "</td>";
        html += "<td>" + safe(r.carName) + "</td>";
        html += "<td>" + r.startDate + "</td>";
        html += "<td>" + r.endDate + "</td>";
        html += "<td>" + r.days + "</td>";
        html += "<td>" + money(r.estimatedCost) + "</td>";
        html += "<td>" + statusText(r.status) + "</td>";
        html += "<td>" + finalCharge + "</td>";
        html += "<td>" + action + "</td>";
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="9">No rental bookings yet.</td></tr>';
    }
    document.getElementById("rentalTable").innerHTML = html;
}

function cancelRental(id) {
    const rental = findById("ams_rentals", id);
    if (canCancel(rental) === false) {
        showMessage("rentalMessage", "This booking can no longer be cancelled.", true);
        return;
    }
    if (confirm("Cancel booking " + id + "?") === false) {
        return;
    }

    sendData("customer/cancelRental", { id: id }, function (result) {
        showMessage("rentalMessage", safe(result.message), !result.ok);
        showMyRentals();
    });
}

async function loadRepairPage() {
    customer = await checkLogin("customer");
    if (customer === null) {
        return;
    }

    const types = getSettings().serviceTypes;
    let html = '<option value="">-- Select Service Type --</option>';
    for (let i = 0; i < types.length; i++) {
        html += '<option value="' + safe(types[i]) + '">' + safe(types[i]) + "</option>";
    }
    document.getElementById("serviceType").innerHTML = html;
    document.getElementById("preferredDate").min = todayDate();

    showMyRepairs();
}

function bookRepair() {
    const brand = document.getElementById("vehicleBrand").value.trim();
    const model = document.getElementById("vehicleModel").value.trim();
    const year = getInteger("vehicleYear");
    const regNo = document.getElementById("regNo").value.trim().toUpperCase();
    const serviceType = document.getElementById("serviceType").value;
    const problem = document.getElementById("problem").value.trim();
    const preferredDate = document.getElementById("preferredDate").value;
    const thisYear = new Date().getFullYear();

    if (brand === "") {
        showMessage("message", "Please enter the vehicle brand.", true);
        return false;
    }

    if (model === "") {
        showMessage("message", "Please enter the vehicle model.", true);
        return false;
    }

    if (isNaN(year) || year < 1980 || year > thisYear + 1) {
        showMessage("message", "Please enter a model year between 1980 and " + (thisYear + 1) + ".", true);
        return false;
    }

    if (regNo.length < 5) {
        showMessage("message", "Please enter a valid registration number.", true);
        return false;
    }

    if (serviceType === "") {
        showMessage("message", "Please select a service type.", true);
        return false;
    }

    if (problem.length < 10) {
        showMessage("message", "Please describe the problem (at least 10 characters).", true);
        return false;
    }

    if (preferredDate === "") {
        showMessage("message", "Please select your preferred date.", true);
        return false;
    }

    if (preferredDate < todayDate()) {
        showMessage("message", "Preferred date cannot be in the past.", true);
        return false;
    }

    const values = {
        brand: brand,
        model: model,
        year: year,
        regNo: regNo,
        serviceType: serviceType,
        problem: problem,
        preferredDate: preferredDate
    };
    sendData("customer/addRepair", values, function (result) {
        if (result.ok) {
            document.getElementById("vehicleBrand").value = "";
            document.getElementById("vehicleModel").value = "";
            document.getElementById("vehicleYear").value = "";
            document.getElementById("regNo").value = "";
            document.getElementById("problem").value = "";
            document.getElementById("preferredDate").value = "";
        }
        showMessage("message", safe(result.message), !result.ok);
        showMyRepairs();
    });
    return false;
}

function showMyRepairs() {
    const list = myList("ams_repairs");
    let html = "";
    for (let i = list.length - 1; i >= 0; i--) {
        const j = list[i];
        html += "<tr>";
        html += "<td>" + j.id + "</td>";
        html += "<td>" + safe(j.brand + " " + j.model) + "<br><span class='note'>" + safe(j.regNo) + "</span></td>";
        html += "<td>" + safe(j.serviceType) + "</td>";
        html += "<td>" + (j.slot !== "" ? j.slot : "Preferred: " + j.preferredDate) + "</td>";
        html += "<td>" + (j.estimate > 0 ? money(j.estimate) : "Not ready") + "</td>";
        html += "<td>" + statusText(j.status) + "</td>";
        html += '<td><button onclick="viewRepair(\'' + j.id + '\')">View</button></td>';
        html += "</tr>";
    }
    if (html === "") {
        html = '<tr><td colspan="7">No repair requests yet.</td></tr>';
    }
    document.getElementById("repairTable").innerHTML = html;
}

function viewRepair(id) {
    const j = findById("ams_repairs", id);
    let html = "<h3>Repair " + j.id + " - " + safe(j.brand + " " + j.model) + "</h3>";

    html += '<div class="table-wrapper"><table class="info-table">';
    html += "<caption>Details of repair " + j.id + "</caption>";
    html += "<tbody>";
    html += "<tr><th>Registration No.</th><td>" + safe(j.regNo) + "</td></tr>";
    html += "<tr><th>Service Type</th><td>" + safe(j.serviceType) + "</td></tr>";
    html += "<tr><th>Reported Problem</th><td>" + safe(j.problem) + "</td></tr>";
    html += "<tr><th>Appointment</th><td>" + (j.slot !== "" ? j.slot : "Not scheduled yet") + "</td></tr>";
    html += "<tr><th>Status</th><td>" + statusText(j.status) + "</td></tr>";
    html += "<tr><th>Diagnosis</th><td>" + (j.diagnosis !== "" ? safe(j.diagnosis) : "Not done yet") + "</td></tr>";
    html += "</tbody></table></div>";

    html += "<h4>Estimate</h4>";
    if (j.estimate > 0) {
        html += '<div class="table-wrapper"><table>';
        html += "<caption>Parts and labor charges</caption>";
        html += "<thead><tr><th>Item</th><th>Cost</th></tr></thead>";
        html += "<tbody>";
        for (let i = 0; i < j.parts.length; i++) {
            html += "<tr><td>" + safe(j.parts[i].name) + "</td><td>" + money(j.parts[i].cost) + "</td></tr>";
        }
        html += "<tr><td>Labor charge</td><td>" + money(j.labor) + "</td></tr>";
        html += "</tbody>";
        html += "<tfoot><tr><th>Total</th><th>" + money(j.estimate) + "</th></tr></tfoot>";
        html += "</table></div>";
    } else {
        html += "<p>The technician has not prepared the estimate yet.</p>";
    }

    html += "<h4>Notes from Technician</h4>";
    if (j.notes.length === 0) {
        html += "<p>No notes yet.</p>";
    } else {
        html += '<div class="table-wrapper"><table>';
        html += "<caption>Progress notes, oldest first</caption>";
        html += "<thead><tr><th>Date</th><th>Status</th><th>Note</th></tr></thead>";
        html += "<tbody>";
        for (let i = 0; i < j.notes.length; i++) {
            html += "<tr><td>" + j.notes[i].date + "</td><td>" + statusText(j.notes[i].status) + "</td><td>" + safe(j.notes[i].text) + "</td></tr>";
        }
        html += "</tbody></table></div>";
    }

    const box = document.getElementById("repairDetails");
    box.innerHTML = html;
    box.style.display = "block";
    box.scrollIntoView();
}
