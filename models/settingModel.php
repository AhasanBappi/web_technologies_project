<?php

function getSettings()
{
    $rules = getRow(
        "SELECT cancel_before_days AS cancelBeforeDays, late_fee_per_day AS lateFeePerDay, max_rental_days AS maxRentalDays
         FROM rental_rules WHERE id = 1"
    );
    $rules["categories"] = array_column(getRows("SELECT name FROM categories ORDER BY id"), "name");
    $rules["serviceTypes"] = array_column(getRows("SELECT name FROM service_types ORDER BY id"), "name");
    return $rules;
}

function categoryExists($name)
{
    return getRow("SELECT id FROM categories WHERE name = ?", "s", [$name]) !== null;
}

function addCategory($name)
{
    insertRow("INSERT INTO categories (name) VALUES (?)", "s", [$name]);
}

function deleteCategory($name)
{
    runQuery("DELETE FROM categories WHERE name = ?", "s", [$name]);
}

function serviceTypeExists($name)
{
    return getRow("SELECT id FROM service_types WHERE name = ?", "s", [$name]) !== null;
}

function addServiceType($name)
{
    insertRow("INSERT INTO service_types (name) VALUES (?)", "s", [$name]);
}

function deleteServiceType($name)
{
    runQuery("DELETE FROM service_types WHERE name = ?", "s", [$name]);
}

function saveRentalRules($cancelDays, $lateFee, $maxDays)
{
    runQuery(
        "UPDATE rental_rules SET cancel_before_days = ?, late_fee_per_day = ?, max_rental_days = ? WHERE id = 1",
        "iii",
        [$cancelDays, $lateFee, $maxDays]
    );
}

function resetDatabase()
{
    $sql = file_get_contents(__DIR__ . "/../database/ams.sql");
    $sql = preg_replace('/^(CREATE DATABASE|USE) .*;\s*$/m', "", $sql);
    db()->multi_query($sql);
    while (db()->more_results()) {
        db()->next_result();
    }
}
