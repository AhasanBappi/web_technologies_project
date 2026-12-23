<?php

class PageController
{
    public function show($page)
    {
        $file = __DIR__ . "/../views/" . $page . ".html";
        if (!preg_match('/^([a-z]+\/)?[a-z-]+$/D', $page) || !is_file($file)) {
            http_response_code(404);
            echo "<h1>Page not found</h1>";
            return;
        }

        $user = currentUser();
        $folder = strpos($page, "/") === false ? "" : explode("/", $page)[0];
        $root = $folder === "" ? "" : "../";

        if (($folder !== "" && ($user === null || $user["role"] !== $folder)) || ($page === "profile" && $user === null)) {
            header("Location: " . $root . ($user === null ? "login.html" : $user["role"] . "/dashboard.html"));
            return;
        }

        if ($page === "login" && $user !== null) {
            header("Location: " . $user["role"] . "/dashboard.html");
            return;
        }

        header("Content-Type: text/html; charset=utf-8");
        header("Cache-Control: no-store");
        readfile($file);
    }
}
