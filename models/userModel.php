<?php

const USER_COLUMNS = "id, name, email, phone, gender, dob, address, role, status, joined";

function makeUser($row)
{
    $row["dob"] = $row["dob"] ?? "";
    return $row;
}

function getAllUsers()
{
    return array_map("makeUser", getRows("SELECT " . USER_COLUMNS . " FROM users ORDER BY id"));
}

function findUser($id)
{
    $row = getRow("SELECT " . USER_COLUMNS . " FROM users WHERE id = ?", "i", [$id]);
    return $row === null ? null : makeUser($row);
}

function findLogin($email)
{
    return getRow("SELECT id, status, role, password FROM users WHERE email = ?", "s", [$email]);
}

function getPasswordHash($id)
{
    return getRow("SELECT password FROM users WHERE id = ?", "i", [$id])["password"];
}

function emailExists($email, $exceptId)
{
    return getRow("SELECT id FROM users WHERE email = ? AND id <> ?", "si", [$email, $exceptId]) !== null;
}

function addUser($name, $email, $phone, $gender, $dob, $address, $password, $role)
{
    return insertRow(
        "INSERT INTO users (name, email, phone, gender, dob, address, password, role, joined) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "sssssssss",
        [$name, $email, $phone, $gender, $dob === "" ? null : $dob, $address, password_hash($password, PASSWORD_DEFAULT), $role, todayDate()]
    );
}

function updateUserProfile($id, $name, $email, $phone, $gender, $dob, $address)
{
    runQuery(
        "UPDATE users SET name = ?, email = ?, phone = ?, gender = ?, dob = ?, address = ? WHERE id = ?",
        "ssssssi",
        [$name, $email, $phone, $gender, $dob === "" ? null : $dob, $address, $id]
    );
}

function updateUserPassword($id, $password)
{
    runQuery("UPDATE users SET password = ? WHERE id = ?", "si", [password_hash($password, PASSWORD_DEFAULT), $id]);
    runQuery("DELETE FROM remember_tokens WHERE user_id = ?", "i", [$id]);
}

function updateUserRole($id, $role)
{
    runQuery("UPDATE users SET role = ? WHERE id = ?", "si", [$role, $id]);
}

function updateUserStatus($id, $status)
{
    runQuery("UPDATE users SET status = ? WHERE id = ?", "si", [$status, $id]);
}

function deleteUser($id)
{
    runQuery("DELETE FROM users WHERE id = ?", "i", [$id]);
}

function countActiveAdmins()
{
    return getRow("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND status = 'Active'")["total"];
}

function addRememberToken($userId, $hash, $expires)
{
    runQuery("DELETE FROM remember_tokens WHERE expires < ?", "s", [date("Y-m-d H:i:s")]);
    runQuery("INSERT INTO remember_tokens (user_id, token_hash, expires) VALUES (?, ?, ?)", "iss", [$userId, $hash, $expires]);
}

function findRememberToken($hash)
{
    $row = getRow("SELECT user_id FROM remember_tokens WHERE token_hash = ? AND expires > ?", "ss", [$hash, date("Y-m-d H:i:s")]);
    return $row === null ? null : $row["user_id"];
}

function deleteRememberToken($hash)
{
    runQuery("DELETE FROM remember_tokens WHERE token_hash = ?", "s", [$hash]);
}
