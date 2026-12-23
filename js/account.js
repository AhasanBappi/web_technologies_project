function loginUser() {
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    const errorBox = document.getElementById("error");
    errorBox.innerHTML = "";

    if (email === "") {
        errorBox.innerHTML = "Please enter your email.";
        return false;
    }

    if (password === "") {
        errorBox.innerHTML = "Please enter your password.";
        return false;
    }

    const values = {
        email: email,
        password: password,
        remember: document.getElementById("remember").checked
    };
    sendData("auth/login", values, function (result) {
        if (result.ok === false) {
            errorBox.innerHTML = safe(result.message);
            return;
        }
        window.location.href = result.role + "/dashboard.html";
    });
    return false;
}

function getGender() {
    if (document.getElementById("male").checked === true) {
        return "Male";
    }
    if (document.getElementById("female").checked === true) {
        return "Female";
    }
    if (document.getElementById("other").checked === true) {
        return "Other";
    }
    return "";
}

function setGender(value) {
    document.getElementById("male").checked = (value === "Male");
    document.getElementById("female").checked = (value === "Female");
    document.getElementById("other").checked = (value === "Other");
}

function checkProfileFields(name, email, phone, gender, dob, userId) {
    if (name === "") {
        return "Please enter your full name.";
    }

    if (name.length < 3) {
        return "Full name must be at least 3 characters.";
    }

    if (email === "") {
        return "Please enter your email.";
    }

    if (isValidEmail(email) === false) {
        return "Email is not valid (it needs @ and .).";
    }

    if (emailExists(email, userId) === true) {
        return "This email is already registered.";
    }

    if (phone === "") {
        return "Please enter your phone number.";
    }

    if (isValidPhone(phone) === false) {
        return "Phone number must be 11 digits and start with 01.";
    }

    if (gender === "") {
        return "Please select your gender.";
    }

    if (dob !== "" && dob > todayDate()) {
        return "Date of birth cannot be in the future.";
    }

    if (dob !== "" && daysBetween(dob, todayDate()) < 18 * 365) {
        return "You must be at least 18 years old.";
    }

    return "";
}

function registerUser() {
    const name = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const phone = document.getElementById("phone").value.trim();
    const gender = getGender();
    const dob = document.getElementById("dob").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const address = document.getElementById("address").value.trim();
    const terms = document.getElementById("terms").checked;

    const errorBox = document.getElementById("error");
    errorBox.innerHTML = "";

    let error = checkProfileFields(name, email, phone, gender, dob, "");
    if (error !== "") {
        errorBox.innerHTML = error;
        return false;
    }

    error = checkPassword(password);
    if (error !== "") {
        errorBox.innerHTML = error;
        return false;
    }

    if (password !== confirmPassword) {
        errorBox.innerHTML = "Password and Confirm Password do not match.";
        return false;
    }

    if (terms === false) {
        errorBox.innerHTML = "You must agree to the Terms and Conditions.";
        return false;
    }

    const values = {
        name: name,
        email: email,
        phone: phone,
        gender: gender,
        dob: dob,
        address: address,
        password: password,
        confirmPassword: confirmPassword,
        terms: terms
    };
    sendData("auth/register", values, function (result) {
        if (result.ok === false) {
            errorBox.innerHTML = safe(result.message);
            return;
        }
        alert(result.message);
        window.location.href = "login.html";
    });
    return false;
}

let profileUser = null;

async function loadProfilePage() {
    await loadData();
    profileUser = getCurrentUser();
    if (profileUser === null) {
        alert("Please log in first.");
        window.location.href = "login.html";
        return;
    }
    document.getElementById("userName").innerHTML = safe(profileUser.name);
    document.getElementById("userRole").innerHTML = roleName(profileUser.role);
    document.getElementById("dashboardLink").href = profileUser.role + "/dashboard.html";

    showProfile();

    document.getElementById("fullname").value = profileUser.name;
    document.getElementById("email").value = profileUser.email;
    document.getElementById("phone").value = profileUser.phone;
    setGender(profileUser.gender);
    document.getElementById("dob").value = profileUser.dob;
    document.getElementById("address").value = profileUser.address;
}

function showProfile() {
    const u = profileUser;
    let html = "";
    html += "<tr><th>User ID</th><td>" + u.id + "</td></tr>";
    html += "<tr><th>Full Name</th><td>" + safe(u.name) + "</td></tr>";
    html += "<tr><th>Email</th><td>" + safe(u.email) + "</td></tr>";
    html += "<tr><th>Phone</th><td>" + safe(u.phone) + "</td></tr>";
    html += "<tr><th>Gender</th><td>" + safe(u.gender) + "</td></tr>";
    html += "<tr><th>Date of Birth</th><td>" + safe(u.dob) + "</td></tr>";
    html += "<tr><th>Address</th><td>" + safe(u.address) + "</td></tr>";
    html += "<tr><th>Role</th><td>" + roleName(u.role) + "</td></tr>";
    html += "<tr><th>Status</th><td>" + statusText(u.status) + "</td></tr>";
    html += "<tr><th>Joined</th><td>" + u.joined + "</td></tr>";
    document.getElementById("profileTable").innerHTML = html;
}

function saveProfile() {
    const name = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const phone = document.getElementById("phone").value.trim();
    const gender = getGender();
    const dob = document.getElementById("dob").value;
    const address = document.getElementById("address").value.trim();

    const error = checkProfileFields(name, email, phone, gender, dob, profileUser.id);
    if (error !== "") {
        showMessage("editMessage", error, true);
        return false;
    }

    const values = {
        name: name,
        email: email,
        phone: phone,
        gender: gender,
        dob: dob,
        address: address
    };
    sendData("profile/update", values, function (result) {
        if (result.ok) {
            profileUser = getCurrentUser();
            document.getElementById("userName").innerHTML = safe(profileUser.name);
            showProfile();
        }
        showMessage("editMessage", safe(result.message), !result.ok);
    });
    return false;
}

function changePassword() {
    const oldPassword = document.getElementById("oldPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmNew = document.getElementById("confirmNewPassword").value;

    if (oldPassword === "") {
        showMessage("passwordMessage", "Please enter your current password.", true);
        return false;
    }

    const error = checkPassword(newPassword);
    if (error !== "") {
        showMessage("passwordMessage", error, true);
        return false;
    }

    if (newPassword !== confirmNew) {
        showMessage("passwordMessage", "New Password and Confirm Password do not match.", true);
        return false;
    }

    const values = {
        oldPassword: oldPassword,
        newPassword: newPassword,
        confirmPassword: confirmNew
    };
    sendData("profile/changePassword", values, function (result) {
        if (result.ok) {
            document.getElementById("oldPassword").value = "";
            document.getElementById("newPassword").value = "";
            document.getElementById("confirmNewPassword").value = "";
        }
        showMessage("passwordMessage", safe(result.message), !result.ok);
    });
    return false;
}

function deleteAccount() {
    const users = getData("ams_users");

    if (profileUser.role === "admin") {
        let adminCount = 0;
        for (let i = 0; i < users.length; i++) {
            if (users[i].role === "admin" && users[i].status === "Active") {
                adminCount++;
            }
        }
        if (adminCount <= 1) {
            alert("You are the only active Administrator. This account cannot be deleted.");
            return;
        }
    }

    if (confirm("Are you sure you want to delete your account?") === false) {
        return;
    }

    sendData("profile/delete", {}, function (result) {
        alert(result.message);
        if (result.ok) {
            window.location.href = "index.html";
        }
    });
}
