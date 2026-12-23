<?php

const PURCHASE_COLUMNS = "id, car_id AS carId, car_name AS carName, price, customer_id AS customerId, customer_name AS customerName,
    payment, note, request_date AS requestDate, status, manager_note AS managerNote";

function getAllPurchases()
{
    return getRows("SELECT " . PURCHASE_COLUMNS . " FROM purchases ORDER BY id");
}

function getCustomerPurchases($customerId)
{
    return getRows("SELECT " . PURCHASE_COLUMNS . " FROM purchases WHERE customer_id = ? ORDER BY id", "i", [$customerId]);
}

function findPurchase($id)
{
    return getRow("SELECT " . PURCHASE_COLUMNS . " FROM purchases WHERE id = ?", "i", [$id]);
}

function findOpenPurchase($carId, $customerId)
{
    return getRow(
        "SELECT id FROM purchases WHERE car_id = ? AND customer_id = ? AND status IN ('Pending', 'Approved')",
        "ii",
        [$carId, $customerId]
    );
}

function addPurchase($car, $customer, $payment, $note)
{
    return insertRow(
        "INSERT INTO purchases (car_id, car_name, price, customer_id, customer_name, payment, note, request_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        "isiissss",
        [$car["id"], carName($car), $car["price"], $customer["id"], $customer["name"], $payment, $note, todayDate()]
    );
}

function updatePurchaseStatus($id, $status, $managerNote)
{
    runQuery("UPDATE purchases SET status = ?, manager_note = ? WHERE id = ?", "ssi", [$status, $managerNote, $id]);
}

function closeOtherPurchases($carId)
{
    runQuery(
        "UPDATE purchases SET status = 'Rejected', manager_note = 'Car sold to another customer.'
         WHERE car_id = ? AND status IN ('Pending', 'Approved')",
        "i",
        [$carId]
    );
}
