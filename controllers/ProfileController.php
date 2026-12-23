<?php

class ProfileController
{
    public function update()
    {
        $user = requireLogin();
        $name = inputText("name");
        $email = strtolower(inputText("email"));
        $phone = inputText("phone");
        $gender = inputText("gender");
        $dob = inputText("dob");
        $address = inputText("address", 255);

        $error = checkProfileFields($name, $email, $phone, $gender, $dob, $user["id"]);
        if ($error !== "") {
            sendError($error);
        }

        updateUserProfile($user["id"], $name, $email, $phone, $gender, $dob, $address);
        addLog(currentUser(), "Updated own profile");
        sendSuccess("Profile updated successfully.");
    }

    public function changePassword()
    {
        $user = requireLogin();
        $newPassword = inputPassword("newPassword");

        if (!password_verify(inputPassword("oldPassword"), getPasswordHash($user["id"]))) {
            sendError("Current password is wrong.");
        }
        $error = checkPassword($newPassword);
        if ($error !== "") {
            sendError($error);
        }
        if ($newPassword !== inputPassword("confirmPassword")) {
            sendError("New Password and Confirm Password do not match.");
        }

        updateUserPassword($user["id"], $newPassword);
        addLog($user, "Changed own password");
        sendSuccess("Password updated successfully.");
    }

    public function delete()
    {
        $user = requireLogin();

        if ($user["role"] === "admin" && countActiveAdmins() <= 1) {
            sendError("You are the only active Administrator. This account cannot be deleted.");
        }

        addLog($user, "Deleted own account (" . $user["email"] . ")");
        logoutSession();
        deleteUser($user["id"]);
        sendSuccess("Your account has been deleted.");
    }
}
