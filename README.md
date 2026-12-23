# Automobile Management System

HTML, CSS, JavaScript, PHP and MySQL (XAMPP).

## How to run

1. Copy the `webtech` folder into `C:\xampp\htdocs`.
2. Start **Apache** and **MySQL** in the XAMPP Control Panel.
3. Open `http://localhost/phpmyadmin` -> **Import** -> choose `database/ams.sql` -> **Go**.
   It creates the database `ams_db` with the demo data.
4. Open `http://localhost/webtech/`. The demo accounts are on the login page.

If your MySQL has another port or a password, change `config/database.php`.
Open the site through `http://localhost`, not by double-clicking the HTML files.

## Folders (MVC)

| Part | Folder | Work |
|---|---|---|
| Model | `models/` | SQL queries, one file for each kind of record |
| View | `views/`, `css/`, `js/` | the pages, their design and the form scripts |
| Controller | `controllers/` | checks the role and the values, then calls the models |
| Router | `index.php`, `.htaccess` | sends each address to its controller |
| Helpers | `helpers/`, `config/` | validation, login, JSON, database connection |

Example, a customer books a car:
`views/customer/car-details.html` -> `submitRental()` in `js/customer.js` (JS validation)
-> `sendData("customer/addRental")` (Ajax, JSON) -> `index.php` (CSRF check)
-> `CustomerController::addRental()` (role check, PHP validation)
-> `addRental()` in `models/rentalModel.php` (prepared SQL) -> JSON answer -> the page shows the message.

## Where each requirement is

| Requirement | Where |
|---|---|
| Basic web security | prepared statements in `config/database.php`, `password_hash()` in `models/userModel.php`, CSRF token in `helpers/auth.php`, `safe()` in `js/common.js` against XSS, blocked folders in `.htaccess` |
| UI (HTML/CSS) | `views/`, `css/style.css` |
| DB | `database/ams.sql` (14 tables with foreign keys), `models/` |
| Auth (session/cookie) | `helpers/auth.php`: session login, role check, "Remember me" cookie |
| MVC | `models/`, `views/`, `controllers/` |
| JS validation | `js/account.js`, `js/customer.js`, `js/manager.js`, `js/technician.js`, `js/admin.js` |
| PHP validation | `helpers/validation.php` and every controller |
| Ajax/JSON | `loadData()` and `sendData()` in `js/common.js`, `sendJson()` in `helpers/functions.php` |
