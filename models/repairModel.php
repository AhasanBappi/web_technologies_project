<?php

const REPAIR_SELECT = "SELECT r.id, r.customer_id AS customerId, r.customer_name AS customerName, r.phone, r.brand, r.model, r.year,
    r.reg_no AS regNo, r.service_type AS serviceType, r.problem, r.preferred_date AS preferredDate, r.request_date AS requestDate,
    r.status, r.diagnosis, r.labor, r.estimate, s.id AS slotId, CONCAT(s.slot_date, ' ', s.slot_time) AS slot
    FROM repairs r LEFT JOIN slots s ON s.repair_id = r.id";

function makeRepair($row)
{
    $row["slot"] = $row["slot"] ?? "";
    $row["parts"] = getRows("SELECT name, cost FROM repair_parts WHERE repair_id = ? ORDER BY id", "i", [$row["id"]]);
    $row["notes"] = getRows(
        "SELECT DATE_FORMAT(note_time, '%Y-%m-%d %H:%i') AS date, status, note AS text FROM repair_notes WHERE repair_id = ? ORDER BY id",
        "i",
        [$row["id"]]
    );
    return $row;
}

function getAllRepairs()
{
    return array_map("makeRepair", getRows(REPAIR_SELECT . " ORDER BY r.id"));
}

function getCustomerRepairs($customerId)
{
    return array_map("makeRepair", getRows(REPAIR_SELECT . " WHERE r.customer_id = ? ORDER BY r.id", "i", [$customerId]));
}

function findRepair($id)
{
    $row = getRow(REPAIR_SELECT . " WHERE r.id = ?", "i", [$id]);
    return $row === null ? null : makeRepair($row);
}

function addRepair($customer, $brand, $model, $year, $regNo, $serviceType, $problem, $preferredDate)
{
    return insertRow(
        "INSERT INTO repairs (customer_id, customer_name, phone, brand, model, year, reg_no, service_type, problem, preferred_date, request_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "issssisssss",
        [$customer["id"], $customer["name"], $customer["phone"], $brand, $model, $year, $regNo, $serviceType, $problem, $preferredDate, todayDate()]
    );
}

function updateRepairStatus($id, $status)
{
    runQuery("UPDATE repairs SET status = ? WHERE id = ?", "si", [$status, $id]);
}

function saveRepairEstimate($id, $diagnosis, $parts, $labor, $estimate)
{
    runQuery("UPDATE repairs SET diagnosis = ?, labor = ?, estimate = ? WHERE id = ?", "siii", [$diagnosis, $labor, $estimate, $id]);
    runQuery("DELETE FROM repair_parts WHERE repair_id = ?", "i", [$id]);
    foreach ($parts as $part) {
        insertRow("INSERT INTO repair_parts (repair_id, name, cost) VALUES (?, ?, ?)", "isi", [$id, $part["name"], $part["cost"]]);
    }
}

function addRepairNote($id, $status, $text)
{
    insertRow("INSERT INTO repair_notes (repair_id, note_time, status, note) VALUES (?, ?, ?, ?)", "isss", [$id, nowTime(), $status, $text]);
}
