<?php

function isValidEmail($email)
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function isValidPhone($phone)
{
    return preg_match('/^01[0-9]{9}$/D', $phone) === 1;
}

function isValidDate($date)
{
    if (!preg_match('/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/D', $date, $part)) {
        return false;
    }
    return checkdate((int) $part[2], (int) $part[3], (int) $part[1]);
}

function checkPassword($password)
{
    if (strlen($password) < 6) {
        return "Password must be at least 6 characters.";
    }
    if (strlen($password) > 72) {
        return "Password cannot be longer than 72 characters.";
    }
    if (!preg_match('/[A-Z]/', $password)) {
        return "Password must have at least one capital letter (A-Z).";
    }
    if (!preg_match('/[a-z]/', $password)) {
        return "Password must have at least one small letter (a-z).";
    }
    if (!preg_match('/[0-9]/', $password)) {
        return "Password must have at least one number (0-9).";
    }
    if (!preg_match('/[^A-Za-z0-9]/', $password)) {
        return "Password must have at least one special character (@, #, $, ! etc).";
    }
    return "";
}

function checkBasicFields($name, $email, $phone, $userId)
{
    if ($name === "") {
        return "Please enter your full name.";
    }
    if (mb_strlen($name) < 3) {
        return "Full name must be at least 3 characters.";
    }
    if ($email === "") {
        return "Please enter your email.";
    }
    if (!isValidEmail($email)) {
        return "Email is not valid.";
    }
    if (emailExists($email, $userId)) {
        return "This email is already registered.";
    }
    if (!isValidPhone($phone)) {
        return "Phone number must be 11 digits and start with 01.";
    }
    return "";
}

function checkProfileFields($name, $email, $phone, $gender, $dob, $userId)
{
    $error = checkBasicFields($name, $email, $phone, $userId);
    if ($error !== "") {
        return $error;
    }
    if (!in_array($gender, ["Male", "Female", "Other"], true)) {
        return "Please select your gender.";
    }
    if ($dob !== "") {
        if (!isValidDate($dob)) {
            return "Date of birth is not valid.";
        }
        if ($dob > todayDate()) {
            return "Date of birth cannot be in the future.";
        }
        if (daysBetween($dob, todayDate()) < 18 * 365) {
            return "You must be at least 18 years old.";
        }
    }
    return "";
}
