<?php

function getLogs()
{
    return getRows(
        "SELECT DATE_FORMAT(log_time, '%Y-%m-%d %H:%i') AS time, user_name AS user, role_name AS role, action
         FROM activity_log ORDER BY id DESC LIMIT 500"
    );
}

function addLog($user, $action)
{
    insertRow(
        "INSERT INTO activity_log (log_time, user_name, role_name, action) VALUES (?, ?, ?, ?)",
        "ssss",
        [date("Y-m-d H:i:s"), $user["name"], roleName($user["role"]), $action]
    );
}

function clearLogs()
{
    runQuery("DELETE FROM activity_log");
}
