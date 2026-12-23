<?php

const REMEMBER_COOKIE = "ams_remember";
const REMEMBER_DAYS = 30;

function isHttps()
{
    return !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
}

function startSession()
{
    session_name("ams_session");
    session_set_cookie_params([
        "lifetime" => 0,
        "path" => "/",
        "secure" => isHttps(),
        "httponly" => true,
        "samesite" => "Lax"
    ]);
    ini_set("session.use_strict_mode", "1");
    session_start();

    if (!isset($_SESSION["csrf"])) {
        $_SESSION["csrf"] = bin2hex(random_bytes(32));
    }
    if (!isset($_SESSION["user_id"])) {
        loginWithCookie();
    }
}

function currentUser()
{
    if (!isset($_SESSION["user_id"])) {
        return null;
    }
    $user = findUser($_SESSION["user_id"]);
    if ($user === null || $user["status"] !== "Active") {
        return null;
    }
    return $user;
}

function requireRole($role)
{
    $user = requireLogin();
    if ($user["role"] !== $role) {
        sendJson(["ok" => false, "message" => "You are not allowed to do this."], 403);
    }
    return $user;
}

function requireLogin()
{
    $user = currentUser();
    if ($user === null) {
        sendJson(["ok" => false, "message" => "Please log in first."], 401);
    }
    return $user;
}

function loginSession($userId)
{
    session_regenerate_id(true);
    $_SESSION["user_id"] = $userId;
}

function logoutSession()
{
    forgetCookie();
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION["csrf"] = bin2hex(random_bytes(32));
}

function checkCsrf()
{
    $token = $_SERVER["HTTP_X_CSRF_TOKEN"] ?? "";
    if (!hash_equals($_SESSION["csrf"], $token)) {
        sendJson(["ok" => false, "message" => "The page is too old. Please refresh it and try again."], 403);
    }
}

function setRememberCookie($value, $expires)
{
    setcookie(REMEMBER_COOKIE, $value, [
        "expires" => $expires,
        "path" => "/",
        "secure" => isHttps(),
        "httponly" => true,
        "samesite" => "Lax"
    ]);
}

function rememberUser($userId)
{
    $token = bin2hex(random_bytes(32));
    $expires = time() + REMEMBER_DAYS * 24 * 60 * 60;
    addRememberToken($userId, hash("sha256", $token), date("Y-m-d H:i:s", $expires));
    setRememberCookie($token, $expires);
}

function loginWithCookie()
{
    $token = $_COOKIE[REMEMBER_COOKIE] ?? "";
    if (!is_string($token) || $token === "") {
        return;
    }
    $userId = findRememberToken(hash("sha256", $token));
    if ($userId === null) {
        setRememberCookie("", time() - 3600);
        return;
    }
    loginSession($userId);
}

function forgetCookie()
{
    $token = $_COOKIE[REMEMBER_COOKIE] ?? "";
    if (is_string($token) && $token !== "") {
        deleteRememberToken(hash("sha256", $token));
        setRememberCookie("", time() - 3600);
    }
}
