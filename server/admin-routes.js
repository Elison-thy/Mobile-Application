const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const express = require("express");
const pool = require("./db");
const authRoutes = require("./auth");

const router = express.Router();
const roles = {
  participant: {
    table: "participants",
    id: "ParticipantID",
    select:
      "ParticipantID AS id, FirstName AS firstName, LastName AS lastName, Email AS email, ContactNumber AS contactNumber",
  },
  organizer: {
    table: "organizers",
    id: "OrganizerID",
    select:
      "OrganizerID AS id, OrganizerName AS name, Email AS email, ContactNumber AS contactNumber",
  },
};

function fail(response, error, message) {
  if (error.status) {
    return response
      .status(error.status)
      .json({ ok: false, error: error.message });
  }
  console.error(`${message}:`, error.message);
  return response.status(500).json({ ok: false, error: message });
}

function invalid(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

router.use("/admin", async (request, response, next) => {
  const session = authRoutes.requireSession(request, response, "admin");
  if (!session) return;

  try {
    const [rows] = await pool.execute(
      "SELECT IsActive FROM admins WHERE AdminID = ? LIMIT 1",
      [session.sub],
    );
    if (!rows[0] || !rows[0].IsActive) {
      return response.status(401).json({
        ok: false,
        error: "Your account is unavailable. Sign in again.",
      });
    }
    request.adminSession = session;
    next();
  } catch (error) {
    return fail(response, error, "Could not verify administrator account.");
  }
});

router.get("/admin/events", async (_request, response) => {
  try {
    const [events] = await pool.query(
      `SELECT EventID AS id, EventName AS name, Description AS description,
          DATE_FORMAT(EventDate, '%Y-%m-%d') AS eventDate,
          TIME_FORMAT(StartTime, '%H:%i:%s') AS startTime,
          TIME_FORMAT(EndTime, '%H:%i:%s') AS endTime, Location AS location
        FROM events ORDER BY EventDate DESC, EventID DESC`,
    );
    return response.json({ ok: true, data: events });
  } catch (error) {
    return fail(response, error, "Could not load events.");
  }
});

router.post("/admin/events", async (request, response) => {
  const values = request.body || {};
  const name = String(values.name || values.eventName || "").trim();
  const description = String(values.description || "").trim();
  const eventDate = String(values.eventDate || "").trim();
  const startTime = String(values.startTime || "").trim();
  const endTime = String(values.endTime || "").trim();
  const location = String(values.location || "").trim();
  if (!name || !eventDate || !startTime || !endTime || !location) {
    return response.status(400).json({
      ok: false,
      error: "Complete the event name, date, times, and location.",
    });
  }
  try {
    const [result] = await pool.execute(
      "INSERT INTO events (EventName, Description, EventDate, StartTime, EndTime, Location) VALUES (?, ?, ?, ?, ?, ?)",
      [name, description || null, eventDate, startTime, endTime, location],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    return fail(response, error, "Could not create event.");
  }
});

router.put("/admin/events/:id", async (request, response) => {
  const values = request.body || {};
  const name = String(values.name || values.eventName || "").trim();
  const eventDate = String(values.eventDate || "").trim();
  const startTime = String(values.startTime || "").trim();
  const endTime = String(values.endTime || "").trim();
  const location = String(values.location || "").trim();
  if (!name || !eventDate || !startTime || !endTime || !location) {
    return response
      .status(400)
      .json({ ok: false, error: "Complete all required event fields." });
  }
  try {
    const [result] = await pool.execute(
      "UPDATE events SET EventName = ?, Description = ?, EventDate = ?, StartTime = ?, EndTime = ?, Location = ? WHERE EventID = ?",
      [
        name,
        String(values.description || "").trim() || null,
        eventDate,
        startTime,
        endTime,
        location,
        request.params.id,
      ],
    );
    if (!result.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Event not found." });
    return response.json({ ok: true });
  } catch (error) {
    return fail(response, error, "Could not update event.");
  }
});

router.delete("/admin/events/:id", async (request, response) => {
  try {
    const [result] = await pool.execute(
      "DELETE FROM events WHERE EventID = ?",
      [request.params.id],
    );
    if (!result.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Event not found." });
    return response.json({ ok: true });
  } catch (error) {
    return fail(response, error, "Could not delete event.");
  }
});

router.get("/admin/accounts", async (request, response) => {
  const role = roles[String(request.query.role || "")];
  if (!role)
    return response
      .status(400)
      .json({ ok: false, error: "Choose participants or organizers." });
  try {
    const [accounts] = await pool.query(
      `SELECT ${role.select} FROM ${role.table} ORDER BY ${role.id} DESC`,
    );
    return response.json({ ok: true, data: accounts });
  } catch (error) {
    return fail(response, error, "Could not load accounts.");
  }
});

router.post("/admin/accounts/:role", async (request, response) => {
  const role = roles[request.params.role];
  if (!role)
    return response
      .status(400)
      .json({ ok: false, error: "Choose participants or organizers." });
  const values = request.body || {};
  const email = String(values.email || "")
    .trim()
    .toLowerCase();
  const password = String(values.password || "");
  const contactNumber = String(values.contactNumber || "").trim();
  const firstName = String(values.firstName || "").trim();
  const lastName = String(values.lastName || "").trim();
  const name = String(values.name || "").trim();
  if (
    !email ||
    !password ||
    (request.params.role === "participant" ? !firstName || !lastName : !name)
  ) {
    return response
      .status(400)
      .json({ ok: false, error: "Complete all required account fields." });
  }
  if (password.length < 8)
    return response
      .status(400)
      .json({
        ok: false,
        error: "Password must contain at least 8 characters.",
      });
  try {
    const hash = await bcrypt.hash(password, 12);
    const [result] =
      request.params.role === "participant"
        ? await pool.execute(
            "INSERT INTO participants (FirstName, LastName, ContactNumber, Email, PasswordHash) VALUES (?, ?, ?, ?, ?)",
            [firstName, lastName, contactNumber || null, email, hash],
          )
        : await pool.execute(
            "INSERT INTO organizers (OrganizerName, ContactNumber, Email, PasswordHash) VALUES (?, ?, ?, ?)",
            [name, contactNumber || null, email, hash],
          );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY")
      return response
        .status(409)
        .json({
          ok: false,
          error: "An account with this email already exists.",
        });
    return fail(response, error, "Could not create account.");
  }
});

router.put("/admin/accounts/:role/:id", async (request, response) => {
  const role = roles[request.params.role];
  if (!role)
    return response
      .status(400)
      .json({ ok: false, error: "Choose participants or organizers." });
  const values = request.body || {};
  const email = String(values.email || "")
    .trim()
    .toLowerCase();
  const contactNumber = String(values.contactNumber || "").trim();
  try {
    let result;
    if (request.params.role === "participant") {
      const firstName = String(values.firstName || "").trim();
      const lastName = String(values.lastName || "").trim();
      if (!firstName || !lastName || !email)
        return response
          .status(400)
          .json({ ok: false, error: "Complete all required account fields." });
      result = await pool.execute(
        "UPDATE participants SET FirstName = ?, LastName = ?, Email = ?, ContactNumber = ? WHERE ParticipantID = ?",
        [firstName, lastName, email, contactNumber || null, request.params.id],
      );
    } else {
      const name = String(values.name || "").trim();
      if (!name || !email)
        return response
          .status(400)
          .json({ ok: false, error: "Complete all required account fields." });
      result = await pool.execute(
        "UPDATE organizers SET OrganizerName = ?, Email = ?, ContactNumber = ? WHERE OrganizerID = ?",
        [name, email, contactNumber || null, request.params.id],
      );
    }
    const [update] = result;
    if (!update.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Account not found." });
    if (String(values.password || "")) {
      const hash = await bcrypt.hash(String(values.password), 12);
      await pool.execute(
        `UPDATE ${role.table} SET PasswordHash = ? WHERE ${role.id} = ?`,
        [hash, request.params.id],
      );
    }
    return response.json({ ok: true });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY")
      return response
        .status(409)
        .json({
          ok: false,
          error: "An account with this email already exists.",
        });
    return fail(response, error, "Could not update account.");
  }
});

router.delete("/admin/accounts/:role/:id", async (request, response) => {
  const role = roles[request.params.role];
  if (!role)
    return response
      .status(400)
      .json({ ok: false, error: "Choose participants or organizers." });
  try {
    const [result] = await pool.execute(
      `DELETE FROM ${role.table} WHERE ${role.id} = ?`,
      [request.params.id],
    );
    if (!result.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Account not found." });
    return response.json({ ok: true });
  } catch (error) {
    return fail(response, error, "Could not delete account.");
  }
});

router.post("/admin/registration-keys", async (request, response) => {
  const key = crypto.randomBytes(24).toString("base64url");
  const keyHash = crypto.createHash("sha256").update(key).digest("hex");
  try {
    const [result] = await pool.execute(
      "INSERT INTO adminregistrationkeys (KeyHash, CreatedBy, ExpiresAt) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))",
      [keyHash, request.adminSession.sub],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId, key } });
  } catch (error) {
    return fail(response, error, "Could not create registration key.");
  }
});

router.get("/admin/registration-keys", async (_request, response) => {
  try {
    const [keys] = await pool.query(
      `SELECT AdminRegistrationKeyID AS id, CreatedAt AS createdAt,
          ExpiresAt AS expiresAt, UsedAt AS usedAt
        FROM adminregistrationkeys ORDER BY CreatedAt DESC`,
    );
    return response.json({ ok: true, data: keys });
  } catch (error) {
    return fail(response, error, "Could not load registration keys.");
  }
});

router.delete("/admin/registration-keys/:id", async (request, response) => {
  try {
    const [result] = await pool.execute(
      "DELETE FROM adminregistrationkeys WHERE AdminRegistrationKeyID = ? AND UsedAt IS NULL",
      [request.params.id],
    );
    if (!result.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Unused registration key not found." });
    return response.json({ ok: true });
  } catch (error) {
    return fail(response, error, "Could not revoke registration key.");
  }
});

router.get("/admin/notifications", async (_request, response) => {
  try {
    const [notifications] = await pool.query(
      `SELECT AdminNotificationID AS id, TargetRole AS targetRole,
          TargetID AS targetId, Message AS message, CreatedAt AS createdAt
        FROM adminnotifications ORDER BY CreatedAt DESC, AdminNotificationID DESC`,
    );
    return response.json({ ok: true, data: notifications });
  } catch (error) {
    return fail(response, error, "Could not load announcements.");
  }
});

router.post("/admin/notifications", async (request, response) => {
  const targetRole = String(request.body?.targetRole || "");
  const targetId =
    request.body?.targetId == null ? null : Number(request.body.targetId);
  const message = String(request.body?.message || "").trim();
  if (!["all", "participant", "organizer"].includes(targetRole) || !message) {
    return response
      .status(400)
      .json({ ok: false, error: "Enter a message and valid recipient." });
  }
  try {
    if (targetId !== null) {
      const table =
        targetRole === "participant"
          ? "participants"
          : targetRole === "organizer"
            ? "organizers"
            : null;
      if (!table)
        return response
          .status(400)
          .json({
            ok: false,
            error: "Choose a specific participant or organizer.",
          });
      const idColumn =
        targetRole === "participant" ? "ParticipantID" : "OrganizerID";
      const [recipients] = await pool.execute(
        `SELECT ${idColumn} FROM ${table} WHERE ${idColumn} = ? LIMIT 1`,
        [targetId],
      );
      if (!recipients[0])
        return response
          .status(404)
          .json({ ok: false, error: "Recipient not found." });
    }
    const [result] = await pool.execute(
      "INSERT INTO adminnotifications (TargetRole, TargetID, Message, CreatedBy) VALUES (?, ?, ?, ?)",
      [targetRole, targetId, message, request.adminSession.sub],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    return fail(response, error, "Could not send announcement.");
  }
});

router.delete("/admin/notifications/:id", async (request, response) => {
  try {
    const [result] = await pool.execute(
      "DELETE FROM adminnotifications WHERE AdminNotificationID = ?",
      [request.params.id],
    );
    if (!result.affectedRows)
      return response
        .status(404)
        .json({ ok: false, error: "Announcement not found." });
    return response.json({ ok: true });
  } catch (error) {
    return fail(response, error, "Could not delete announcement.");
  }
});

module.exports = router;
