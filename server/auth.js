const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const express = require("express");
const pool = require("./db");

const router = express.Router();
const roles = ["admin", "organizer", "participant"];
const jwtSecret =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === "production"
    ? null
    : crypto.randomBytes(48).toString("hex"));

if (!jwtSecret) {
  throw new Error("JWT_SECRET must be set in production");
}

if (!process.env.JWT_SECRET) {
  console.warn(
    "JWT_SECRET is not set; development login tokens will expire when the server restarts.",
  );
}

const accountQueries = {
  admin: {
    byEmail:
      "SELECT AdminID AS id, AdminName AS name, Email AS email, PasswordHash AS passwordHash, IsActive AS isActive FROM admins WHERE Email = ? LIMIT 1",
    byId: "SELECT AdminID AS id, AdminName AS name, Email AS email, IsActive AS isActive FROM admins WHERE AdminID = ? LIMIT 1",
  },
  organizer: {
    byEmail:
      "SELECT OrganizerID AS id, OrganizerName AS name, ContactNumber AS contactNumber, Email AS email, ProfileImage AS profileImage, PasswordHash AS passwordHash FROM organizers WHERE Email = ? LIMIT 1",
    byId: "SELECT OrganizerID AS id, OrganizerName AS name, ContactNumber AS contactNumber, Email AS email, ProfileImage AS profileImage FROM organizers WHERE OrganizerID = ? LIMIT 1",
  },
  participant: {
    byEmail:
      "SELECT ParticipantID AS id, FirstName AS firstName, LastName AS lastName, ContactNumber AS contactNumber, Email AS email, ProfileImage AS profileImage, PasswordHash AS passwordHash FROM participants WHERE Email = ? LIMIT 1",
    byId: "SELECT ParticipantID AS id, FirstName AS firstName, LastName AS lastName, ContactNumber AS contactNumber, Email AS email, ProfileImage AS profileImage, PasswordHash AS passwordHash FROM participants WHERE ParticipantID = ? LIMIT 1",
  },
};

function publicUser(account, role) {
  const id = Number(account.id);
  const user = {
    id,
    email: account.email,
    role,
    ...(role === "participant"
      ? {
          name: `${account.firstName} ${account.lastName}`,
          firstName: account.firstName,
          lastName: account.lastName,
          contactNumber: account.contactNumber,
          profileImage: account.profileImage,
          participantId: id,
        }
      : {
          name: account.name,
          contactNumber: account.contactNumber,
          profileImage: account.profileImage,
          ...(role === "organizer" ? { organizerId: id } : { adminId: id }),
        }),
  };
  return user;
}

function makeToken(user) {
  return jwt.sign({ role: user.role }, jwtSecret, {
    subject: String(user.id),
    expiresIn: "7d",
    issuer: "eventhub-api",
  });
}

function sendSession(response, user, status = 200) {
  return response.status(status).json({
    ok: true,
    data: { token: makeToken(user), user },
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidContactNumber(contactNumber) {
  return /^07\d{8}$/.test(contactNumber);
}

function errorResponse(response, error, message) {
  console.error(`${message}:`, error.message);
  return response.status(500).json({ ok: false, error: message });
}

function requireSession(request, response, role) {
  const authorization = request.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!token) {
    response.status(401).json({ ok: false, error: "Sign in to continue." });
    return null;
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { issuer: "eventhub-api" });
  } catch {
    response
      .status(401)
      .json({ ok: false, error: "Your session has expired. Sign in again." });
    return null;
  }
  if (role && payload.role !== role) {
    response
      .status(403)
      .json({ ok: false, error: "You do not have access to this resource." });
    return null;
  }
  return payload;
}

router.get("/events", async (request, response) => {
  const search = String(request.query.q || "").trim();
  const where = search
    ? "WHERE e.EventDate >= CURDATE() AND (e.EventName LIKE ? OR e.Location LIKE ?)"
    : "WHERE e.EventDate >= CURDATE()";
  const searchTerm = `%${search}%`;

  try {
    const [events] = await pool.execute(
      `SELECT e.EventID AS id, e.EventName AS title, e.Description AS description,
          DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
          TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
          e.Location AS location,
          (SELECT MIN(tt.Price) FROM tickettypes tt
            WHERE tt.EventID = e.EventID AND tt.IsActive = 1) AS min_price,
          (SELECT GROUP_CONCAT(s.StickerName ORDER BY s.StickerName SEPARATOR ', ')
            FROM eventstickers es JOIN stickers s ON s.StickerID = es.StickerID
            WHERE es.EventID = e.EventID) AS stickers
        FROM events e
        ${where}
        ORDER BY e.EventDate ASC, e.StartTime ASC`,
      search ? [searchTerm, searchTerm] : [],
    );
    return response.json({ ok: true, data: { events } });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load events. Please try again.",
    );
  }
});

router.get("/events/:eventId", async (request, response) => {
  const session = requireSession(request, response, "participant");
  if (!session) return;
  const eventId = Number(request.params.eventId);
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return response.status(400).json({ ok: false, error: "Invalid event." });
  }

  try {
    const [[events], [ticketTypes], [saved]] = await Promise.all([
      pool.execute(
        `SELECT e.EventID AS id, e.EventName AS title, e.Description AS description,
            DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
            TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
            e.Location AS location
          FROM events e WHERE e.EventID = ? LIMIT 1`,
        [eventId],
      ),
      pool.execute(
        `SELECT TicketTypeID AS id, TicketName AS name, Price AS price,
            QuantityTotal AS quantity_total, QuantitySold AS quantity_sold
          FROM tickettypes
          WHERE EventID = ? AND IsActive = 1
            AND (SaleStart IS NULL OR SaleStart <= NOW())
            AND (SaleEnd IS NULL OR SaleEnd >= NOW())
          ORDER BY Price ASC`,
        [eventId],
      ),
      pool.execute(
        "SELECT WishlistID FROM wishlist WHERE ParticipantID = ? AND EventID = ? LIMIT 1",
        [Number(session.sub), eventId],
      ),
    ]);
    if (!events[0]) {
      return response
        .status(404)
        .json({ ok: false, error: "Event not found." });
    }
    return response.json({
      ok: true,
      data: {
        event: { ...events[0], wishlisted: saved.length > 0 },
        ticketTypes: ticketTypes.map((ticket) => ({
          ...ticket,
          id: Number(ticket.id),
          price: Number(ticket.price),
          quantity_total: Number(ticket.quantity_total),
          quantity_sold: Number(ticket.quantity_sold),
        })),
      },
    });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load this event. Please try again.",
    );
  }
});

router.get("/participant/tickets", async (request, response) => {
  const session = requireSession(request, response, "participant");
  if (!session) return;

  try {
    const [tickets] = await pool.execute(
      `SELECT t.TicketID AS id, t.TicketCode AS code, t.Quantity AS quantity,
          t.TotalPrice AS total_price, t.Status AS status,
          e.EventName AS event_title,
          DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
          TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
          TIME_FORMAT(e.EndTime, '%H:%i:%s') AS end_time,
          e.Location AS location, tt.TicketName AS ticket_name
        FROM tickets t
        JOIN events e ON e.EventID = t.EventID
        JOIN tickettypes tt ON tt.TicketTypeID = t.TicketTypeID
        WHERE t.ParticipantID = ?
        ORDER BY t.IssuedAt DESC, t.TicketID DESC`,
      [Number(session.sub)],
    );
    return response.json({ ok: true, data: { tickets } });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load your tickets. Please try again.",
    );
  }
});

router.get("/participant/wishlist", async (request, response) => {
  const session = requireSession(request, response, "participant");
  if (!session) return;

  try {
    const [events] = await pool.execute(
      `SELECT e.EventID AS id, e.EventName AS title,
          DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
          e.Location AS location
        FROM wishlist w
        JOIN events e ON e.EventID = w.EventID
        WHERE w.ParticipantID = ?
        ORDER BY w.AddedAt DESC`,
      [Number(session.sub)],
    );
    return response.json({ ok: true, data: { events } });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load your wishlist. Please try again.",
    );
  }
});

router.post("/participant/wishlist/toggle", async (request, response) => {
  const session = requireSession(request, response, "participant");
  if (!session) return;
  const eventId = Number(request.body?.eventId);
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return response.status(400).json({ ok: false, error: "Invalid event." });
  }

  try {
    const [events] = await pool.execute(
      "SELECT EventID FROM events WHERE EventID = ? LIMIT 1",
      [eventId],
    );
    if (!events[0]) {
      return response
        .status(404)
        .json({ ok: false, error: "Event not found." });
    }
    const [saved] = await pool.execute(
      "SELECT WishlistID FROM wishlist WHERE ParticipantID = ? AND EventID = ? LIMIT 1",
      [Number(session.sub), eventId],
    );
    if (saved[0]) {
      await pool.execute("DELETE FROM wishlist WHERE WishlistID = ?", [
        saved[0].WishlistID,
      ]);
      return response.json({ ok: true, data: { wishlisted: false } });
    }
    await pool.execute(
      "INSERT INTO wishlist (ParticipantID, EventID) VALUES (?, ?)",
      [Number(session.sub), eventId],
    );
    return response.json({ ok: true, data: { wishlisted: true } });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not update your wishlist. Please try again.",
    );
  }
});

router.post("/auth/login", async (request, response) => {
  const email = String(request.body?.email || "")
    .trim()
    .toLowerCase();
  const password = String(request.body?.password || "");
  const role = String(request.body?.role || "").toLowerCase();

  if (!roles.includes(role) || !isValidEmail(email) || !password) {
    return response.status(400).json({
      ok: false,
      error: "Enter a valid email, password, and account type.",
    });
  }

  try {
    const [rows] = await pool.execute(accountQueries[role].byEmail, [email]);
    const account = rows[0];
    if (
      !account ||
      (role === "admin" && !account.isActive) ||
      !(await bcrypt.compare(password, account.passwordHash))
    ) {
      return response
        .status(401)
        .json({ ok: false, error: "Email or password is incorrect." });
    }

    return sendSession(response, publicUser(account, role));
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not sign in. Please try again.",
    );
  }
});

router.post("/auth/register", async (request, response) => {
  const role = String(request.body?.role || "").toLowerCase();
  const email = String(request.body?.email || "")
    .trim()
    .toLowerCase();
  const password = String(request.body?.password || "");

  if (!roles.includes(role) || !isValidEmail(email)) {
    return response
      .status(400)
      .json({ ok: false, error: "Enter a valid email and account type." });
  }
  if (password.length < (role === "admin" ? 12 : 8)) {
    return response.status(400).json({
      ok: false,
      error: `Password must contain at least ${role === "admin" ? 12 : 8} characters.`,
    });
  }

  const values = request.body || {};
  const firstName = String(values.firstName || "").trim();
  const lastName = String(values.lastName || "").trim();
  const organizerName = String(values.organizerName || "").trim();
  const adminName = String(values.adminName || "").trim();
  const contactNumber = String(values.contactNumber || "").trim();

  if (
    (role === "participant" && (!firstName || !lastName || !contactNumber)) ||
    (role === "organizer" && (!organizerName || !contactNumber)) ||
    (role === "admin" && !adminName)
  ) {
    return response
      .status(400)
      .json({ ok: false, error: "Complete all required account fields." });
  }

  if (
    (role === "participant" || role === "organizer") &&
    !isValidContactNumber(contactNumber)
  ) {
    return response.status(400).json({
      ok: false,
      error: "Contact number must be exactly 10 digits and start with 07.",
    });
  }

  if (role === "admin") {
    const suppliedKey = String(values.registrationKey || "");
    if (!suppliedKey) {
      return response
        .status(403)
        .json({
          ok: false,
          error: "A valid admin registration key is required.",
        });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const keyHash = crypto
        .createHash("sha256")
        .update(suppliedKey)
        .digest("hex");
      const [keys] = await connection.execute(
        `SELECT AdminRegistrationKeyID FROM adminregistrationkeys
          WHERE KeyHash = ? AND UsedAt IS NULL AND ExpiresAt > NOW()
          LIMIT 1 FOR UPDATE`,
        [keyHash],
      );
      if (!keys[0]) {
        await connection.rollback();
        return response
          .status(403)
          .json({
            ok: false,
            error: "The admin registration key is invalid or expired.",
          });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const [result] = await connection.execute(
        "INSERT INTO admins (AdminName, Email, PasswordHash) VALUES (?, ?, ?)",
        [adminName, email, passwordHash],
      );
      await connection.execute(
        "UPDATE adminregistrationkeys SET UsedAt = NOW() WHERE AdminRegistrationKeyID = ?",
        [keys[0].AdminRegistrationKeyID],
      );
      await connection.commit();
      const account = {
        id: result.insertId,
        name: adminName,
        email,
        isActive: 1,
      };
      return sendSession(response, publicUser(account, role), 201);
    } catch (error) {
      await connection.rollback();
      if (error.code === "ER_DUP_ENTRY") {
        return response.status(409).json({
          ok: false,
          error: "An account with this email already exists.",
        });
      }
      return errorResponse(
        response,
        error,
        "Could not create the admin account.",
      );
    } finally {
      connection.release();
    }
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    let account;

    if (role === "participant") {
      const [result] = await pool.execute(
        "INSERT INTO participants (FirstName, LastName, ContactNumber, Email, PasswordHash) VALUES (?, ?, ?, ?, ?)",
        [firstName, lastName, contactNumber, email, passwordHash],
      );
      account = {
        id: result.insertId,
        firstName,
        lastName,
        contactNumber,
        email,
      };
    } else if (role === "organizer") {
      const [result] = await pool.execute(
        "INSERT INTO organizers (OrganizerName, ContactNumber, Email, PasswordHash) VALUES (?, ?, ?, ?)",
        [organizerName, contactNumber, email, passwordHash],
      );
      account = {
        id: result.insertId,
        name: organizerName,
        contactNumber,
        email,
      };
    }

    return sendSession(response, publicUser(account, role), 201);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({
        ok: false,
        error: "An account with this email already exists.",
      });
    }
    return errorResponse(
      response,
      error,
      "Could not create the account. Please try again.",
    );
  }
});

router.post("/auth/logout", (_request, response) => {
  response.json({ ok: true });
});

router.get("/participant/dashboard", async (request, response) => {
  const authorization = request.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!token) {
    return response
      .status(401)
      .json({ ok: false, error: "Sign in to continue." });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { issuer: "eventhub-api" });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return response
        .status(401)
        .json({ ok: false, error: "Your session has expired. Sign in again." });
    }
    return errorResponse(
      response,
      error,
      "Could not verify your session. Please sign in again.",
    );
  }

  if (payload.role !== "participant") {
    return response
      .status(403)
      .json({ ok: false, error: "This dashboard is for participants." });
  }

  try {
    const participantId = Number(payload.sub);
    const [
      [statsRows],
      [nextEventRows],
      [featured],
      [weekEvents],
      [notifications],
    ] = await Promise.all([
      pool.execute(
        `SELECT
            (SELECT COALESCE(SUM(t.Quantity), 0) FROM tickets t
              WHERE t.ParticipantID = ? AND t.Status IN ('reserved', 'paid', 'used')) AS tickets,
            (SELECT COUNT(DISTINCT e.EventID) FROM tickets t
              JOIN events e ON e.EventID = t.EventID
              WHERE t.ParticipantID = ? AND t.Status IN ('reserved', 'paid')
                AND TIMESTAMP(e.EventDate, e.StartTime) >= NOW()) AS upcoming,
            (SELECT ROUND(COALESCE(AVG(f.Rating), 0), 1) FROM eventfeedback f
              WHERE f.Rating IS NOT NULL) AS avg_rating,
            (SELECT COUNT(DISTINCT n.NotificationID) FROM notifications n
              JOIN eventparticipants ep ON ep.EventID = n.EventID
              WHERE ep.ParticipantID = ? AND COALESCE(n.IsRead, 0) = 0) AS unread`,
        [participantId, participantId, participantId],
      ),
      pool.execute(
        `SELECT e.EventID AS id, e.EventName AS title,
              DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
              TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
              e.Location AS location
            FROM events e
            JOIN tickets t ON t.EventID = e.EventID
            WHERE t.ParticipantID = ? AND t.Status IN ('reserved', 'paid')
              AND TIMESTAMP(e.EventDate, e.StartTime) >= NOW()
            GROUP BY e.EventID, e.EventName, e.EventDate, e.StartTime, e.Location
            ORDER BY e.EventDate ASC, e.StartTime ASC
            LIMIT 1`,
        [participantId],
      ),
      pool.query(
        `SELECT e.EventID AS id, e.EventName AS title,
              DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
              TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
              e.Location AS location,
              GROUP_CONCAT(DISTINCT s.StickerName ORDER BY s.StickerName SEPARATOR ', ') AS stickers,
              MIN(CASE WHEN tt.IsActive = 1 THEN tt.Price END) AS min_price
            FROM events e
            LEFT JOIN eventstickers es ON es.EventID = e.EventID
            LEFT JOIN stickers s ON s.StickerID = es.StickerID
            LEFT JOIN tickettypes tt ON tt.EventID = e.EventID
            WHERE e.EventDate >= CURDATE()
            GROUP BY e.EventID, e.EventName, e.EventDate, e.StartTime, e.Location
            ORDER BY e.EventDate ASC, e.StartTime ASC
            LIMIT 6`,
      ),
      pool.query(
        `SELECT e.EventID AS id, e.EventName AS title,
              DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
              TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
              e.Location AS location
            FROM events e
            WHERE e.EventDate >= CURDATE()
              AND e.EventDate < DATE_ADD(CURDATE(), INTERVAL 7 DAY)
            ORDER BY e.EventDate ASC, e.StartTime ASC
            LIMIT 10`,
      ),
      pool.execute(
        `SELECT DISTINCT n.NotificationID AS id, n.Message AS message,
              e.EventName AS event_title, n.Timestamp AS timestamp,
              COALESCE(n.IsRead, 0) AS is_read
            FROM notifications n
            JOIN eventparticipants ep ON ep.EventID = n.EventID
            JOIN events e ON e.EventID = n.EventID
            WHERE ep.ParticipantID = ?
            ORDER BY n.Timestamp DESC
            LIMIT 5`,
        [participantId],
      ),
    ]);

    const stats = statsRows[0] || {};
    return response.json({
      ok: true,
      data: {
        stats: {
          tickets: Number(stats.tickets) || 0,
          upcoming: Number(stats.upcoming) || 0,
          avg_rating: Number(stats.avg_rating) || 0,
          unread: Number(stats.unread) || 0,
        },
        nextEvent: nextEventRows[0] || null,
        featured,
        weekEvents,
        notifications,
      },
    });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load your dashboard. Please try again.",
    );
  }
});

router.get("/admin/dashboard", async (request, response) => {
  const authorization = request.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!token) {
    return response
      .status(401)
      .json({ ok: false, error: "Sign in to continue." });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { issuer: "eventhub-api" });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return response
        .status(401)
        .json({ ok: false, error: "Your session has expired. Sign in again." });
    }
    return errorResponse(
      response,
      error,
      "Could not verify your session. Please sign in again.",
    );
  }

  if (payload.role !== "admin") {
    return response
      .status(403)
      .json({ ok: false, error: "This dashboard is for administrators." });
  }

  try {
    const [adminRows] = await pool.execute(accountQueries.admin.byId, [
      payload.sub,
    ]);
    if (!adminRows[0] || !adminRows[0].isActive) {
      return response.status(401).json({
        ok: false,
        error: "Your account is unavailable. Sign in again.",
      });
    }

    const [[statsRows], [revenueByMonth], [topEvents], [recentActivity]] =
      await Promise.all([
        pool.query(
          `SELECT
            (SELECT COUNT(*) FROM events) AS total_events,
            (SELECT COUNT(*) FROM organizers) AS total_organizers,
            (SELECT COUNT(*) FROM participants) AS total_participants,
            (SELECT COALESCE(SUM(Quantity), 0) FROM tickets
              WHERE Status IN ('paid', 'used')) AS tickets_sold,
            (SELECT COALESCE(SUM(Amount), 0) FROM payments
              WHERE Status IN ('completed', 'refunded')) AS total_revenue,
            (SELECT COUNT(*) FROM notifications) AS total_notifications,
            (SELECT COUNT(*) FROM auditlogs) AS total_activity,
            (SELECT COUNT(*) FROM events WHERE EventDate >= CURDATE()) AS upcoming_events`,
        ),
        pool.query(
          `SELECT DATE_FORMAT(PaidAt, '%Y-%m') AS month_key,
              DATE_FORMAT(PaidAt, '%b %Y') AS month_label,
              COALESCE(SUM(Amount), 0) AS revenue
            FROM payments
            WHERE Status IN ('completed', 'refunded')
              AND PaidAt >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)
            GROUP BY DATE_FORMAT(PaidAt, '%Y-%m'), DATE_FORMAT(PaidAt, '%b %Y')
            ORDER BY month_key ASC`,
        ),
        pool.query(
          `SELECT e.EventID AS id, e.EventName AS title, e.Location AS location,
              COALESCE(t.tickets_sold, 0) AS tickets_sold,
              COALESCE(p.revenue, 0) AS revenue
            FROM events e
            LEFT JOIN (
              SELECT EventID, SUM(Quantity) AS tickets_sold
              FROM tickets
              WHERE Status IN ('paid', 'used')
              GROUP BY EventID
            ) t ON t.EventID = e.EventID
            LEFT JOIN (
              SELECT t.EventID, SUM(p.Amount) AS revenue
              FROM payments p
              JOIN tickets t ON t.TicketID = p.TicketID
              WHERE p.Status IN ('completed', 'refunded')
              GROUP BY t.EventID
            ) p ON p.EventID = e.EventID
            ORDER BY revenue DESC, tickets_sold DESC, e.EventDate DESC
            LIMIT 5`,
        ),
        pool.query(
          `SELECT AuditLogID AS id, ActorName AS actor_name,
              ActorEmail AS actor_email, Action AS action,
              StatusCode AS status_code
            FROM auditlogs
            ORDER BY CreatedAt DESC, AuditLogID DESC
            LIMIT 8`,
        ),
      ]);

    const rawStats = statsRows[0] || {};
    const stats = Object.fromEntries(
      Object.entries(rawStats).map(([key, value]) => [
        key,
        key === "total_revenue" ? Number(value) || 0 : Number(value) || 0,
      ]),
    );

    return response.json({
      ok: true,
      data: {
        stats,
        revenueByMonth: revenueByMonth.map((item) => ({
          ...item,
          revenue: Number(item.revenue) || 0,
        })),
        topEvents: topEvents.map((event) => ({
          ...event,
          id: Number(event.id),
          tickets_sold: Number(event.tickets_sold) || 0,
          revenue: Number(event.revenue) || 0,
        })),
        recentActivity,
      },
    });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load the admin dashboard. Please try again.",
    );
  }
});

router.get("/admin/audit-logs", async (request, response) => {
  const session = requireSession(request, response, "admin");
  if (!session) return;

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(request.query.limit, 10) || 40),
  );
  const offset = Math.max(0, Number.parseInt(request.query.offset, 10) || 0);
  const query = String(request.query.q || "").trim();
  const search = `%${query}%`;
  const searchFilter = query
    ? "WHERE ActorName LIKE ? OR ActorEmail LIKE ? OR Action LIKE ? OR Route LIKE ?"
    : "";
  const searchParams = query ? [search, search, search, search] : [];

  try {
    const [adminRows] = await pool.execute(accountQueries.admin.byId, [
      session.sub,
    ]);
    if (!adminRows[0] || !adminRows[0].isActive) {
      return response.status(401).json({
        ok: false,
        error: "Your account is unavailable. Sign in again.",
      });
    }

    const [[countRows], [logs]] = await Promise.all([
      pool.execute(
        `SELECT COUNT(*) AS total FROM auditlogs ${searchFilter}`,
        searchParams,
      ),
      pool.execute(
        `SELECT AuditLogID AS id, ActorRole AS actor_role,
            ActorID AS actor_id, ActorName AS actor_name,
            ActorEmail AS actor_email, Action AS action,
            HttpMethod AS http_method, Route AS route,
            StatusCode AS status_code, IpAddress AS ip_address,
            UserAgent AS user_agent, CreatedAt AS created_at
          FROM auditlogs ${searchFilter}
          ORDER BY CreatedAt DESC, AuditLogID DESC
          LIMIT ? OFFSET ?`,
        [...searchParams, limit, offset],
      ),
    ]);

    return response.json({
      ok: true,
      data: { logs, total: Number(countRows[0]?.total) || 0 },
    });
  } catch (error) {
    return errorResponse(
      response,
      error,
      "Could not load activity. Please try again.",
    );
  }
});

router.get("/me", async (request, response) => {
  const authorization = request.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!token)
    return response
      .status(401)
      .json({ ok: false, error: "Sign in to continue." });

  try {
    const payload = jwt.verify(token, jwtSecret, { issuer: "eventhub-api" });
    if (!roles.includes(payload.role)) {
      return response
        .status(401)
        .json({ ok: false, error: "Your session is invalid. Sign in again." });
    }
    const [rows] = await pool.execute(accountQueries[payload.role].byId, [
      payload.sub,
    ]);
    const account = rows[0];
    if (!account || (payload.role === "admin" && !account.isActive)) {
      return response.status(401).json({
        ok: false,
        error: "Your account is unavailable. Sign in again.",
      });
    }
    return response.json({
      ok: true,
      data: { user: publicUser(account, payload.role) },
    });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return response
        .status(401)
        .json({ ok: false, error: "Your session has expired. Sign in again." });
    }
    return errorResponse(
      response,
      error,
      "Could not load your account. Please try again.",
    );
  }
});

router.requireSession = requireSession;

module.exports = router;
