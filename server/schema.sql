CREATE DATABASE IF NOT EXISTS event
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE event;

CREATE TABLE IF NOT EXISTS adminnotificationreads (
  AdminNotificationID INT(11) NOT NULL,
  RecipientRole ENUM('participant', 'organizer') NOT NULL,
  RecipientID INT(11) NOT NULL,
  ReadAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (AdminNotificationID, RecipientRole, RecipientID),
  KEY idx_admin_notification_reads_recipient (RecipientRole, RecipientID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS adminnotifications (
  AdminNotificationID INT(11) NOT NULL AUTO_INCREMENT,
  TargetRole ENUM('all', 'participant', 'organizer') NOT NULL DEFAULT 'all',
  TargetID INT(11) DEFAULT NULL,
  Message TEXT NOT NULL,
  CreatedBy INT(11) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (AdminNotificationID),
  KEY idx_admin_notifications_target (TargetRole, TargetID, CreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS adminregistrationkeys (
  AdminRegistrationKeyID INT(11) NOT NULL AUTO_INCREMENT,
  KeyHash CHAR(64) NOT NULL,
  CreatedBy INT(11) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ExpiresAt DATETIME NOT NULL,
  UsedAt DATETIME DEFAULT NULL,
  PRIMARY KEY (AdminRegistrationKeyID),
  UNIQUE KEY uq_admin_registration_key_hash (KeyHash),
  KEY idx_admin_registration_key_expiry (ExpiresAt, UsedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  AdminID INT(11) NOT NULL AUTO_INCREMENT,
  AdminName VARCHAR(255) NOT NULL,
  Email VARCHAR(255) NOT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  IsActive TINYINT(1) NOT NULL DEFAULT 1,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (AdminID),
  UNIQUE KEY uq_admins_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auditlogs (
  AuditLogID BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  ActorRole VARCHAR(32) DEFAULT NULL,
  ActorID INT(11) DEFAULT NULL,
  ActorName VARCHAR(255) DEFAULT NULL,
  ActorEmail VARCHAR(255) DEFAULT NULL,
  Action VARCHAR(255) NOT NULL,
  HttpMethod VARCHAR(10) NOT NULL,
  Route VARCHAR(255) NOT NULL,
  StatusCode SMALLINT(5) UNSIGNED NOT NULL,
  IpAddress VARCHAR(45) DEFAULT NULL,
  UserAgent VARCHAR(512) DEFAULT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (AuditLogID),
  KEY idx_auditlogs_created (CreatedAt),
  KEY idx_auditlogs_actor (ActorRole, ActorID),
  KEY idx_auditlogs_action (Action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventcategories (
  CategoryID INT(11) NOT NULL AUTO_INCREMENT,
  CategoryName VARCHAR(100) NOT NULL,
  Description TEXT DEFAULT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (CategoryID),
  UNIQUE KEY uq_event_category_name (CategoryName),
  KEY idx_category_name (CategoryName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  EventID INT(11) NOT NULL AUTO_INCREMENT,
  EventName VARCHAR(255) NOT NULL,
  Description TEXT DEFAULT NULL,
  EventDate DATE NOT NULL,
  StartTime TIME NOT NULL,
  EndTime TIME NOT NULL,
  Location VARCHAR(255) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UpdatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (EventID),
  KEY idx_event_date (EventDate),
  KEY idx_event_name (EventName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventcategorymapping (
  MappingID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  CategoryID INT(11) NOT NULL,
  PRIMARY KEY (MappingID),
  UNIQUE KEY uq_event_category (EventID, CategoryID),
  KEY idx_ecm_event (EventID),
  KEY idx_ecm_category (CategoryID),
  CONSTRAINT fk_ecm_category FOREIGN KEY (CategoryID)
    REFERENCES eventcategories (CategoryID) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ecm_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS organizers (
  OrganizerID INT(11) NOT NULL AUTO_INCREMENT,
  OrganizerName VARCHAR(255) NOT NULL,
  ContactNumber VARCHAR(20) DEFAULT NULL,
  Email VARCHAR(255) DEFAULT NULL,
  ProfileImage VARCHAR(500) DEFAULT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (OrganizerID),
  UNIQUE KEY uq_organizers_email (Email),
  KEY idx_organizer_name (OrganizerName),
  KEY idx_organizer_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS participants (
  ParticipantID INT(11) NOT NULL AUTO_INCREMENT,
  FirstName VARCHAR(100) NOT NULL,
  LastName VARCHAR(100) NOT NULL,
  ContactNumber VARCHAR(20) DEFAULT NULL,
  Email VARCHAR(255) DEFAULT NULL,
  ProfileImage VARCHAR(500) DEFAULT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ParticipantID),
  UNIQUE KEY uq_participants_email (Email),
  KEY idx_participant_name (FirstName, LastName),
  KEY idx_participant_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventorganizers (
  EventOrganizerID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  OrganizerID INT(11) NOT NULL,
  AssignedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (EventOrganizerID),
  UNIQUE KEY uq_event_organizer (EventID, OrganizerID),
  KEY idx_eo_event (EventID),
  KEY idx_eo_organizer (OrganizerID),
  CONSTRAINT fk_eo_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_eo_organizer FOREIGN KEY (OrganizerID)
    REFERENCES organizers (OrganizerID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventparticipants (
  EventParticipantID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  ParticipantID INT(11) NOT NULL,
  RegisteredAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (EventParticipantID),
  UNIQUE KEY uq_event_participant (EventID, ParticipantID),
  KEY idx_ep_event (EventID),
  KEY idx_ep_participant (ParticipantID),
  CONSTRAINT fk_ep_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ep_participant FOREIGN KEY (ParticipantID)
    REFERENCES participants (ParticipantID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventfeedback (
  FeedbackID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  ParticipantID INT(11) NOT NULL,
  Rating INT(11) DEFAULT NULL CHECK (Rating BETWEEN 1 AND 5),
  FeedbackText TEXT DEFAULT NULL,
  FeedbackDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (FeedbackID),
  KEY idx_fb_event (EventID),
  KEY idx_fb_participant (ParticipantID),
  KEY idx_fb_rating (Rating),
  CONSTRAINT fk_fb_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fb_participant FOREIGN KEY (ParticipantID)
    REFERENCES participants (ParticipantID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventresources (
  ResourceID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  ResourceName VARCHAR(255) NOT NULL,
  Description TEXT DEFAULT NULL,
  ResourceFile VARCHAR(500) DEFAULT NULL,
  UploadedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ResourceID),
  KEY idx_er_event (EventID),
  KEY idx_er_name (ResourceName),
  CONSTRAINT fk_er_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stickers (
  StickerID INT(11) NOT NULL AUTO_INCREMENT,
  StickerName VARCHAR(50) NOT NULL,
  IconEmoji VARCHAR(10) DEFAULT NULL,
  ColorHex VARCHAR(7) DEFAULT '#6366f1',
  Description VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (StickerID),
  UNIQUE KEY uq_sticker_name (StickerName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventstickers (
  EventStickerID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  StickerID INT(11) NOT NULL,
  AttachedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (EventStickerID),
  UNIQUE KEY uq_event_sticker (EventID, StickerID),
  KEY fk_es_sticker (StickerID),
  CONSTRAINT fk_es_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE,
  CONSTRAINT fk_es_sticker FOREIGN KEY (StickerID)
    REFERENCES stickers (StickerID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tickettypes (
  TicketTypeID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  TicketName VARCHAR(100) NOT NULL,
  Price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  QuantityTotal INT(11) NOT NULL DEFAULT 0,
  QuantitySold INT(11) NOT NULL DEFAULT 0,
  Description TEXT DEFAULT NULL,
  SaleStart DATETIME DEFAULT NULL,
  SaleEnd DATETIME DEFAULT NULL,
  IsActive TINYINT(1) DEFAULT 1,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (TicketTypeID),
  KEY idx_tt_event (EventID),
  KEY idx_tt_active (IsActive),
  CONSTRAINT fk_tt_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tickets (
  TicketID INT(11) NOT NULL AUTO_INCREMENT,
  TicketCode VARCHAR(50) NOT NULL,
  TicketTypeID INT(11) NOT NULL,
  ParticipantID INT(11) NOT NULL,
  EventID INT(11) NOT NULL,
  Quantity INT(11) NOT NULL DEFAULT 1,
  TotalPrice DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  Status ENUM('reserved', 'paid', 'cancelled', 'used') DEFAULT 'reserved',
  IssuedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PaidAt DATETIME DEFAULT NULL,
  UsedAt DATETIME DEFAULT NULL,
  PRIMARY KEY (TicketID),
  UNIQUE KEY uq_ticket_code (TicketCode),
  KEY fk_tk_type (TicketTypeID),
  KEY idx_tk_code (TicketCode),
  KEY idx_tk_event (EventID),
  KEY idx_tk_participant (ParticipantID),
  KEY idx_tk_status (Status),
  CONSTRAINT fk_tk_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE,
  CONSTRAINT fk_tk_participant FOREIGN KEY (ParticipantID)
    REFERENCES participants (ParticipantID) ON DELETE CASCADE,
  CONSTRAINT fk_tk_type FOREIGN KEY (TicketTypeID)
    REFERENCES tickettypes (TicketTypeID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  PaymentID INT(11) NOT NULL AUTO_INCREMENT,
  TicketID INT(11) NOT NULL,
  Amount DECIMAL(10,2) NOT NULL,
  Method ENUM('cash', 'card', 'gcash', 'paymaya', 'bank', 'other') DEFAULT 'cash',
  ReferenceNo VARCHAR(100) DEFAULT NULL,
  Status ENUM('pending', 'completed', 'refunded', 'failed') DEFAULT 'pending',
  PaidAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (PaymentID),
  KEY idx_pay_ticket (TicketID),
  KEY idx_pay_paidat (PaidAt),
  CONSTRAINT fk_pay_ticket FOREIGN KEY (TicketID)
    REFERENCES tickets (TicketID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  NotificationID INT(11) NOT NULL AUTO_INCREMENT,
  EventID INT(11) NOT NULL,
  Message TEXT NOT NULL,
  Timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  IsRead TINYINT(1) DEFAULT 0,
  PRIMARY KEY (NotificationID),
  KEY idx_notif_event (EventID),
  KEY idx_notif_timestamp (Timestamp),
  KEY idx_notif_isread (IsRead),
  CONSTRAINT fk_notif_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wishlist (
  WishlistID INT(11) NOT NULL AUTO_INCREMENT,
  ParticipantID INT(11) NOT NULL,
  EventID INT(11) NOT NULL,
  AddedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (WishlistID),
  UNIQUE KEY uq_wishlist (ParticipantID, EventID),
  KEY fk_wl_event (EventID),
  CONSTRAINT fk_wl_event FOREIGN KEY (EventID)
    REFERENCES events (EventID) ON DELETE CASCADE,
  CONSTRAINT fk_wl_participant FOREIGN KEY (ParticipantID)
    REFERENCES participants (ParticipantID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;