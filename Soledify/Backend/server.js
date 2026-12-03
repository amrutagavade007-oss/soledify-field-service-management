
const express = require("express");
const cors = require("cors");
const path = require("path");
const { exec } = require("child_process");

require("dotenv").config();

const pool = require("./config/db");
const visitRoutes = require("./routes/visits");

const app = express();

// Frontend folder location
const FRONTEND_PATH = path.resolve(__dirname, "../../Frontend");

app.use(cors());
app.use(express.json());

// Log incoming requests
app.use((req, res, next) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);
    next();
});

// Database health check
app.get("/api/health", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT DATABASE() AS databaseName"
        );

        res.json({
            success: true,
            message: "MySQL connected successfully",
            database: rows[0].databaseName
        });
    } catch (error) {
        console.error("DATABASE ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Visit API routes
app.use("/api/visits", visitRoutes);

// Convert GPS coordinates into a readable address
app.get("/api/reverse-geocode", async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        lat < -90 || lat > 90 ||
        lon < -180 || lon > 180
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid GPS coordinates"
        });
    }

    try {
        const url = new URL(
            "https://nominatim.openstreetmap.org/reverse"
        );

        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("lat", lat);
        url.searchParams.set("lon", lon);
        url.searchParams.set("zoom", "18");
        url.searchParams.set("addressdetails", "1");

        const response = await fetch(url, {
            headers: {
                "User-Agent": "SoledifyFieldService/1.0 (abc@gmail.com)"
            }
        });

        if (!response.ok) {
            throw new Error("Address service unavailable");
        }

        const data = await response.json();

        res.json({
            success: true,
            address: data.display_name || "Address not found",
            coordinates: `${lat.toFixed(5)}, ${lon.toFixed(5)}`
        });

    } catch (error) {
        console.error("Reverse geocoding error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not convert coordinates into address"
        });
    }
});

// Serve frontend files
app.use(express.static(FRONTEND_PATH));

// Open dashboard as the home page
app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_PATH, "dashboard.html"));
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;

    console.log("-----------------------------------");
    console.log("SOLEDIFY STARTED SUCCESSFULLY!");
    console.log("Frontend:", url);
    console.log("Backend API:", `${url}/api/visits`);
    console.log("Database health:", `${url}/api/health`);
    console.log("-----------------------------------");

    // Automatically open browser on Windows
    if (process.platform === "win32") {
        setTimeout(() => {
            exec(`start "" "${url}"`);
        }, 1000);
    }
});
