<?php

class CustomerController
{
    public function addPurchase()
    {
        $customer = requireRole("customer");
        $payment = inputText("payment");
        $note = inputText("note", 500);
        $car = findCar(inputId("carId", "C"));

        if ($car === null) {
            sendError("This car was not found.");
        }
        if ($car["status"] === "Sold") {
            sendError("Sorry, this car is already sold.");
        }
        if (!$car["forSale"]) {
            sendError("This car is not for sale.");
        }
        if (!in_array($payment, ["Cash", "Bank Transfer", "Bank Loan", "Installment"], true)) {
            sendError("Please select a payment method.");
        }
        $open = findOpenPurchase($car["id"], $customer["id"]);
        if ($open !== null) {
            sendError("You already have an open request (P" . $open["id"] . ") for this car.");
        }

        $id = addPurchase($car, $customer, $payment, $note);
        addLog($customer, "Sent purchase request P" . $id . " for " . carName($car));
        sendSuccess("Purchase request P" . $id . " sent.");
    }

    public function addRental()
    {
        $customer = requireRole("customer");
        $start = inputText("startDate");
        $end = inputText("endDate");
        $car = findCar(inputId("carId", "C"));

        if ($car === null) {
            sendError("This car was not found.");
        }
        if (!$car["forRent"] || $car["status"] === "Sold" || $car["status"] === "Unavailable") {
            sendError("This car is not available for rent.");
        }
        if (!isValidDate($start) || !isValidDate($end)) {
            sendError("Please select start and end dates.");
        }
        if ($start < todayDate()) {
            sendError("Start date cannot be in the past.");
        }
        if ($end < $start) {
            sendError("End date must be after the start date.");
        }

        $days = rentalDays($start, $end);
        $maxDays = getSettings()["maxRentalDays"];
        if ($days > $maxDays) {
            sendError("You can rent for maximum " . $maxDays . " days.");
        }
        $clash = findClash($car["id"], $start, $end, 0);
        if ($clash !== null) {
            sendError("This car is already booked from " . $clash["startDate"] . " to " . $clash["endDate"] . ". Please choose other dates.");
        }

        $id = addRental($car, $customer, $start, $end, $days);
        addLog($customer, "Sent rental booking R" . $id . " for " . carName($car) . " (" . $start . " to " . $end . ")");
        sendSuccess("Rental booking R" . $id . " sent for approval.");
    }

    public function cancelRental()
    {
        $customer = requireRole("customer");
        $rental = findRental(inputId("id", "R"));

        if ($rental === null || $rental["customerId"] !== $customer["id"]) {
            sendError("This booking was not found.");
        }
        $daysLeft = daysBetween(todayDate(), $rental["startDate"]);
        if (!in_array($rental["status"], ["Pending", "Approved"], true) || $daysLeft < getSettings()["cancelBeforeDays"]) {
            sendError("This booking can no longer be cancelled.");
        }

        updateRentalStatus($rental["id"], "Cancelled");
        addLog($customer, "Cancelled rental booking R" . $rental["id"]);
        sendSuccess("Booking R" . $rental["id"] . " has been cancelled.");
    }

    public function addRepair()
    {
        $customer = requireRole("customer");
        $brand = inputText("brand", 50);
        $model = inputText("model", 50);
        $year = inputNumber("year");
        $regNo = mb_strtoupper(inputText("regNo", 50));
        $serviceType = inputText("serviceType", 50);
        $problem = inputText("problem", 1000);
        $preferredDate = inputText("preferredDate");
        $lastYear = (int) date("Y") + 1;

        if ($brand === "") {
            sendError("Please enter the vehicle brand.");
        }
        if ($model === "") {
            sendError("Please enter the vehicle model.");
        }
        if ($year === null || $year < 1980 || $year > $lastYear) {
            sendError("Please enter a model year between 1980 and " . $lastYear . ".");
        }
        if (mb_strlen($regNo) < 5) {
            sendError("Please enter a valid registration number.");
        }
        if (!in_array($serviceType, getSettings()["serviceTypes"], true)) {
            sendError("Please select a service type.");
        }
        if (mb_strlen($problem) < 10) {
            sendError("Please describe the problem (at least 10 characters).");
        }
        if (!isValidDate($preferredDate)) {
            sendError("Please select your preferred date.");
        }
        if ($preferredDate < todayDate()) {
            sendError("Preferred date cannot be in the past.");
        }

        $id = addRepair($customer, $brand, $model, $year, $regNo, $serviceType, $problem, $preferredDate);
        addLog($customer, "Booked repair request J" . $id . " for " . $brand . " " . $model);
        sendSuccess("Repair request J" . $id . " sent. The technician will schedule your appointment.");
    }
}
