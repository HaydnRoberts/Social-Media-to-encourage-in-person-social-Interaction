let http = require("http");
let mongoose = require("mongoose");
let bcrypt = require("bcryptjs");

// required for sessions
let crypto = require("crypto"); 

let port = 9000;
mongoose.pluralize(null);
let url = "mongodb://root:example@database:27017/users?authSource=admin";

let userSchema = new mongoose.Schema({
    username: String,
    password: String
});

let User = mongoose.model("user", userSchema, "users");


const sessions = new Map();

// read and parse JSON request bodies
function getRequestBody(request) {
    return new Promise(function(resolve, reject) {
        let body = "";
        request.on("data", function(chunk) {
            body += chunk.toString();
        });
        request.on("end", function() {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (err) {
                reject(err);
            }
        });
        request.on("error", reject);
    });
}

// splits raw cookie header string into a clean object
function parseCookies(request) {
    const list = {};
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return list;

    cookieHeader.split(";").forEach(function(cookie) {
        const parts = cookie.split("=");
        const key = parts.shift().trim();
        const value = decodeURI(parts.join("="));
        list[key] = value;
    });
    return list;
}

// checks if Date.now() has passed expiresAt and then returns the users session object if they are logged in
function getSessionUser(request) {
    const cookies = parseCookies(request);
    const sid = cookies.sid;
    if (!sid || !sessions.has(sid)) return null;

    const session = sessions.get(sid);
    if (Date.now() > session.expiresAt) {
        sessions.delete(sid);
        return null;
    }
    return session;
}

let server = http.createServer(async function(request, response) {
    // CORS headers and preflight OPTIONS requests
    response.setHeader("Access-Control-Allow-Origin", "http://localhost:81");
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.setHeader("Content-Type", "application/json");

    if (request.method === "OPTIONS") {
        response.writeHead(204);
        response.end();
        return;
    }

    // GET: retrieve all users (used by index.html / main.js)
    if (request.method === "GET" && request.url === "/") {
        try {
            const result = await User.find().lean();
            response.writeHead(200);
            response.end(JSON.stringify(result));
        } catch (error) {
            console.error("Database error:", error);
            response.writeHead(500);
            response.end(JSON.stringify({ error: "Unable to retrieve users" }));
        }
        return;
    }

    //GET: check if the user's session is active
    if (request.method === "GET" && request.url === "/session") {
        const user = getSessionUser(request);
        if (!user) {
            response.writeHead(200);
            response.end(JSON.stringify({ authenticated: false }));
            return;
        }
        response.writeHead(200);
        response.end(JSON.stringify({
            authenticated: true,
            username: user.username
        }));
        return;
    }

    // POST: create a new user account
    if (request.method === "POST" && request.url === "/signup") {
        let data;
        try {
            data = await getRequestBody(request);
        } catch (error) {
            response.writeHead(400);
            response.end(JSON.stringify({ error: "Invalid JSON payload" }));
            return;
        }

        const username = (data.username || "").trim();
        const password = data.password || "";
        const confirmPassword = data.confirmPassword || "";

        if (!username || !password || !confirmPassword) {
            response.writeHead(400);
            response.end(JSON.stringify({ error: "All fields are required" }));
            return;
        }

        if (password !== confirmPassword) {
            response.writeHead(400);
            response.end(JSON.stringify({ error: "Passwords do not match" }));
            return;
        }

        try {
            const existingUser = await User.findOne({ username: username }).lean();
            if (existingUser) {
                response.writeHead(409);
                response.end(JSON.stringify({ error: "Username is already taken" }));
                return;
            }

            const hashedPassword = await bcrypt.hash(password, 12);
            await User.create({
                username: username,
                password: hashedPassword
            });

            response.writeHead(201);
            response.end(JSON.stringify({ message: "Account created successfully" }));
        } catch (error) {
            console.error("Signup error:", error);
            response.writeHead(500);
            response.end(JSON.stringify({ error: "Unable to create account" }));
        }
        return;
    }

     // POST: validate user credentials and start a session
     if (request.method === "POST" && request.url === "/login") {
        let data;
        try {
            data = await getRequestBody(request);
        } catch (error) {
            response.writeHead(400);
            response.end(JSON.stringify({ error: "Invalid JSON payload" }));
            return;
        }

        const username = (data.username || "").trim();
        const password = data.password || "";
        const remember = Boolean(data.remember);

        if (!username || !password) {
            response.writeHead(400);
            response.end(JSON.stringify({ error: "Username and password are required" }));
            return;
        }

        try {
            const user = await User.findOne({ username: username }).lean();
            if (!user) {
                response.writeHead(404);
                response.end(JSON.stringify({ error: "user does not exist" }));
                return;
            }

            const passwordMatch = await bcrypt.compare(password, user.password);
            if (!passwordMatch) {
                response.writeHead(401);
                response.end(JSON.stringify({ error: "incorrect password" }));
                return;
            }

            // 7 days if "Remember me" is checked, otherwise 2 hours
            const sessionId = crypto.randomUUID();
            const maxAgeSeconds = remember ? 60 * 60 * 24 * 7 : 60 * 60 * 2;
            sessions.set(sessionId, {
                userId: user._id.toString(),
                username: user.username,
                expiresAt: Date.now() + maxAgeSeconds * 1000
            });

            let cookie = `sid=${sessionId}; HttpOnly; Path=/; SameSite=Lax`;
            if (remember) {
                cookie += `; Max-Age=${maxAgeSeconds}`;
            }

            response.setHeader("Set-Cookie", cookie);
            response.writeHead(200);
            response.end(JSON.stringify({
                message: "Logged in successfully",
                username: user.username
            }));
        } catch (error) {
            console.error("Login error:", error);
            response.writeHead(500);
            response.end(JSON.stringify({ error: "Unable to log in" }));
        }
        return;
    }

    // POST: clear session and expire cookie
    if (request.method === "POST" && request.url === "/logout") {
        const cookies = parseCookies(request);
        if (cookies.sid) {
            sessions.delete(cookies.sid);
        }
        response.setHeader("Set-Cookie", "sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax");
        response.writeHead(200);
        response.end(JSON.stringify({ message: "Logged out" }));
        return;
    }

    response.writeHead(404);
    response.end(JSON.stringify({ error: "Route not found" }));
});

mongoose.connect(url)
    .then(function() {
        console.log("Connected to MongoDB");
        server.listen(port, function() {
            console.log("Server listening on port " + port);
        });
    })
    .catch(function(error) {
        console.error("MongoDB connection failed:", error);
    });
