<?php

class AuthController
{
    public function login()
    {
        $email = strtolower(inputText("email"));
        $password = inputPassword("password");

        if ($email === "") {
            sendError("Please enter your email.");
        }
        if ($password === "") {
            sendError("Please enter your password.");
        }

        $login = findLogin($email);
        if ($login === null || !password_verify($password, $login["password"])) {
            sendError("Wrong email or password.");
        }
        if ($login["status"] !== "Active") {
            sendError("Your account is inactive. Please contact the Administrator.");
        }

        loginSession($login["id"]);
        if (inputBool("remember")) {
            rememberUser($login["id"]);
        }
        addLog(currentUser(), "Logged in");
        sendJson(["ok" => true, "message" => "", "role" => $login["role"]]);
    }

    public function logout()
    {
        $user = currentUser();
        if ($user !== null) {
            addLog($user, "Logged out");
        }
        logoutSession();
        sendSuccess("");
    }

    public function register()
    {
        $name = inputText("name");
        $email = strtolower(inputText("email"));
        $phone = inputText("phone");
        $gender = inputText("gender");
        $dob = inputText("dob");
        $address = inputText("address", 255);
        $password = inputPassword("password");

        $error = checkProfileFields($name, $email, $phone, $gender, $dob, 0);
        if ($error === "") {
            $error = checkPassword($password);
        }
        if ($error === "" && $password !== inputPassword("confirmPassword")) {
            $error = "Password and Confirm Password do not match.";
        }
        if ($error === "" && !inputBool("terms")) {
            $error = "You must agree to the Terms and Conditions.";
        }
        if ($error !== "") {
            sendError($error);
        }

        addUser($name, $email, $phone, $gender, $dob, $address, $password, "customer");
        sendSuccess("Registration successful! Please log in.");
    }
}
