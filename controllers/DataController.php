<?php

class DataController
{
    public function show()
    {
        $user = currentUser();
        sendJson([
            "ok" => true,
            "message" => "",
            "csrf" => $_SESSION["csrf"],
            "data" => $user === null ? null : getPageData($user)
        ]);
    }
}

function getPageData($user)
{
    $data = [
        "ams_current_user" => "U" . $user["id"],
        "ams_users" => [$user],
        "ams_cars" => [],
        "ams_purchases" => [],
        "ams_rentals" => [],
        "ams_repairs" => [],
        "ams_slots" => [],
        "ams_history" => [],
        "ams_log" => [],
        "ams_settings" => getSettings()
    ];

    if ($user["role"] === "customer") {
        $data["ams_cars"] = getAllCars();
        $data["ams_purchases"] = getCustomerPurchases($user["id"]);
        $data["ams_rentals"] = array_merge(getCustomerRentals($user["id"]), getBookedDates($user["id"]));
        $data["ams_repairs"] = getCustomerRepairs($user["id"]);
    }

    if ($user["role"] === "manager") {
        $data["ams_cars"] = getAllCars();
        $data["ams_purchases"] = getAllPurchases();
        $data["ams_rentals"] = getAllRentals();
    }

    if ($user["role"] === "technician") {
        $data["ams_repairs"] = getAllRepairs();
        $data["ams_slots"] = getAllSlots();
        $data["ams_history"] = getAllHistory();
    }

    if ($user["role"] === "admin") {
        $data["ams_users"] = getAllUsers();
        $data["ams_cars"] = getAllCars();
        $data["ams_purchases"] = getAllPurchases();
        $data["ams_rentals"] = getAllRentals();
        $data["ams_repairs"] = getAllRepairs();
        $data["ams_log"] = getLogs();
    }

    return addIdLetters($data);
}

function addIdLetters($data)
{
    $letters = [
        "ams_users" => ["id" => "U"],
        "ams_cars" => ["id" => "C"],
        "ams_purchases" => ["id" => "P", "carId" => "C", "customerId" => "U"],
        "ams_rentals" => ["id" => "R", "carId" => "C", "customerId" => "U"],
        "ams_repairs" => ["id" => "J", "customerId" => "U", "slotId" => "S"],
        "ams_slots" => ["id" => "S", "repairId" => "J"],
        "ams_history" => ["id" => "H", "repairId" => "J"]
    ];
    foreach ($letters as $key => $columns) {
        foreach ($data[$key] as $i => $row) {
            foreach ($columns as $column => $letter) {
                if (array_key_exists($column, $row)) {
                    $data[$key][$i][$column] = showId($letter, $row[$column]);
                }
            }
        }
    }
    return $data;
}
