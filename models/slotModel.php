<?php

function makeSlot($row)
{
    $row["booked"] = $row["repairId"] !== null;
    return $row;
}

function getAllSlots()
{
    return array_map("makeSlot", getRows("SELECT id, slot_date AS date, slot_time AS time, repair_id AS repairId FROM slots ORDER BY id"));
}

function findSlot($id)
{
    $row = getRow("SELECT id, slot_date AS date, slot_time AS time, repair_id AS repairId FROM slots WHERE id = ?", "i", [$id]);
    return $row === null ? null : makeSlot($row);
}

function slotExists($date, $time)
{
    return getRow("SELECT id FROM slots WHERE slot_date = ? AND slot_time = ?", "ss", [$date, $time]) !== null;
}

function addSlot($date, $time)
{
    return insertRow("INSERT INTO slots (slot_date, slot_time) VALUES (?, ?)", "ss", [$date, $time]);
}

function bookSlot($id, $repairId)
{
    $stmt = runQuery("UPDATE slots SET repair_id = ? WHERE id = ? AND repair_id IS NULL", "ii", [$repairId, $id]);
    return $stmt->affected_rows === 1;
}

function deleteSlot($id)
{
    runQuery("DELETE FROM slots WHERE id = ?", "i", [$id]);
}
