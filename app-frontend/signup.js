window.onload = function() {
    let form = document.querySelector(".login-card");
    let statusMessage = document.createElement("p");
    statusMessage.setAttribute("role", "alert");
    statusMessage.setAttribute("class", "alert-message");
    form.querySelector(".card-body").appendChild(statusMessage);

    form.addEventListener("submit", function(event) {
        event.preventDefault();
        statusMessage.textContent = "";

        let username = document.getElementById("username").value.trim();
        let password = document.getElementById("password").value;
        let confirmPassword = document.getElementById("confirm-password").value;

        if (password !== confirmPassword) {
            statusMessage.textContent = "Passwords do not match.";
            return;
        }

        let request = new XMLHttpRequest();
        request.onreadystatechange = function() {
            if (this.readyState === 4) {
                let responseData = {};
                try {
                    responseData = JSON.parse(this.responseText);
                } catch (e) {
                    responseData = { error: "Unexpected server response." };
                }

                if (this.status === 201) {
                    statusMessage.textContent = "Account created! Redirecting...";
                    form.reset();
                    setTimeout(function() {
                        window.location.href = "index.html";
                    }, 1000);
                } else {
                    statusMessage.textContent = responseData.error || "Sign up failed.";
                }
            }
        };

        request.open("POST", "http://localhost:82/signup", true);
        request.setRequestHeader("Content-Type", "application/json");
        request.send(JSON.stringify({
            username: username,
            password: password,
            confirmPassword: confirmPassword
        }));
    });
};
