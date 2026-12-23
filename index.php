<?php

require "config/database.php";
require "helpers/functions.php";
require "helpers/validation.php";
require "helpers/auth.php";

foreach (glob(__DIR__ . "/models/*.php") as $file) {
    require $file;
}
foreach (glob(__DIR__ . "/controllers/*.php") as $file) {
    require $file;
}

ini_set("display_errors", "0");
header("X-Content-Type-Options: nosniff");
header("X-Frame-Options: SAMEORIGIN");
header("Referrer-Policy: same-origin");

const CONTROLLERS = [
    "auth" => "AuthController",
    "profile" => "ProfileController",
    "customer" => "CustomerController",
    "manager" => "ManagerController",
    "technician" => "TechnicianController",
    "admin" => "AdminController"
];

$isApi = isset($_GET["api"]);

try {
    startSession();

    if ($isApi) {
        runApi((string) $_GET["api"]);
    } else {
        (new PageController())->show((string) ($_GET["page"] ?? "index"));
    }
} catch (Throwable $e) {
    error_log($e);
    $message = "Something went wrong on the server. Please try again.";
    if ($e instanceof mysqli_sql_exception && in_array($e->getCode(), [1045, 1049, 1146, 2002], true)) {
        $message = "Cannot use the database. Start MySQL, import database/ams.sql and check config/database.php.";
    }
    if ($isApi) {
        sendJson(["ok" => false, "message" => $message], 500);
    }
    http_response_code(500);
    echo "<h1>Automobile Management System</h1><p>" . $message . "</p>";
}

function runApi($api)
{
    if ($api === "data") {
        (new DataController())->show();
    }

    $parts = explode("/", $api);
    $class = CONTROLLERS[$parts[0]] ?? "";
    $action = $parts[1] ?? "";
    if ($class === "" || !in_array($action, get_class_methods($class), true)) {
        sendJson(["ok" => false, "message" => "This action does not exist."], 404);
    }
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        sendJson(["ok" => false, "message" => "Only POST is allowed."], 405);
    }
    checkCsrf();
    (new $class())->$action();
}
