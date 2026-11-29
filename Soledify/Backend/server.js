
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");
const visitRoutes = require("./routes/visits");

const app = express();

app.use(cors());
app.use(express.json());

// Log every incoming request
app.use((req, res, next) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);
    next();
});

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Soledify Backend API is running!"
    });
});

// Database health check
app.get("/api/health", async (req, res) => {
    console.log("HEALTH CHECK STARTED");

    try {
        const [rows] = await pool.query(
            "SELECT DATABASE() AS databaseName"
        );

        console.log("HEALTH CHECK RESULT:", rows);

        res.json({
            success: true,
            message: "MySQL connected successfully",
            database: rows[0].databaseName
        });

    } catch (error) {
        console.error("DATABASE ERROR CODE:", error.code);
        console.error("DATABASE ERROR MESSAGE:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Visit routes
app.use("/api/visits", visitRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Soledify server running at http://localhost:${PORT}`);
});
