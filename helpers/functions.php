<?php

function sendJson($answer, $code = 200)
{
    http_response_code($code);
    header("Content-Type: application/json; charset=utf-8");
    header("Cache-Control: no-store");
    echo json_encode($answer, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

function sendError($message, $code = 200)
{
    $answer = ["ok" => false, "message" => $message];
    if (currentUser() !== null) {
        $answer["data"] = getPageData(currentUser());
    }
    sendJson($answer, $code);
}

function sendSuccess($message, $extra = [])
{
    $answer = ["ok" => true, "message" => $message];
    if (currentUser() !== null) {
        $answer["data"] = getPageData(currentUser());
    }
    sendJson(array_merge($answer, $extra));
}

function inputData()
{
    static $data = null;
    if ($data === null) {
        $data = json_decode(file_get_contents("php://input"), true);
        if (!is_array($data)) {
            $data = [];
        }
    }
    return $data;
}

function inputText($name, $maxLength = 100)
{
    $value = inputData()[$name] ?? "";
    if (!is_string($value)) {
        return "";
    }
    $value = trim($value);
    if (mb_strlen($value) > $maxLength) {
        sendError("The text is too long. Maximum " . $maxLength . " characters are allowed.");
    }
    return $value;
}

function inputPassword($name)
{
    $value = inputData()[$name] ?? "";
    return is_string($value) ? $value : "";
}

function inputBool($name)
{
    return (inputData()[$name] ?? false) === true;
}

function inputNumber($name)
{
    return wholeNumber(inputData()[$name] ?? null);
}

function wholeNumber($value)
{
    if (!is_int($value) && !is_string($value)) {
        return null;
    }
    $number = filter_var($value, FILTER_VALIDATE_INT, ["options" => ["min_range" => 0, "max_range" => 1000000000]]);
    return $number === false ? null : $number;
}

function inputId($name, $prefix)
{
    $value = inputData()[$name] ?? "";
    if (is_string($value) && preg_match('/^' . $prefix . '([0-9]{1,9})$/', $value, $match)) {
        return (int) $match[1];
    }
    return 0;
}

function showId($prefix, $id)
{
    return $id === null ? "" : $prefix . $id;
}

function todayDate()
{
    return date("Y-m-d");
}

function nowTime()
{
    return date("Y-m-d H:i");
}

function daysBetween($dateA, $dateB)
{
    $days = (new DateTime($dateA))->diff(new DateTime($dateB));
    return (int) $days->format("%r%a");
}

function rentalDays($startDate, $endDate)
{
    return max(1, daysBetween($startDate, $endDate));
}

function money($amount)
{
    $text = (string) $amount;
    $last = substr($text, -3);
    $first = substr($text, 0, -3);
    if ($first !== "") {
        $first = preg_replace('/\B(?=(\d{2})+$)/', ",", $first) . ",";
    }
    return "Tk " . $first . $last;
}

function roleName($role)
{
    if ($role === "admin") return "Administrator";
    if ($role === "manager") return "Sales and Rental Manager";
    if ($role === "technician") return "Repair Technician";
    return "Customer";
}
