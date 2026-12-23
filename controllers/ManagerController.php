<?php

class ManagerController
{
    public function saveVehicle()
    {
        $manager = requireRole("manager");
        $isNew = inputText("id") === "";
        $id = inputId("id", "C");
        if (!$isNew && findCar($id) === null) {
            sendError("This vehicle was not found.");
        }

        $car = [
            "brand" => inputText("brand", 50),
            "model" => inputText("model", 50),
            "year" => inputNumber("year"),
            "category" => inputText("category", 50),
            "fuel" => inputText("fuel", 20),
            "transmission" => inputText("transmission", 20),
            "seats" => inputNumber("seats"),
            "color" => inputText("color", 50),
            "mileage" => inputNumber("mileage"),
            "price" => inputNumber("price"),
            "rentRate" => inputNumber("rentRate"),
            "forSale" => inputBool("forSale"),
            "forRent" => inputBool("forRent"),
            "status" => inputText("status", 20),
            "image" => inputText("image", 255),
            "description" => inputText("description", 1000)
        ];
        if ($car["image"] === "") {
            $fileName = preg_replace('/[^a-z0-9]+/', "-", strtolower($car["brand"] . "-" . $car["model"]));
            $car["image"] = "images/cars/" . trim($fileName, "-") . ".jpg";
        }

        $error = $this->checkVehicle($car);
        if ($error !== "") {
            sendError($error);
        }

        if ($isNew) {
            $id = addCar($car);
            addLog($manager, "Added vehicle listing C" . $id . " " . $car["brand"] . " " . $car["model"]);
            sendSuccess("Vehicle C" . $id . " added.");
        }
        updateCar($id, $car);
        addLog($manager, "Edited vehicle listing C" . $id . " " . $car["brand"] . " " . $car["model"]);
        sendSuccess("Vehicle C" . $id . " updated.");
    }

    private function checkVehicle($car)
    {
        $lastYear = (int) date("Y") + 1;
        if ($car["brand"] === "") {
            return "Please enter the brand.";
        }
        if ($car["model"] === "") {
            return "Please enter the model.";
        }
        if ($car["year"] === null || $car["year"] < 1980 || $car["year"] > $lastYear) {
            return "Year must be between 1980 and " . $lastYear . ".";
        }
        if (!in_array($car["category"], getSettings()["categories"], true)) {
            return "Please select a category.";
        }
        if (!in_array($car["fuel"], ["Petrol", "Diesel", "Octane", "CNG", "Hybrid", "Electric"], true)) {
            return "Please select the fuel.";
        }
        if (!in_array($car["transmission"], ["Automatic", "Manual"], true)) {
            return "Please select the transmission.";
        }
        if ($car["seats"] === null || $car["seats"] < 2 || $car["seats"] > 15) {
            return "Seats must be between 2 and 15.";
        }
        if ($car["color"] === "") {
            return "Please enter the color.";
        }
        if ($car["mileage"] === null) {
            return "Please enter a valid mileage.";
        }
        if ($car["price"] === null || ($car["forSale"] && $car["price"] === 0)) {
            return "Please enter a valid sale price.";
        }
        if ($car["rentRate"] === null || ($car["forRent"] && $car["rentRate"] === 0)) {
            return "Please enter a valid rent per day.";
        }
        if (!in_array($car["status"], ["Available", "Rented", "Sold", "Unavailable"], true)) {
            return "Please select the status.";
        }
        if (!preg_match('/^images\/[A-Za-z0-9 _\/-]+\.(jpg|jpeg|png|gif|webp|svg)$/iD', $car["image"])) {
            return "Picture path must be like images/cars/toyota-corolla.jpg.";
        }
        return "";
    }

    public function deleteVehicle()
    {
        $manager = requireRole("manager");
        $car = findCar(inputId("id", "C"));
        if ($car === null) {
            sendError("This vehicle was not found.");
        }
        $active = findActiveRental($car["id"]);
        if ($active !== null) {
            sendError("This car has an active booking (R" . $active["id"] . "). It cannot be deleted now.");
        }

        deleteCar($car["id"]);
        addLog($manager, "Removed vehicle listing C" . $car["id"] . " " . $car["brand"] . " " . $car["model"]);
        sendSuccess("Vehicle C" . $car["id"] . " removed.");
    }

    private function getPurchase($allowed)
    {
        $purchase = findPurchase(inputId("id", "P"));
        if ($purchase === null || !in_array($purchase["status"], $allowed, true)) {
            sendError("This purchase request cannot be changed now.");
        }
        return $purchase;
    }

    public function approvePurchase()
    {
        $manager = requireRole("manager");
        $purchase = $this->getPurchase(["Pending"]);
        $car = findCar($purchase["carId"]);
        if ($car === null || $car["status"] === "Sold") {
            sendError("This car is no longer available.");
        }

        updatePurchaseStatus($purchase["id"], "Approved", "Approved. Please visit the showroom to complete the payment.");
        addLog($manager, "Approved purchase request P" . $purchase["id"] . " (" . $purchase["carName"] . ")");
        sendSuccess("Purchase request P" . $purchase["id"] . " approved.");
    }

    public function rejectPurchase()
    {
        $manager = requireRole("manager");
        $reason = inputText("reason", 500);
        $purchase = $this->getPurchase(["Pending", "Approved"]);

        updatePurchaseStatus($purchase["id"], "Rejected", $reason !== "" ? $reason : "Request rejected.");
        addLog($manager, "Rejected purchase request P" . $purchase["id"] . " (" . $purchase["carName"] . ")");
        sendSuccess("Purchase request P" . $purchase["id"] . " rejected.");
    }

    public function confirmSale()
    {
        $manager = requireRole("manager");
        $purchase = $this->getPurchase(["Approved"]);
        $car = findCar($purchase["carId"]);
        if ($car === null) {
            sendError("This car was removed from the listings.");
        }
        if ($car["status"] === "Rented") {
            sendError("This car is on rent now. Record the return first.");
        }
        if ($car["status"] === "Sold") {
            sendError("This car is no longer available.");
        }

        db()->begin_transaction();
        updatePurchaseStatus($purchase["id"], "Completed", "Purchase confirmed on " . todayDate() . ".");
        markCarSold($car["id"]);
        closeOtherPurchases($car["id"]);
        closeCarRentals($car["id"]);
        addLog($manager, "Confirmed sale P" . $purchase["id"] . ": " . $purchase["carName"] . " sold to " . $purchase["customerName"] . " for " . money($purchase["price"]));
        db()->commit();
        sendSuccess("Sale confirmed. " . $purchase["carName"] . " is now marked as Sold.");
    }

    private function getRental($status)
    {
        $rental = findRental(inputId("id", "R"));
        if ($rental === null || $rental["status"] !== $status) {
            sendError("This booking cannot be changed now.");
        }
        return $rental;
    }

    private function rentalProblem($rental)
    {
        $car = findCar($rental["carId"]);
        if ($car === null) {
            return "Car was removed";
        }
        if ($car["status"] === "Sold" || $car["status"] === "Unavailable") {
            return "Car is " . strtolower($car["status"]);
        }
        if ($rental["startDate"] < todayDate()) {
            return "Start date has passed";
        }
        $clash = findClash($rental["carId"], $rental["startDate"], $rental["endDate"], $rental["id"]);
        if ($clash !== null) {
            return "Overlaps R" . $clash["id"] . " (" . $clash["startDate"] . " to " . $clash["endDate"] . ")";
        }
        return "";
    }

    public function approveRental()
    {
        $manager = requireRole("manager");
        $rental = $this->getRental("Pending");
        $problem = $this->rentalProblem($rental);
        if ($problem !== "") {
            sendError("Cannot approve R" . $rental["id"] . ": " . $problem);
        }

        updateRentalStatus($rental["id"], "Approved");
        addLog($manager, "Approved rental booking R" . $rental["id"] . " (" . $rental["carName"] . ", " . $rental["startDate"] . " to " . $rental["endDate"] . ")");
        sendSuccess("Rental booking R" . $rental["id"] . " approved.");
    }

    public function rejectRental()
    {
        $manager = requireRole("manager");
        $rental = $this->getRental("Pending");

        updateRentalStatus($rental["id"], "Rejected");
        addLog($manager, "Rejected rental booking R" . $rental["id"] . " (" . $rental["carName"] . ")");
        sendSuccess("Rental booking R" . $rental["id"] . " rejected.");
    }

    public function recordPickup()
    {
        $manager = requireRole("manager");
        $date = inputText("date");
        $rental = $this->getRental("Approved");
        if (!isValidDate($date)) {
            sendError("Please select the pickup date.");
        }
        if ($date > $rental["endDate"]) {
            sendError("Pickup date cannot be after the booking end date (" . $rental["endDate"] . ").");
        }

        db()->begin_transaction();
        saveRentalPickup($rental["id"], $date);
        updateCarStatus($rental["carId"], "Rented");
        addLog($manager, "Recorded pickup of " . $rental["carName"] . " for booking R" . $rental["id"]);
        db()->commit();
        sendSuccess("Pickup recorded for R" . $rental["id"] . ". The car is now marked as Rented.");
    }

    public function confirmReturn()
    {
        $manager = requireRole("manager");
        $date = inputText("date");
        $rental = $this->getRental("Picked Up");
        if (!isValidDate($date) || $date < $rental["pickupDate"]) {
            sendError("Return date cannot be before the pickup date (" . $rental["pickupDate"] . ").");
        }

        $lateDays = max(0, daysBetween($rental["endDate"], $date));
        $lateFee = $lateDays * getSettings()["lateFeePerDay"];
        $total = ($rental["days"] + $lateDays) * $rental["rate"] + $lateFee;

        db()->begin_transaction();
        saveRentalReturn($rental["id"], $date, $lateDays, $lateFee, $total);
        $car = findCar($rental["carId"]);
        if ($car !== null && $car["status"] === "Rented") {
            updateCarStatus($car["id"], "Available");
        }
        addLog($manager, "Recorded return of " . $rental["carName"] . " for booking R" . $rental["id"] . " (total " . money($total) . ")");
        db()->commit();
        sendSuccess("Return recorded for R" . $rental["id"] . ". Total charge: " . money($total));
    }
}
