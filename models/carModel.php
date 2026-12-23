<?php

const CAR_COLUMNS = "id, brand, model, year, category, fuel, transmission, seats, color, mileage, price,
    rent_rate AS rentRate, for_sale AS forSale, for_rent AS forRent, status, image, description";

function makeCar($row)
{
    $row["forSale"] = (bool) $row["forSale"];
    $row["forRent"] = (bool) $row["forRent"];
    return $row;
}

function getAllCars()
{
    return array_map("makeCar", getRows("SELECT " . CAR_COLUMNS . " FROM cars ORDER BY id"));
}

function findCar($id)
{
    $row = getRow("SELECT " . CAR_COLUMNS . " FROM cars WHERE id = ?", "i", [$id]);
    return $row === null ? null : makeCar($row);
}

function carName($car)
{
    return $car["brand"] . " " . $car["model"] . " (" . $car["year"] . ")";
}

function carValues($car)
{
    return [
        $car["brand"], $car["model"], $car["year"], $car["category"], $car["fuel"], $car["transmission"],
        $car["seats"], $car["color"], $car["mileage"], $car["price"], $car["rentRate"],
        (int) $car["forSale"], (int) $car["forRent"], $car["status"], $car["image"], $car["description"]
    ];
}

function addCar($car)
{
    return insertRow(
        "INSERT INTO cars (brand, model, year, category, fuel, transmission, seats, color, mileage, price, rent_rate, for_sale, for_rent, status, image, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "ssisssisiiiiisss",
        carValues($car)
    );
}

function updateCar($id, $car)
{
    $values = carValues($car);
    $values[] = $id;
    runQuery(
        "UPDATE cars SET brand = ?, model = ?, year = ?, category = ?, fuel = ?, transmission = ?, seats = ?, color = ?, mileage = ?,
         price = ?, rent_rate = ?, for_sale = ?, for_rent = ?, status = ?, image = ?, description = ? WHERE id = ?",
        "ssisssisiiiiisssi",
        $values
    );
}

function updateCarStatus($id, $status)
{
    runQuery("UPDATE cars SET status = ? WHERE id = ?", "si", [$status, $id]);
}

function markCarSold($id)
{
    runQuery("UPDATE cars SET status = 'Sold', for_sale = 0, for_rent = 0 WHERE id = ?", "i", [$id]);
}

function deleteCar($id)
{
    runQuery("DELETE FROM cars WHERE id = ?", "i", [$id]);
}
