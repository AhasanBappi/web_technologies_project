<?php

class AdminController
{
    public function addStaff()
    {
        $admin = requireRole("admin");
        $name = inputText("name");
        $email = strtolower(inputText("email"));
        $phone = inputText("phone");
        $role = inputText("role");
        $password = inputPassword("password");

        $error = checkBasicFields($name, $email, $phone, 0);
        if ($error === "" && !in_array($role, ["manager", "technician", "admin"], true)) {
            $error = "Please select the role.";
        }
        if ($error === "") {
            $error = checkPassword($password);
        }
        if ($error !== "") {
            sendError($error);
        }

        addUser($name, $email, $phone, "", "", "", $password, $role);
        addLog($admin, "Added staff account " . $name . " as " . roleName($role));
        sendSuccess("Staff account added.");
    }

    private function getOtherUser($admin)
    {
        $user = findUser(inputId("id", "U"));
        if ($user === null || $user["id"] === $admin["id"]) {
            sendError("This account cannot be changed.");
        }
        return $user;
    }

    public function changeRole()
    {
        $admin = requireRole("admin");
        $user = $this->getOtherUser($admin);
        $role = inputText("role");
        if (!in_array($role, ["admin", "customer", "technician", "manager"], true)) {
            sendError("Please select the role.");
        }

        updateUserRole($user["id"], $role);
        addLog($admin, "Changed role of " . $user["name"] . " to " . roleName($role));
        sendSuccess("Role changed.");
    }

    public function toggleStatus()
    {
        $admin = requireRole("admin");
        $user = $this->getOtherUser($admin);
        $status = $user["status"] === "Active" ? "Inactive" : "Active";

        updateUserStatus($user["id"], $status);
        addLog($admin, "Changed status of " . $user["name"] . " to " . $status);
        sendSuccess("Status changed.");
    }

    public function addCategory()
    {
        $admin = requireRole("admin");
        $name = inputText("name", 50);
        if ($name === "") {
            sendError("Please enter a category name.");
        }
        if (categoryExists($name)) {
            sendError("This category already exists.");
        }

        addCategory($name);
        addLog($admin, "Added vehicle category " . $name);
        sendSuccess("Category added.");
    }

    public function removeCategory()
    {
        $admin = requireRole("admin");
        $name = inputText("name", 50);
        deleteCategory($name);
        addLog($admin, "Removed vehicle category " . $name);
        sendSuccess("Category removed.");
    }

    public function addServiceType()
    {
        $admin = requireRole("admin");
        $name = inputText("name", 50);
        if ($name === "") {
            sendError("Please enter a service type.");
        }
        if (serviceTypeExists($name)) {
            sendError("This service type already exists.");
        }

        addServiceType($name);
        addLog($admin, "Added repair service type " . $name);
        sendSuccess("Service type added.");
    }

    public function removeServiceType()
    {
        $admin = requireRole("admin");
        $name = inputText("name", 50);
        deleteServiceType($name);
        addLog($admin, "Removed repair service type " . $name);
        sendSuccess("Service type removed.");
    }

    public function saveRules()
    {
        $admin = requireRole("admin");
        $cancelDays = inputNumber("cancelBeforeDays");
        $lateFee = inputNumber("lateFeePerDay");
        $maxDays = inputNumber("maxRentalDays");
        if ($cancelDays === null || $lateFee === null || $maxDays === null || $maxDays < 1) {
            sendError("Please enter valid numbers.");
        }

        saveRentalRules($cancelDays, $lateFee, $maxDays);
        addLog($admin, "Updated rental rules (cancel " . $cancelDays . " day(s) before, late fee " . money($lateFee) . "/day, max " . $maxDays . " days)");
        sendSuccess("Rental rules saved.");
    }

    public function resetDemoData()
    {
        requireRole("admin");
        logoutSession();
        resetDatabase();
        sendSuccess("Demo data has been reset. Please log in again.");
    }

    public function clearLog()
    {
        $admin = requireRole("admin");
        clearLogs();
        addLog($admin, "Cleared the activity log");
        sendSuccess("Activity log cleared.");
    }
}
