const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const bcrypt = require("bcryptjs");
const express = require("express");
const multer = require("multer");
const pool = require("./db");
const authRoutes = require("./auth");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});
const uploadDirectory = path.join(__dirname, "uploads");

function fail(response, error, message) {
  if (error.status)
    return response
      .status(error.status)
      .json({ ok: false, error: error.message });
  console.error(`${message}:`, error.message);
  return response.status(500).json({ ok: false, error: message });
}

function invalid(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function organizerRoute(work) {
  return async (request, response) => {
    const session = authRoutes.requireSession(request, response, "organizer");
    if (!session) return;
    try {
      return await work(request, response, Number(session.sub));
    } catch (error) {
      return fail(response, error, "Organizer request failed.");
    }
  };
}

async function requireOwnedEvent(organizerId, eventId, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT e.EventID AS id, e.EventName AS title, e.Description AS description,
        e.EventDate AS event_date, e.StartTime AS start_time,
        e.EndTime AS end_time, e.Location AS location
      FROM eventorganizers eo
      JOIN events e ON e.EventID = eo.EventID
      WHERE eo.OrganizerID = ? AND e.EventID = ? LIMIT 1`,
    [organizerId, eventId],
  );
  if (!rows[0])
    throw invalid("Event not found or not assigned to this organizer.", 404);
  return rows[0];
}

async function eventTicketStats(eventId) {
  const [[stats]] = await pool.execute(
    `SELECT COALESCE(SUM(CASE WHEN t.Status IN ('paid', 'used') THEN t.Quantity ELSE 0 END), 0) AS tickets,
        COALESCE(SUM(CASE WHEN p.Status = 'completed' THEN p.Amount WHEN p.Status = 'refunded' THEN p.Amount ELSE 0 END), 0) AS revenue
      FROM tickets t LEFT JOIN payments p ON p.TicketID = t.TicketID
      WHERE t.EventID = ?`,
    [eventId],
  );
  return {
    tickets: Number(stats.tickets) || 0,
    revenue: Number(stats.revenue) || 0,
  };
}

async function createTicket(
  connection,
  { eventId, ticketTypeId, participantId, quantity, method },
) {
  const [types] = await connection.execute(
    `SELECT TicketTypeID, EventID, Price, QuantityTotal, QuantitySold, IsActive,
        SaleStart, SaleEnd
      FROM tickettypes WHERE TicketTypeID = ? AND EventID = ? FOR UPDATE`,
    [ticketTypeId, eventId],
  );
  const type = types[0];
  if (!type || !type.IsActive)
    throw invalid("This ticket type is not available.", 404);
  if (
    (type.SaleStart && new Date(type.SaleStart) > new Date()) ||
    (type.SaleEnd && new Date(type.SaleEnd) < new Date())
  ) {
    throw invalid("Ticket sales are not open for this type.", 409);
  }
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    type.QuantitySold + quantity > type.QuantityTotal
  ) {
    throw invalid("The requested quantity is not available.", 409);
  }
  const [participants] = await connection.execute(
    "SELECT ParticipantID FROM participants WHERE ParticipantID = ? LIMIT 1",
    [participantId],
  );
  if (!participants[0]) throw invalid("Participant not found.", 404);

  const code = `TKT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
  const amount = Number(type.Price) * quantity;
  const [ticket] = await connection.execute(
    "INSERT INTO tickets (TicketCode, TicketTypeID, ParticipantID, EventID, Quantity, TotalPrice, Status, PaidAt) VALUES (?, ?, ?, ?, ?, ?, 'paid', NOW())",
    [code, ticketTypeId, participantId, eventId, quantity, amount],
  );
  await connection.execute(
    "UPDATE tickettypes SET QuantitySold = QuantitySold + ? WHERE TicketTypeID = ?",
    [quantity, ticketTypeId],
  );
  await connection.execute(
    "INSERT INTO payments (TicketID, Amount, Method, Status) VALUES (?, ?, ?, 'completed')",
    [ticket.insertId, amount, method],
  );
  return { id: ticket.insertId, code, amount };
}

router.get(
  "/organizer/dashboard",
  organizerRoute(async (_request, response, organizerId) => {
    const [[statsRows], [recentEvents]] = await Promise.all([
      pool.execute(
        `SELECT COUNT(DISTINCT e.EventID) AS events,
          (SELECT COALESCE(SUM(t.Quantity), 0) FROM tickets t
            JOIN eventorganizers eo2 ON eo2.EventID = t.EventID
            WHERE eo2.OrganizerID = ? AND t.Status IN ('paid','used')) AS tickets,
          (SELECT COALESCE(SUM(p.Amount), 0) FROM payments p
            JOIN tickets t ON t.TicketID = p.TicketID
            JOIN eventorganizers eo2 ON eo2.EventID = t.EventID
            WHERE eo2.OrganizerID = ? AND p.Status IN ('completed','refunded')) AS revenue,
          (SELECT COUNT(DISTINCT t.ParticipantID) FROM tickets t
            JOIN eventorganizers eo2 ON eo2.EventID = t.EventID
            WHERE eo2.OrganizerID = ? AND t.Status IN ('paid','reserved','used')) AS participants,
          COUNT(DISTINCT CASE WHEN e.EventDate >= CURDATE() THEN e.EventID END) AS upcoming
        FROM eventorganizers eo JOIN events e ON e.EventID = eo.EventID
        WHERE eo.OrganizerID = ?`,
        [organizerId, organizerId, organizerId, organizerId],
      ),
      pool.execute(
        `SELECT e.EventID AS id, e.EventName AS title,
          DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
          TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
          e.Location AS location,
          COALESCE(t.tickets, 0) AS tickets, COALESCE(p.revenue, 0) AS revenue
        FROM eventorganizers eo JOIN events e ON e.EventID = eo.EventID
        LEFT JOIN (SELECT EventID, SUM(Quantity) AS tickets FROM tickets WHERE Status IN ('paid','used') GROUP BY EventID) t ON t.EventID = e.EventID
        LEFT JOIN (SELECT t.EventID, SUM(p.Amount) AS revenue FROM tickets t JOIN payments p ON p.TicketID = t.TicketID WHERE p.Status IN ('completed','refunded') GROUP BY t.EventID) p ON p.EventID = e.EventID
        WHERE eo.OrganizerID = ? ORDER BY e.EventDate DESC LIMIT 5`,
        [organizerId],
      ),
    ]);
    const raw = statsRows[0] || {};
    return response.json({
      ok: true,
      data: {
        stats: Object.fromEntries(
          Object.entries(raw).map(([key, value]) => [key, Number(value) || 0]),
        ),
        recentEvents,
      },
    });
  }),
);

router.get(
  "/organizer/events",
  organizerRoute(async (_request, response, organizerId) => {
    const [events] = await pool.execute(
      `SELECT e.EventID AS id, e.EventName AS title, e.Description AS description,
        DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
        TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
        TIME_FORMAT(e.EndTime, '%H:%i:%s') AS end_time, e.Location AS location,
        COALESCE(t.tickets, 0) AS tickets, COALESCE(p.revenue, 0) AS revenue
      FROM eventorganizers eo JOIN events e ON e.EventID = eo.EventID
      LEFT JOIN (SELECT EventID, SUM(Quantity) AS tickets FROM tickets WHERE Status IN ('paid','used') GROUP BY EventID) t ON t.EventID = e.EventID
      LEFT JOIN (SELECT t.EventID, SUM(p.Amount) AS revenue FROM tickets t JOIN payments p ON p.TicketID = t.TicketID WHERE p.Status IN ('completed','refunded') GROUP BY t.EventID) p ON p.EventID = e.EventID
      WHERE eo.OrganizerID = ? ORDER BY e.EventDate DESC, e.EventID DESC`,
      [organizerId],
    );
    return response.json({ ok: true, data: { events } });
  }),
);

router.post(
  "/organizer/events",
  organizerRoute(async (request, response, organizerId) => {
    const values = request.body || {};
    const eventName = String(values.eventName || values.name || "").trim();
    const eventDate = String(values.eventDate || "").trim();
    const startTime = String(values.startTime || "").trim();
    const endTime = String(values.endTime || "").trim();
    const location = String(values.location || "").trim();
    if (!eventName || !eventDate || !startTime || !endTime || !location)
      throw invalid("Complete the event name, date, times, and location.");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [created] = await connection.execute(
        "INSERT INTO events (EventName, Description, EventDate, StartTime, EndTime, Location) VALUES (?, ?, ?, ?, ?, ?)",
        [
          eventName,
          String(values.description || "").trim() || null,
          eventDate,
          startTime,
          endTime,
          location,
        ],
      );
      await connection.execute(
        "INSERT INTO eventorganizers (EventID, OrganizerID) VALUES (?, ?)",
        [created.insertId, organizerId],
      );
      await connection.commit();
      return response
        .status(201)
        .json({ ok: true, data: { id: created.insertId } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }),
);

router.put(
  "/organizer/events/:id",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.id);
    const values = request.body || {};
    const eventName = String(values.eventName || values.name || "").trim();
    const eventDate = String(values.eventDate || "").trim();
    const startTime = String(values.startTime || "").trim();
    const endTime = String(values.endTime || "").trim();
    const location = String(values.location || "").trim();
    if (!eventName || !eventDate || !startTime || !endTime || !location)
      throw invalid("Complete all required event fields.");
    await pool.execute(
      "UPDATE events SET EventName = ?, Description = ?, EventDate = ?, StartTime = ?, EndTime = ?, Location = ? WHERE EventID = ?",
      [
        eventName,
        String(values.description || "").trim() || null,
        eventDate,
        startTime,
        endTime,
        location,
        request.params.id,
      ],
    );
    return response.json({ ok: true });
  }),
);

router.delete(
  "/organizer/events/:id",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.id);
    await pool.execute("DELETE FROM events WHERE EventID = ?", [
      request.params.id,
    ]);
    return response.json({ ok: true });
  }),
);

router.get(
  "/organizer/participants",
  organizerRoute(async (request, response, organizerId) => {
    const query = String(request.query.q || "").trim();
    const filter = query
      ? "AND (p.FirstName LIKE ? OR p.LastName LIKE ? OR p.Email LIKE ?)"
      : "";
    const params = query
      ? [organizerId, `%${query}%`, `%${query}%`, `%${query}%`]
      : [organizerId];
    const [participants] = await pool.execute(
      `SELECT p.ParticipantID AS id, p.FirstName AS first_name,
        p.LastName AS last_name, p.Email AS email,
        p.ContactNumber AS contact_number,
        COUNT(DISTINCT ep.EventID) AS event_count,
        COUNT(DISTINCT t.TicketID) AS ticket_count,
        GROUP_CONCAT(DISTINCT e.EventName ORDER BY e.EventName SEPARATOR ', ') AS event_names
      FROM participants p
      JOIN eventparticipants ep ON ep.ParticipantID = p.ParticipantID
      JOIN eventorganizers eo ON eo.EventID = ep.EventID AND eo.OrganizerID = ?
      JOIN events e ON e.EventID = ep.EventID
      LEFT JOIN tickets t ON t.ParticipantID = p.ParticipantID AND t.EventID = ep.EventID
      WHERE 1 = 1 ${filter}
      GROUP BY p.ParticipantID, p.FirstName, p.LastName, p.Email, p.ContactNumber
      ORDER BY p.LastName, p.FirstName`,
      params,
    );
    return response.json({ ok: true, data: { participants } });
  }),
);

router.get(
  "/organizer/events/:eventId/participants",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const [participants] = await pool.execute(
      `SELECT p.ParticipantID AS id, p.FirstName AS first_name,
        p.LastName AS last_name, p.Email AS email,
        p.ContactNumber AS contact_number
      FROM eventparticipants ep JOIN participants p ON p.ParticipantID = ep.ParticipantID
      WHERE ep.EventID = ? ORDER BY p.LastName, p.FirstName`,
      [request.params.eventId],
    );
    return response.json({ ok: true, data: { participants } });
  }),
);

router.post(
  "/organizer/participants",
  organizerRoute(async (request, response, organizerId) => {
    const values = request.body || {};
    const firstName = String(values.firstName || "").trim();
    const lastName = String(values.lastName || "").trim();
    const email = String(values.email || "")
      .trim()
      .toLowerCase();
    const contactNumber = String(values.contactNumber || "").trim();
    const password = String(
      values.password || crypto.randomBytes(12).toString("base64url"),
    );
    if (!firstName || !lastName || !email)
      throw invalid("Enter a participant name and email.");
    if (password.length < 8)
      throw invalid("Password must contain at least 8 characters.");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [created] = await connection.execute(
        "INSERT INTO participants (FirstName, LastName, ContactNumber, Email, PasswordHash) VALUES (?, ?, ?, ?, ?)",
        [
          firstName,
          lastName,
          contactNumber || null,
          email,
          await bcrypt.hash(password, 12),
        ],
      );
      if (values.eventId) {
        await requireOwnedEvent(organizerId, values.eventId, connection);
        await connection.execute(
          "INSERT INTO eventparticipants (EventID, ParticipantID) VALUES (?, ?)",
          [values.eventId, created.insertId],
        );
      }
      await connection.commit();
      return response
        .status(201)
        .json({ ok: true, data: { id: created.insertId } });
    } catch (error) {
      await connection.rollback();
      if (error.code === "ER_DUP_ENTRY")
        throw invalid("An account with this email already exists.", 409);
      throw error;
    } finally {
      connection.release();
    }
  }),
);

router.put(
  "/organizer/participants/:id",
  organizerRoute(async (request, response, organizerId) => {
    const values = request.body || {};
    const firstName = String(values.firstName || "").trim();
    const lastName = String(values.lastName || "").trim();
    const email = String(values.email || "")
      .trim()
      .toLowerCase();
    const contactNumber = String(values.contactNumber || "").trim();
    const [links] = await pool.execute(
      "SELECT 1 FROM eventparticipants ep JOIN eventorganizers eo ON eo.EventID = ep.EventID WHERE ep.ParticipantID = ? AND eo.OrganizerID = ? LIMIT 1",
      [request.params.id, organizerId],
    );
    if (!links[0])
      throw invalid("Participant not found for this organizer.", 404);
    if (!firstName || !lastName || !email)
      throw invalid("Enter a participant name and email.");
    await pool.execute(
      "UPDATE participants SET FirstName = ?, LastName = ?, Email = ?, ContactNumber = ? WHERE ParticipantID = ?",
      [firstName, lastName, email, contactNumber || null, request.params.id],
    );
    if (String(values.password || "")) {
      if (String(values.password).length < 8)
        throw invalid("Password must contain at least 8 characters.");
      await pool.execute(
        "UPDATE participants SET PasswordHash = ? WHERE ParticipantID = ?",
        [await bcrypt.hash(String(values.password), 12), request.params.id],
      );
    }
    return response.json({ ok: true });
  }),
);

router.delete(
  "/organizer/participants/:id",
  organizerRoute(async (request, response, organizerId) => {
    const [result] = await pool.execute(
      `DELETE ep FROM eventparticipants ep
      JOIN eventorganizers eo ON eo.EventID = ep.EventID
      WHERE ep.ParticipantID = ? AND eo.OrganizerID = ?`,
      [request.params.id, organizerId],
    );
    if (!result.affectedRows)
      throw invalid("Participant not found for this organizer.", 404);
    return response.json({ ok: true });
  }),
);

router.get(
  "/organizer/events/:eventId/ticket-types",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const [ticketTypes] = await pool.execute(
      `SELECT TicketTypeID AS id, TicketName AS name, Price AS price,
        QuantityTotal AS quantity_total, QuantitySold AS quantity_sold,
        Description AS description, IsActive AS active
      FROM tickettypes WHERE EventID = ? ORDER BY CreatedAt DESC`,
      [request.params.eventId],
    );
    return response.json({ ok: true, data: { ticketTypes } });
  }),
);

router.post(
  "/organizer/events/:eventId/ticket-types",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const values = request.body || {};
    const name = String(values.name || "").trim();
    const price = Number(values.price);
    const quantityTotal = Number(values.quantityTotal);
    if (
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isSafeInteger(quantityTotal) ||
      quantityTotal < 1
    )
      throw invalid("Enter a ticket name, valid price, and quantity.");
    const [result] = await pool.execute(
      "INSERT INTO tickettypes (EventID, TicketName, Price, QuantityTotal, Description, IsActive) VALUES (?, ?, ?, ?, ?, 1)",
      [
        request.params.eventId,
        name,
        price,
        quantityTotal,
        String(values.description || "").trim() || null,
      ],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  }),
);

router.get(
  "/organizer/events/:eventId/tickets",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const [tickets] = await pool.execute(
      `SELECT t.TicketID AS id, t.TicketCode AS code, t.Quantity AS quantity,
        t.TotalPrice AS total_price, t.Status AS status,
        tt.TicketName AS ticket_name,
        CONCAT(p.FirstName, ' ', p.LastName) AS participant_name
      FROM tickets t JOIN tickettypes tt ON tt.TicketTypeID = t.TicketTypeID
      JOIN participants p ON p.ParticipantID = t.ParticipantID
      WHERE t.EventID = ? ORDER BY t.IssuedAt DESC`,
      [request.params.eventId],
    );
    return response.json({ ok: true, data: { tickets } });
  }),
);

router.put(
  "/organizer/ticket-types/:id",
  organizerRoute(async (request, response, organizerId) => {
    const values = request.body || {};
    const [types] = await pool.execute(
      "SELECT tt.TicketTypeID FROM tickettypes tt JOIN eventorganizers eo ON eo.EventID = tt.EventID WHERE tt.TicketTypeID = ? AND eo.OrganizerID = ? LIMIT 1",
      [request.params.id, organizerId],
    );
    if (!types[0]) throw invalid("Ticket type not found.", 404);
    const name = String(values.name || "").trim();
    const price = Number(values.price);
    const quantityTotal = Number(values.quantityTotal);
    if (
      !name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isSafeInteger(quantityTotal) ||
      quantityTotal < 1
    )
      throw invalid("Enter a valid name, price, and quantity.");
    await pool.execute(
      "UPDATE tickettypes SET TicketName = ?, Price = ?, QuantityTotal = ?, Description = ? WHERE TicketTypeID = ?",
      [
        name,
        price,
        quantityTotal,
        String(values.description || "").trim() || null,
        request.params.id,
      ],
    );
    return response.json({ ok: true });
  }),
);

router.delete(
  "/organizer/ticket-types/:id",
  organizerRoute(async (request, response, organizerId) => {
    const [result] = await pool.execute(
      `UPDATE tickettypes tt JOIN eventorganizers eo ON eo.EventID = tt.EventID
      SET tt.IsActive = 0 WHERE tt.TicketTypeID = ? AND eo.OrganizerID = ?`,
      [request.params.id, organizerId],
    );
    if (!result.affectedRows) throw invalid("Ticket type not found.", 404);
    return response.json({ ok: true });
  }),
);

router.post(
  "/organizer/tickets/issue",
  organizerRoute(async (request, response, organizerId) => {
    const values = request.body || {};
    await requireOwnedEvent(organizerId, values.eventId);
    const quantity = Number(values.quantity);
    const method = String(values.method || "cash").toLowerCase();
    if (!["cash", "card", "gcash", "paymaya", "bank", "other"].includes(method))
      throw invalid("Choose a valid payment method.");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const ticket = await createTicket(connection, {
        eventId: Number(values.eventId),
        ticketTypeId: Number(values.ticketTypeId),
        participantId: Number(values.participantId),
        quantity,
        method,
      });
      await connection.commit();
      return response.status(201).json({ ok: true, data: ticket });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }),
);

router.post(
  "/organizer/tickets/:id/refund",
  organizerRoute(async (request, response, organizerId) => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        `SELECT t.TicketID, t.EventID, t.TicketTypeID, t.Quantity, t.TotalPrice, t.Status
        FROM tickets t JOIN eventorganizers eo ON eo.EventID = t.EventID
        WHERE t.TicketID = ? AND eo.OrganizerID = ? FOR UPDATE`,
        [request.params.id, organizerId],
      );
      const ticket = rows[0];
      if (!ticket) throw invalid("Ticket not found.", 404);
      if (!["paid", "reserved"].includes(ticket.Status))
        throw invalid("This ticket cannot be refunded.", 409);
      await connection.execute(
        "UPDATE tickets SET Status = 'cancelled' WHERE TicketID = ?",
        [ticket.TicketID],
      );
      await connection.execute(
        "INSERT INTO payments (TicketID, Amount, Method, Status) VALUES (?, ?, 'other', 'refunded')",
        [ticket.TicketID, -Number(ticket.TotalPrice)],
      );
      await connection.execute(
        "UPDATE tickettypes SET QuantitySold = GREATEST(0, QuantitySold - ?) WHERE TicketTypeID = ?",
        [ticket.Quantity, ticket.TicketTypeID],
      );
      await connection.commit();
      return response.json({ ok: true });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }),
);

router.post(
  "/participants/check_in.php",
  organizerRoute(async (request, response, organizerId) => {
    const ticketId = Number(request.body?.ticketID || request.body?.ticketId);
    if (!Number.isSafeInteger(ticketId) || ticketId < 1)
      throw invalid("Provide a valid ticket.");
    const [result] = await pool.execute(
      `UPDATE tickets t JOIN eventorganizers eo ON eo.EventID = t.EventID
      SET t.Status = 'used', t.UsedAt = NOW()
      WHERE t.TicketID = ? AND eo.OrganizerID = ? AND t.Status = 'paid'`,
      [ticketId, organizerId],
    );
    if (!result.affectedRows)
      throw invalid("Paid ticket not found for this organizer.", 404);
    return response.json({ ok: true, data: { checkedIn: true } });
  }),
);

router.get(
  "/organizer/payments",
  organizerRoute(async (_request, response, organizerId) => {
    const [payments] = await pool.execute(
      `SELECT p.PaymentID AS id, p.Amount AS amount, p.Method AS method,
        p.Status AS status, p.PaidAt AS paid_at, e.EventName AS event_title,
        CONCAT(person.FirstName, ' ', person.LastName) AS participant_name,
        t.TicketCode AS ticket_code
      FROM payments p JOIN tickets t ON t.TicketID = p.TicketID
      JOIN events e ON e.EventID = t.EventID
      JOIN eventorganizers eo ON eo.EventID = e.EventID
      JOIN participants person ON person.ParticipantID = t.ParticipantID
      WHERE eo.OrganizerID = ? ORDER BY p.PaidAt DESC, p.PaymentID DESC`,
      [organizerId],
    );
    return response.json({ ok: true, data: { payments } });
  }),
);

router.get(
  "/organizer/weekly",
  organizerRoute(async (request, response, organizerId) => {
    const start = String(request.query.start || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start))
      throw invalid("Provide a week start date.");
    const [events] = await pool.execute(
      `SELECT e.EventID AS id, e.EventName AS title,
        DATE_FORMAT(e.EventDate, '%Y-%m-%d') AS event_date,
        TIME_FORMAT(e.StartTime, '%H:%i:%s') AS start_time,
        e.Location AS location
      FROM eventorganizers eo JOIN events e ON e.EventID = eo.EventID
      WHERE eo.OrganizerID = ? AND e.EventDate >= ?
        AND e.EventDate < DATE_ADD(?, INTERVAL 7 DAY)
      ORDER BY e.EventDate, e.StartTime`,
      [organizerId, start, start],
    );
    return response.json({ ok: true, data: { events } });
  }),
);

router.get(
  "/organizer/earnings",
  organizerRoute(async (request, response, organizerId) => {
    const start = String(request.query.start || "1000-01-01");
    const end = String(request.query.end || "9999-12-31");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end))
      throw invalid("Use YYYY-MM-DD dates.");
    const [payments] = await pool.execute(
      `SELECT p.PaymentID AS id, p.Amount AS amount, p.Method AS method,
        p.Status AS status, p.PaidAt AS paid_at, e.EventName AS event_name,
        CONCAT(person.FirstName, ' ', person.LastName) AS participant_name,
        t.TicketCode AS ticket_code
      FROM payments p JOIN tickets t ON t.TicketID = p.TicketID
      JOIN events e ON e.EventID = t.EventID
      JOIN eventorganizers eo ON eo.EventID = e.EventID
      JOIN participants person ON person.ParticipantID = t.ParticipantID
      WHERE eo.OrganizerID = ? AND DATE(p.PaidAt) BETWEEN ? AND ?
      ORDER BY p.PaidAt DESC`,
      [organizerId, start, end],
    );
    const completed = payments.filter((item) => item.status === "completed");
    return response.json({
      ok: true,
      data: {
        payments,
        total: completed.reduce(
          (sum, item) => sum + Number(item.amount || 0),
          0,
        ),
        completedCount: completed.length,
      },
    });
  }),
);

router.put(
  "/organizer/profile",
  organizerRoute(async (request, response, organizerId) => {
    const organizerName = String(request.body?.organizerName || "").trim();
    const email = String(request.body?.email || "")
      .trim()
      .toLowerCase();
    const contactNumber = String(request.body?.contactNumber || "").trim();
    if (!organizerName || !email)
      throw invalid("Enter an organizer name and email.");
    try {
      await pool.execute(
        "UPDATE organizers SET OrganizerName = ?, Email = ?, ContactNumber = ? WHERE OrganizerID = ?",
        [organizerName, email, contactNumber || null, organizerId],
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY")
        throw invalid("An account with this email already exists.", 409);
      throw error;
    }
    return response.json({ ok: true });
  }),
);

router.get(
  "/organizer/events/:eventId/resources",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const [resources] = await pool.execute(
      `SELECT ResourceID AS id, ResourceName AS name, Description AS description,
        ResourceFile AS file, UploadedAt AS uploaded_at
      FROM eventresources WHERE EventID = ? ORDER BY UploadedAt DESC`,
      [request.params.eventId],
    );
    return response.json({ ok: true, data: { resources } });
  }),
);

router.post(
  "/organizer/events/:eventId/resources",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    upload.single("file")(request, response, async (uploadError) => {
      if (uploadError)
        return fail(response, uploadError, "Could not upload resource.");
      if (!request.file)
        return response
          .status(400)
          .json({ ok: false, error: "Select a file to upload." });
      try {
        await fs.mkdir(uploadDirectory, { recursive: true });
        const safeName = path
          .basename(request.file.originalname)
          .replace(/[^a-zA-Z0-9._-]/g, "_");
        const storedName = `${crypto.randomUUID()}-${safeName}`;
        await fs.writeFile(
          path.join(uploadDirectory, storedName),
          request.file.buffer,
        );
        const [result] = await pool.execute(
          "INSERT INTO eventresources (EventID, ResourceName, Description, ResourceFile) VALUES (?, ?, ?, ?)",
          [
            request.params.eventId,
            String(request.body.name || safeName).slice(0, 255),
            String(request.body.description || "").trim() || null,
            `/uploads/${storedName}`,
          ],
        );
        return response
          .status(201)
          .json({ ok: true, data: { id: result.insertId } });
      } catch (error) {
        return fail(response, error, "Could not save resource.");
      }
    });
  }),
);

router.delete(
  "/organizer/resources/:id",
  organizerRoute(async (request, response, organizerId) => {
    const [rows] = await pool.execute(
      `SELECT r.ResourceID, r.ResourceFile FROM eventresources r
      JOIN eventorganizers eo ON eo.EventID = r.EventID
      WHERE r.ResourceID = ? AND eo.OrganizerID = ? LIMIT 1`,
      [request.params.id, organizerId],
    );
    if (!rows[0]) throw invalid("Resource not found.", 404);
    await pool.execute("DELETE FROM eventresources WHERE ResourceID = ?", [
      request.params.id,
    ]);
    if (rows[0].ResourceFile?.startsWith("/uploads/")) {
      await fs
        .unlink(path.join(__dirname, rows[0].ResourceFile.slice(1)))
        .catch(() => {});
    }
    return response.json({ ok: true });
  }),
);

router.get(
  "/organizer/events/:eventId/stickers",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const [stickers] = await pool.execute(
      `SELECT s.StickerID AS id, s.StickerName AS name, s.IconEmoji AS icon,
        s.ColorHex AS color, s.Description AS description,
        (es.EventStickerID IS NOT NULL) AS attached
      FROM stickers s
      LEFT JOIN eventstickers es ON es.StickerID = s.StickerID AND es.EventID = ?
      ORDER BY s.StickerName`,
      [request.params.eventId],
    );
    return response.json({ ok: true, data: { stickers } });
  }),
);

router.post(
  "/organizer/events/:eventId/notifications",
  organizerRoute(async (request, response, organizerId) => {
    await requireOwnedEvent(organizerId, request.params.eventId);
    const message = String(request.body?.message || "").trim();
    if (!message) throw invalid("Enter a notification message.");
    const [result] = await pool.execute(
      "INSERT INTO notifications (EventID, Message) VALUES (?, ?)",
      [request.params.eventId, message],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  }),
);

router.get(
  "/organizer/notifications",
  organizerRoute(async (_request, response, organizerId) => {
    const [notifications] = await pool.execute(
      `SELECT CONCAT('admin:', a.AdminNotificationID) AS id,
        a.Message AS message, 'EventHub announcement' AS event_title,
        a.CreatedAt AS timestamp,
        EXISTS(SELECT 1 FROM adminnotificationreads r
          WHERE r.AdminNotificationID = a.AdminNotificationID
            AND r.RecipientRole = 'organizer' AND r.RecipientID = ?) AS is_read
      FROM adminnotifications a
      WHERE a.TargetRole = 'all'
        OR (a.TargetRole = 'organizer' AND (a.TargetID IS NULL OR a.TargetID = ?))
      ORDER BY a.CreatedAt DESC, a.AdminNotificationID DESC`,
      [organizerId, organizerId],
    );
    return response.json({ ok: true, data: { notifications } });
  }),
);

router.post(
  "/organizer/notifications/:id/read",
  organizerRoute(async (request, response, organizerId) => {
    const [kind, rawId] = String(request.params.id).split(":");
    const id = Number(rawId);
    if (kind !== "admin" || !Number.isSafeInteger(id) || id < 1)
      throw invalid("Invalid notification.");
    const [result] = await pool.execute(
      `INSERT IGNORE INTO adminnotificationreads (AdminNotificationID, RecipientRole, RecipientID)
      SELECT AdminNotificationID, 'organizer', ? FROM adminnotifications
      WHERE AdminNotificationID = ? AND (TargetRole = 'all' OR (TargetRole = 'organizer' AND (TargetID IS NULL OR TargetID = ?)))`,
      [organizerId, id, organizerId],
    );
    if (!result.affectedRows) throw invalid("Notification not found.", 404);
    return response.json({ ok: true });
  }),
);

router.post(
  "/organizer/notifications/read-all",
  organizerRoute(async (_request, response, organizerId) => {
    await pool.execute(
      `INSERT IGNORE INTO adminnotificationreads (AdminNotificationID, RecipientRole, RecipientID)
      SELECT AdminNotificationID, 'organizer', ? FROM adminnotifications
      WHERE TargetRole = 'all' OR (TargetRole = 'organizer' AND (TargetID IS NULL OR TargetID = ?))`,
      [organizerId, organizerId],
    );
    return response.json({ ok: true });
  }),
);

module.exports = router;
