const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const express = require("express");
const pool = require("./db");
const authRoutes = require("./auth");

const router = express.Router();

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

function participantRoute(work) {
  return async (request, response) => {
    const session = authRoutes.requireSession(request, response, "participant");
    if (!session) return;
    try {
      return await work(request, response, Number(session.sub));
    } catch (error) {
      return fail(response, error, "Participant request failed.");
    }
  };
}

async function buyTicket(
  connection,
  { eventId, ticketTypeId, participantId, quantity, method },
) {
  const [types] = await connection.execute(
    `SELECT TicketTypeID, Price, QuantityTotal, QuantitySold, IsActive, SaleStart, SaleEnd
      FROM tickettypes WHERE TicketTypeID = ? AND EventID = ? FOR UPDATE`,
    [ticketTypeId, eventId],
  );
  const type = types[0];
  if (!type || !type.IsActive)
    throw invalid("This ticket type is not available.", 404);
  if (
    (type.SaleStart && new Date(type.SaleStart) > new Date()) ||
    (type.SaleEnd && new Date(type.SaleEnd) < new Date())
  )
    throw invalid("Ticket sales are not open for this type.", 409);
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    type.QuantitySold + quantity > type.QuantityTotal
  )
    throw invalid("The requested quantity is not available.", 409);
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

router.post(
  "/participant/tickets/buy",
  participantRoute(async (request, response, participantId) => {
    const values = request.body || {};
    const eventId = Number(values.eventId);
    const ticketTypeId = Number(values.ticketTypeId);
    const quantity = Number(values.quantity);
    const method = String(values.method || "cash").toLowerCase();
    if (!Number.isSafeInteger(eventId) || !Number.isSafeInteger(ticketTypeId))
      throw invalid("Choose an event and ticket type.");
    if (!["cash", "card", "gcash", "paymaya", "bank", "other"].includes(method))
      throw invalid("Choose a valid payment method.");
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await buyTicket(connection, {
        eventId,
        ticketTypeId,
        participantId,
        quantity,
        method,
      });
      await connection.execute(
        "INSERT IGNORE INTO eventparticipants (EventID, ParticipantID) VALUES (?, ?)",
        [eventId, participantId],
      );
      await connection.commit();
      return response.status(201).json({ ok: true, data: result });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }),
);

router.post(
  "/participant/tickets/:id/cancel",
  participantRoute(async (request, response, participantId) => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        `SELECT TicketID, TicketTypeID, Quantity, TotalPrice, Status
        FROM tickets WHERE TicketID = ? AND ParticipantID = ? FOR UPDATE`,
        [request.params.id, participantId],
      );
      const ticket = rows[0];
      if (!ticket) throw invalid("Ticket not found.", 404);
      if (!["reserved", "paid"].includes(ticket.Status))
        throw invalid("This ticket cannot be cancelled.", 409);
      await connection.execute(
        "UPDATE tickets SET Status = 'cancelled' WHERE TicketID = ?",
        [ticket.TicketID],
      );
      if (ticket.Status === "paid") {
        const [[paid]] = await connection.execute(
          "SELECT COALESCE(SUM(Amount), 0) AS amount FROM payments WHERE TicketID = ? AND Status = 'completed'",
          [ticket.TicketID],
        );
        if (Number(paid.amount) > 0) {
          await connection.execute(
            "INSERT INTO payments (TicketID, Amount, Method, Status) VALUES (?, ?, 'other', 'refunded')",
            [ticket.TicketID, -Number(paid.amount)],
          );
        }
      }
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

router.get(
  "/participant/events/:eventId",
  participantRoute(async (request, response, participantId) => {
    const eventId = Number(request.params.eventId);
    const [[ticketTypes], [feedback]] = await Promise.all([
      pool.execute(
        `SELECT TicketTypeID AS id, TicketName AS name, Price AS price,
          QuantityTotal AS quantity_total, QuantitySold AS quantity_sold,
          Description AS description, IsActive AS active
        FROM tickettypes WHERE EventID = ? ORDER BY Price`,
        [eventId],
      ),
      pool.execute(
        `SELECT FeedbackID AS id, ParticipantID AS participant_id,
          Rating AS rating, FeedbackText AS text, FeedbackDate AS created_at
        FROM eventfeedback WHERE EventID = ? ORDER BY FeedbackDate DESC`,
        [eventId],
      ),
    ]);
    return response.json({ ok: true, data: { ticketTypes, feedback } });
  }),
);

router.get(
  "/participant/feedback",
  participantRoute(async (_request, response, participantId) => {
    const [feedback] = await pool.execute(
      `SELECT f.FeedbackID AS id, f.EventID AS event_id,
        e.EventName AS event_title, f.Rating AS rating,
        f.FeedbackText AS text, f.FeedbackDate AS created_at
      FROM eventfeedback f JOIN events e ON e.EventID = f.EventID
      WHERE f.ParticipantID = ? ORDER BY f.FeedbackDate DESC`,
      [participantId],
    );
    return response.json({ ok: true, data: { feedback } });
  }),
);

router.post(
  "/participant/feedback",
  participantRoute(async (request, response, participantId) => {
    const eventId = Number(request.body?.eventId);
    const rating = Number(request.body?.rating);
    const text = String(request.body?.text || "").trim();
    if (!Number.isSafeInteger(eventId) || rating < 1 || rating > 5)
      throw invalid("Choose an event and a rating from 1 to 5.");
    const [tickets] = await pool.execute(
      "SELECT TicketID FROM tickets WHERE ParticipantID = ? AND EventID = ? AND Status IN ('paid','used') LIMIT 1",
      [participantId, eventId],
    );
    if (!tickets[0])
      throw invalid("You need a valid ticket to review this event.", 403);
    const [result] = await pool.execute(
      "INSERT INTO eventfeedback (EventID, ParticipantID, Rating, FeedbackText) VALUES (?, ?, ?, ?)",
      [eventId, participantId, rating, text || null],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  }),
);

router.get(
  "/participant/notifications",
  participantRoute(async (_request, response, participantId) => {
    const [eventNotifications] = await pool.execute(
      `SELECT CONCAT('event:', n.NotificationID) AS id, n.Message AS message,
        e.EventName AS event_title, n.Timestamp AS timestamp,
        COALESCE(n.IsRead, 0) AS is_read
      FROM notifications n
      JOIN eventparticipants ep ON ep.EventID = n.EventID
      JOIN events e ON e.EventID = n.EventID
      WHERE ep.ParticipantID = ?`,
      [participantId],
    );
    const [announcements] = await pool.execute(
      `SELECT CONCAT('admin:', a.AdminNotificationID) AS id,
        a.Message AS message, 'EventHub announcement' AS event_title,
        a.CreatedAt AS timestamp,
        EXISTS(SELECT 1 FROM adminnotificationreads r
          WHERE r.AdminNotificationID = a.AdminNotificationID
            AND r.RecipientRole = 'participant' AND r.RecipientID = ?) AS is_read
      FROM adminnotifications a
      WHERE a.TargetRole = 'all'
        OR (a.TargetRole = 'participant' AND (a.TargetID IS NULL OR a.TargetID = ?))`,
      [participantId, participantId],
    );
    const notifications = [...eventNotifications, ...announcements].sort(
      (first, second) => new Date(second.timestamp) - new Date(first.timestamp),
    );
    return response.json({ ok: true, data: { notifications } });
  }),
);

router.post(
  "/participant/notifications/:id/read",
  participantRoute(async (request, response, participantId) => {
    const [kind, rawId] = String(request.params.id).split(":");
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1)
      throw invalid("Invalid notification.");
    if (kind === "admin") {
      const [result] = await pool.execute(
        `INSERT IGNORE INTO adminnotificationreads (AdminNotificationID, RecipientRole, RecipientID)
        SELECT AdminNotificationID, 'participant', ? FROM adminnotifications
        WHERE AdminNotificationID = ? AND (TargetRole = 'all' OR (TargetRole = 'participant' AND (TargetID IS NULL OR TargetID = ?)))`,
        [participantId, id, participantId],
      );
      if (!result.affectedRows) throw invalid("Notification not found.", 404);
    } else if (kind === "event") {
      const [result] = await pool.execute(
        `UPDATE notifications n JOIN eventparticipants ep ON ep.EventID = n.EventID
        SET n.IsRead = 1 WHERE n.NotificationID = ? AND ep.ParticipantID = ?`,
        [id, participantId],
      );
      if (!result.affectedRows) throw invalid("Notification not found.", 404);
    } else {
      throw invalid("Invalid notification.");
    }
    return response.json({ ok: true });
  }),
);

router.post(
  "/participant/notifications/read-all",
  participantRoute(async (_request, response, participantId) => {
    await pool.execute(
      `UPDATE notifications n JOIN eventparticipants ep ON ep.EventID = n.EventID
      SET n.IsRead = 1 WHERE ep.ParticipantID = ?`,
      [participantId],
    );
    await pool.execute(
      `INSERT IGNORE INTO adminnotificationreads (AdminNotificationID, RecipientRole, RecipientID)
      SELECT AdminNotificationID, 'participant', ? FROM adminnotifications
      WHERE TargetRole = 'all' OR (TargetRole = 'participant' AND (TargetID IS NULL OR TargetID = ?))`,
      [participantId, participantId],
    );
    return response.json({ ok: true });
  }),
);

router.put(
  "/participant/profile",
  participantRoute(async (request, response, participantId) => {
    const firstName = String(request.body?.firstName || "").trim();
    const lastName = String(request.body?.lastName || "").trim();
    const email = String(request.body?.email || "")
      .trim()
      .toLowerCase();
    const contactNumber = String(request.body?.contactNumber || "").trim();
    if (!firstName || !lastName || !email)
      throw invalid("Enter your name and email.");
    try {
      await pool.execute(
        "UPDATE participants SET FirstName = ?, LastName = ?, Email = ?, ContactNumber = ? WHERE ParticipantID = ?",
        [firstName, lastName, email, contactNumber || null, participantId],
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY")
        throw invalid("An account with this email already exists.", 409);
      throw error;
    }
    return response.json({ ok: true });
  }),
);

router.put(
  "/participant/password",
  participantRoute(async (request, response, participantId) => {
    const currentPassword = String(request.body?.currentPassword || "");
    const newPassword = String(request.body?.newPassword || "");
    if (!currentPassword || newPassword.length < 8)
      throw invalid(
        "Enter your current password and a new password of at least 8 characters.",
      );
    const [rows] = await pool.execute(
      "SELECT PasswordHash FROM participants WHERE ParticipantID = ? LIMIT 1",
      [participantId],
    );
    if (
      !rows[0] ||
      !(await bcrypt.compare(currentPassword, rows[0].PasswordHash))
    )
      throw invalid("Current password is incorrect.", 401);
    await pool.execute(
      "UPDATE participants SET PasswordHash = ? WHERE ParticipantID = ?",
      [await bcrypt.hash(newPassword, 12), participantId],
    );
    return response.json({ ok: true });
  }),
);

router.get("/categories/list.php", async (_request, response) => {
  try {
    const [categories] = await pool.query(
      "SELECT CategoryID AS id, CategoryName AS name, Description AS description FROM eventcategories ORDER BY CategoryName",
    );
    return response.json({ ok: true, data: { categories } });
  } catch (error) {
    return fail(response, error, "Could not load categories.");
  }
});

router.post("/categories/create.php", async (request, response) => {
  const session = authRoutes.requireSession(request, response);
  if (!session) return;
  if (!["admin", "organizer"].includes(session.role))
    return response
      .status(403)
      .json({
        ok: false,
        error: "You do not have access to create categories.",
      });
  const name = String(request.body?.name || "").trim();
  const description = String(request.body?.description || "").trim();
  if (!name)
    return response
      .status(400)
      .json({ ok: false, error: "Enter a category name." });
  try {
    const [result] = await pool.execute(
      "INSERT INTO eventcategories (CategoryName, Description) VALUES (?, ?)",
      [name, description || null],
    );
    return response
      .status(201)
      .json({ ok: true, data: { id: result.insertId } });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY")
      return response
        .status(409)
        .json({ ok: false, error: "That category already exists." });
    return fail(response, error, "Could not create category.");
  }
});

router.get("/stickers/list.php", async (_request, response) => {
  try {
    const [stickers] = await pool.query(
      "SELECT StickerID AS id, StickerName AS name, IconEmoji AS icon, ColorHex AS color, Description AS description FROM stickers ORDER BY StickerName",
    );
    return response.json({ ok: true, data: { stickers } });
  } catch (error) {
    return fail(response, error, "Could not load stickers.");
  }
});

router.post("/stickers/toggle.php", async (request, response) => {
  const session = authRoutes.requireSession(request, response);
  if (!session) return;
  if (!["admin", "organizer"].includes(session.role))
    return response
      .status(403)
      .json({
        ok: false,
        error: "You do not have access to edit event stickers.",
      });
  const eventId = Number(request.body?.eventID || request.body?.eventId);
  const stickerId = Number(request.body?.stickerID || request.body?.stickerId);
  try {
    if (session.role === "organizer") {
      const [owned] = await pool.execute(
        "SELECT 1 FROM eventorganizers WHERE OrganizerID = ? AND EventID = ? LIMIT 1",
        [session.sub, eventId],
      );
      if (!owned[0])
        return response
          .status(404)
          .json({ ok: false, error: "Event not found for this organizer." });
    }
    const [existing] = await pool.execute(
      "SELECT EventStickerID FROM eventstickers WHERE EventID = ? AND StickerID = ? LIMIT 1",
      [eventId, stickerId],
    );
    if (existing[0]) {
      await pool.execute("DELETE FROM eventstickers WHERE EventStickerID = ?", [
        existing[0].EventStickerID,
      ]);
      return response.json({ ok: true, data: { attached: false } });
    }
    await pool.execute(
      "INSERT INTO eventstickers (EventID, StickerID) VALUES (?, ?)",
      [eventId, stickerId],
    );
    return response.json({ ok: true, data: { attached: true } });
  } catch (error) {
    return fail(response, error, "Could not update event stickers.");
  }
});

module.exports = router;
