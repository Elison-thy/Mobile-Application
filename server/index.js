require("dotenv").config();

const cors = require("cors");
const express = require("express");
const pool = require("./db");
const authRoutes = require("./auth");
const adminRoutes = require("./admin-routes");
const organizerRoutes = require("./organizer-routes");
const participantRoutes = require("./participant-routes");

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use("/api", authRoutes);
app.use("/api", adminRoutes);
app.use("/api", organizerRoutes);
app.use("/api", participantRoutes);

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({ ok: true, database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error.message);
    response.status(500).json({ ok: false, database: "disconnected" });
  }
});

app.get("/api/events", async (_request, response) => {
  try {
    const [events] = await pool.query(
      "SELECT id, title, description, starts_at, location FROM events ORDER BY starts_at ASC",
    );
    response.json(events);
  } catch (error) {
    console.error("Could not load events:", error.message);
    response.status(500).json({ message: "Could not load events" });
  }
});

app.listen(port, () => {
  console.log(`EventHub API listening on http://localhost:${port}`);
});
