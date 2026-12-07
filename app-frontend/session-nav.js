document.addEventListener("DOMContentLoaded", function() {
    let sessionReq = new XMLHttpRequest();
    sessionReq.withCredentials = true;

    sessionReq.onreadystatechange = function() {
        if (this.readyState === 4) {
            if (this.status === 200) {
                let data = JSON.parse(this.responseText);

                if (data.authenticated) {
                    document.body.setAttribute("data-auth", "auth");

                    // placeholder for later development --- I will use this later on 
                    // populate any element with data-username
                    let usernameEls = document.querySelectorAll("[data-username]");
                    for (let i = 0; i < usernameEls.length; i++) {
                        usernameEls[i].textContent = data.username;
                    }
                } else {
                    document.body.setAttribute("data-auth", "guest");
                }
            } else {
                document.body.setAttribute("data-auth", "guest");
            }
        }
    };

    sessionReq.open("GET", "http://localhost:82/session", true);
    sessionReq.send();

    // note to self - remember to wire up any logout button/link with id="logout-btn"
    let logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", function(event) {
            event.preventDefault();

            let logoutReq = new XMLHttpRequest();
            logoutReq.withCredentials = true;
            logoutReq.onreadystatechange = function() {
                if (this.readyState === 4 && this.status === 200) {
                    window.location.href = "landing.html";
                }
            };
            logoutReq.open("POST", "http://localhost:82/logout", true);
            logoutReq.send();
        });
    }
});