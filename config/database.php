<?php

const DB_HOST = "127.0.0.1";
const DB_PORT = 3306;
const DB_USER = "root";
const DB_PASS = "";
const DB_NAME = "ams_db";

date_default_timezone_set("Asia/Dhaka");

function db()
{
    static $conn = null;
    if ($conn === null) {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME, DB_PORT);
        $conn->set_charset("utf8mb4");
        $conn->query("SET time_zone = '+06:00'");
    }
    return $conn;
}

function runQuery($sql, $types = "", $values = [])
{
    $stmt = db()->prepare($sql);
    if ($types !== "") {
        $stmt->bind_param($types, ...$values);
    }
    $stmt->execute();
    return $stmt;
}

function getRows($sql, $types = "", $values = [])
{
    return runQuery($sql, $types, $values)->get_result()->fetch_all(MYSQLI_ASSOC);
}

function getRow($sql, $types = "", $values = [])
{
    return runQuery($sql, $types, $values)->get_result()->fetch_assoc();
}

function insertRow($sql, $types, $values)
{
    runQuery($sql, $types, $values);
    return db()->insert_id;
}
