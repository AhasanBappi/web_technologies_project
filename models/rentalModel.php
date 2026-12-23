<?php

const RENTAL_COLUMNS = "id, car_id AS carId, car_name AS carName, customer_id AS customerId, customer_name AS customerName,
    start_date AS startDate, end_date AS endDate, days, rate, estimated_cost AS estimatedCost, request_date AS requestDate, status,
    pickup_date AS pickupDate, return_date AS returnDate, late_days AS lateDays, late_fee AS lateFee, total_charge AS totalCharge";

function makeRental($row)
{
    $row["pickupDate"] = $row["pickupDate"] ?? "";
    $row["returnDate"] = $row["returnDate"] ?? "";
    return $row;
}

function getAllRentals()
{
    return array_map("makeRental", getRows("SELECT " . RENTAL_COLUMNS . " FROM rentals ORDER BY id"));
}

function getCustomerRentals($customerId)
{
    return array_map("makeRental", getRows("SELECT " . RENTAL_COLUMNS . " FROM rentals WHERE customer_id = ? ORDER BY id", "i", [$customerId]));
}

function getBookedDates($exceptCustomerId)
{
    return getRows(
        "SELECT id, car_id AS carId, start_date AS startDate, end_date AS endDate, status FROM rentals
         WHERE status IN ('Approved', 'Picked Up') AND (customer_id IS NULL OR customer_id <> ?) ORDER BY id",
        "i",
        [$exceptCustomerId]
    );
}

function findRental($id)
{
    $row = getRow("SELECT " . RENTAL_COLUMNS . " FROM rentals WHERE id = ?", "i", [$id]);
    return $row === null ? null : makeRental($row);
}

function findClash($carId, $startDate, $endDate, $exceptId)
{
    return getRow(
        "SELECT id, start_date AS startDate, end_date AS endDate FROM rentals
         WHERE car_id = ? AND id <> ? AND status IN ('Approved', 'Picked Up') AND start_date <= ? AND end_date >= ? LIMIT 1",
        "iiss",
        [$carId, $exceptId, $endDate, $startDate]
    );
}

function findActiveRental($carId)
{
    return getRow("SELECT id FROM rentals WHERE car_id = ? AND status IN ('Approved', 'Picked Up') LIMIT 1", "i", [$carId]);
}

function addRental($car, $customer, $startDate, $endDate, $days)
{
    return insertRow(
        "INSERT INTO rentals (car_id, car_name, customer_id, customer_name, start_date, end_date, days, rate, estimated_cost, request_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "isisssiiis",
        [$car["id"], carName($car), $customer["id"], $customer["name"], $startDate, $endDate, $days, $car["rentRate"], $days * $car["rentRate"], todayDate()]
    );
}

function updateRentalStatus($id, $status)
{
    runQuery("UPDATE rentals SET status = ? WHERE id = ?", "si", [$status, $id]);
}

function saveRentalPickup($id, $date)
{
    runQuery("UPDATE rentals SET status = 'Picked Up', pickup_date = ? WHERE id = ?", "si", [$date, $id]);
}

function saveRentalReturn($id, $date, $lateDays, $lateFee, $total)
{
    runQuery(
        "UPDATE rentals SET status = 'Returned', return_date = ?, late_days = ?, late_fee = ?, total_charge = ? WHERE id = ?",
        "siiii",
        [$date, $lateDays, $lateFee, $total, $id]
    );
}

function closeCarRentals($carId)
{
    runQuery("UPDATE rentals SET status = 'Rejected' WHERE car_id = ? AND status IN ('Pending', 'Approved')", "i", [$carId]);
}
