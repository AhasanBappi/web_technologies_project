<?php

function getAllHistory()
{
    return getRows(
        "SELECT id, repair_id AS repairId, reg_no AS regNo, brand, model, service_date AS date, work, parts, cost, recommendation
         FROM service_history ORDER BY id"
    );
}

function addHistory($repairId, $regNo, $brand, $model, $date, $work, $parts, $cost, $recommendation)
{
    return insertRow(
        "INSERT INTO service_history (repair_id, reg_no, brand, model, service_date, work, parts, cost, recommendation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "issssssis",
        [$repairId, $regNo, $brand, $model, $date, $work, $parts, $cost, $recommendation]
    );
}

function deleteHistory($id)
{
    runQuery("DELETE FROM service_history WHERE id = ?", "i", [$id]);
}
