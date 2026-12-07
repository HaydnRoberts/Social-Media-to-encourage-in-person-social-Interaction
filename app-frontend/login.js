document.addEventListener("DOMContentLoaded", function() {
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
        let remember = form.querySelector('input[name="remember"]').checked;

        let request = new XMLHttpRequest();
        request.withCredentials = true; // Required to receive and store the session cookie

        request.onreadystatechange = function() {
            if (this.readyState === 4) {
                let responseData = {};
                try {
                    responseData = JSON.parse(this.responseText);
                } catch (e) {
                    responseData = { error: "Unexpected server response." };
                }

                if (this.status === 200) {
                    statusMessage.textContent = "Logged in! Redirecting...";
                    setTimeout(function() {
                        window.location.href = "landing.html";
                    }, 800);
                } else {
                    // Displays "user does not exist" or "incorrect password"
                    statusMessage.textContent = responseData.error || "Log in failed.";
                }
            }
        };

        request.open("POST", "http://localhost:82/login", true);
        request.setRequestHeader("Content-Type", "application/json");
        request.send(JSON.stringify({
            username: username,
            password: password,
            remember: remember
        }));
    });
});
