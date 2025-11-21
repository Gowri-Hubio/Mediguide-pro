// @ts-nocheck
require("dotenv").config();
const mysql = require("mysql2");

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'mediguide',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Non-blocking connection with automatic reconnect
db.connect((err) => {
    if (err) {
        console.error("❌ DB Connection Failed:", err.message);
        // Don't exit - allow server to start anyway
        setTimeout(() => db.connect(), 5000); // Retry in 5 seconds
    } else {
        console.log("✅ DB Connected Successfully");
    }
});

// Handle connection errors gracefully
db.on('error', (err) => {
    console.error("❌ Database error:", err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.log("Connection was closed.");
    }
    if (err.code === 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR') {
        console.log("Connection had a fatal error.");
    }
    if (err.code === 'PROTOCOL_ENQUEUE_AFTER_QUIT') {
        console.log("Connection was ended by the server.");
    }
});

module.exports = db;
