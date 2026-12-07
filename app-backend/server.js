let http = require("http");
let mongoose = require("mongoose");
let bcrypt = require("bcryptjs");

let port = 9000;
mongoose.pluralize(null);
let url = "mongodb://root:example@database:27017/users?authSource=admin";

let userSchema = new mongoose.Schema({
    username: String,
    password: String
});

let User = mongoose.model("user", userSchema, "users");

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

let server = http.createServer(async function(request, response) {
    // CORS headers and preflight OPTIONS requests
    response.setHeader("Access-Control-Allow-Origin", "*");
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
