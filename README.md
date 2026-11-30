# EventHub Mobile

EventHub is a cross-platform event management application built with Expo and React Native. It provides separate experiences for participants, organizers, and super administrators, with an Express API and MySQL database behind the mobile and web clients.

The app supports event discovery, ticket purchasing and cancellation, printable ticket booking codes, ticket check-in operations, wishlist and sticker management, event notifications, feedback, resources, payments, analytics, administrator account management, and audit logging.

## Platform support

- Android
- iOS
- Web
- Expo Go, Android emulator, iOS simulator, and development builds

The main entry point is `App.js`; it combines React Navigation, authentication state, and role-based navigation.

## System architecture

```text
Expo / React Native client
  ├─ React Navigation role-based navigators
  ├─ React contexts for authentication, notifications, and theme
  ├─ Axios API client with persistent JWT sessions
  └─ AsyncStorage for token and user persistence
               |
               | HTTP / JSON
               v
Express API (server/index.js)
  ├─ Authentication and session routes
  ├─ Participant routes
  ├─ Organizer routes
  └─ Administrator routes
               |
               v
MySQL database
```

The API uses Bearer JWT authentication. The client attaches the stored token to every request, and the server verifies the token and required role for protected routes.

## Features

### Participant

- Register and sign in.
- View a personal dashboard with ticket, upcoming-event, rating, and unread-notification statistics.
- Browse and search upcoming events.
- View event details, ticket types, pricing, availability, categories, stickers, and feedback.
- Buy available tickets using cash, card, GCash, PayMaya, bank, or another payment method.
- View a complete ticket list and ticket details.
- Cancel eligible reserved or paid tickets.
- View ticket information and a printable ticket representation containing the booking code.
- Add and remove events from a wishlist.
- Submit a 1-5 star rating and written feedback for an event.
- Maintain a participant profile, contact number, and avatar.
- Change a password.
- Receive and read event notifications.
- Show the ticket code for venue check-in.

### Organizer

- Register and sign in.
- View event, ticket, revenue, participant, and upcoming-event statistics.
- Create, edit, and delete assigned events.
- Manage event categories, date, time, location, and details.
- Create, edit, activate, and delete ticket types.
- Set ticket prices, inventory, sale windows, descriptions, and availability.
- Sell or issue tickets to participants.
- Refund paid tickets and restore inventory.
- View and search participants.
- Create, edit, and remove participants.
- Enter or process ticket codes to mark tickets as used through the API.
- Send notifications to participants registered for an event.
- Upload and delete event resources.
- Attach and remove event stickers.
- Submit or review event feedback.
- View weekly event activity and earnings summaries.
- Review payments and payment data.
- Update the organizer profile and password.
- Export organizer data where supported by the export utility.

### Super administrator

- Sign in with an administrator account.
- View platform-wide statistics: events, organizers, participants, sold tickets, revenue, notifications, and audit activity.
- View monthly revenue and top events.
- Create, edit, activate/deactivate, and delete organizer and participant accounts.
- Create first/other Super Admin accounts through the setup script or registration-key workflow.
- Create, edit, and delete events.
- Generate expiring, one-time registration keys.
- Revoke unused registration keys.
- Send announcements to all users or to participants or organizers specifically.
- Delete system notifications.
- Search and inspect audit logs.

### Audit and security

- JWT login sessions expire after seven days.
- Passwords are hashed with bcrypt.
- Protected routes verify the JWT and account role.
- Organizer routes are restricted to events assigned to that organizer.
- Participant routes are restricted to the signed-in participant.
- Administrator routes require an active administrator account.
- Administrator write operations and authentication events can be recorded in `auditlogs`.
- Audit entries record actor, action, HTTP method, route, response status, IP address, user agent, and timestamp.
- Audit entries do not intentionally store passwords, request bodies, or payment details.
- Registration keys are stored only as hashes.

## Technology

### Mobile and web client

- Expo SDK 58
- React 19
- React Native 0.88
- React Navigation 7
- Axios
- AsyncStorage
- Expo Camera
- Expo Image Picker
- Expo File System
- Expo Print
- Expo Sharing
- Expo Linear Gradient
- React Native SVG
- Lucide React Native
- React Native Reanimated and Gesture Handler

### API

- Node.js
- Express 5
- MySQL 2 promise pool
- bcryptjs
- JSON Web Tokens
- CORS
- dotenv
- Multer

## Project structure

```text
App.js                         Application entry point
app.json                       Expo configuration
assets/                        App icon and splash assets
server/
  index.js                     Express startup and public health/event routes
  auth.js                      Authentication, public data, dashboards, and session routes
  admin-routes.js              Super Admin operations
  organizer-routes.js          Organizer operations
  participant-routes.js        Participant ticket, feedback, category, and sticker operations
  db.js                        MySQL connection pool
  schema.sql                   Complete initial database schema
  migrate.js                   Applies the admin/audit migration
  migrations/                  Database migrations
  create-admin.js              Interactive or environment-driven Super Admin creation
src/
  api/                         Axios modules for API endpoints
  components/                  Shared UI and role-specific components
  context/                     Auth, notification, and theme providers
  hooks/                       API, auth, refresh, debounce, and theme hooks
  navigation/                  Role-based React Navigation stacks
  screens/                     Participant, organizer, admin, auth, and shared screens
  theme/                       Colors, spacing, typography, and shadows
  utils/                       Validators, formatters, storage, permissions, and exports
scripts/
  reset-project.js             Expo starter-project reset utility
```

## Prerequisites

- Node.js and npm
- A MySQL server
- Expo-compatible device or emulator, or a modern browser
- Android Studio and/or Xcode when building or running native platforms

## Installation

1. Clone the repository and open it in a terminal.
2. Install the JavaScript dependencies:

   ```bash
   npm install
   ```

3. Create the environment file:

   ```bash
   Copy-Item .env.example .env
   ```

   On macOS or Linux:

   ```bash
   cp .env.example .env
   ```

4. Configure MySQL and JWT settings in `.env`.
5. Create the database schema.
6. Run the additive admin/audit migration.
7. Create the first Super Admin.
8. Start the API and Expo app.

## Database setup

The base schema creates the `event` database and the tables used for accounts, events, categories, organizer assignments, participants, feedback, resources, stickers, ticket types, tickets, payments, notifications, and wishlists.

Run the complete schema in MySQL:

```bash
mysql -u root -p < server/schema.sql
```

Or open `server/schema.sql` in a MySQL client and execute it.

Then apply the administrator and audit migration:

```bash
npm run migrate
```

### Database tables

| Area | Tables |
| --- | --- |
| Accounts | `admins`, `organizers`, `participants` |
| Events | `events`, `eventcategories`, `eventcategorymapping`, `eventorganizers`, `eventparticipants` |
| Feedback/resources | `eventfeedback`, `eventresources` |
| Tickets/payments | `tickettypes`, `tickets`, `payments` |
| Notifications | `notifications`, `adminnotifications`, `adminnotificationreads` |
| Wishlist/stickers | `wishlist`, `stickers`, `eventstickers` |
| Administration | `adminregistrationkeys`, `auditlogs` |

## Environment variables

Example values are available in `.env.example`.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MYSQL_HOST` | API | MySQL host, default `127.0.0.1` |
| `MYSQL_PORT` | API | MySQL port, default `3306` |
| `MYSQL_DATABASE` | API | Database name, default `event` |
| `MYSQL_USER` | API | MySQL user, default `root` |
| `MYSQL_PASSWORD` | API | MySQL password |
| `JWT_SECRET` | API | Secret used to sign and verify JWT sessions |
| `ADMIN_REGISTRATION_KEY` | API/admin | Legacy setup key setting used by admin registration helpers |
| `PORT` | API | API port, default `3000` |
| `EXPO_PUBLIC_API_URL` | Expo | Full API base URL ending in `/api` |
| `SUPER_ADMIN_NAME` | Admin script | Optional non-interactive first-admin name |
| `SUPER_ADMIN_EMAIL` | Admin script | Optional non-interactive first-admin email |
| `SUPER_ADMIN_PASSWORD` | Admin script | Optional non-interactive first-admin password |

Use a strong, unique `JWT_SECRET` and database credentials. Never put MySQL credentials or the JWT secret in `EXPO_PUBLIC_*` variables or in the mobile source.

## API base URL

Set `EXPO_PUBLIC_API_URL` according to the client and network:

| Client | Example URL |
| --- | --- |
| Web on the same computer | `http://localhost:3000/api` |
| Android emulator | `http://10.0.2.2:3000/api` |
| Physical device | `http://YOUR_COMPUTER_LAN_IP:3000/api` |
| Development host | Usually detected automatically from Expo |

Restart Expo after changing `EXPO_PUBLIC_API_URL`.

## Running the system

Start the API:

```bash
npm run server
```

The API listens on `http://localhost:3000` by default.

Start Expo:

```bash
npm start
```

Platform shortcuts:

```bash
npm run android
npm run ios
npm run web
```

To verify the API and database:

```text
http://localhost:3000/api/health
```

A successful response is:

```json
{
  "ok": true,
  "database": "connected"
}
```

## Super Admin setup

Migration:

```bash
npm run migrate
```

Create the first administrator interactively:

```bash
npm run create-admin
```

The script can also run non-interactively through `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, and `SUPER_ADMIN_PASSWORD`.

Then sign in from the Welcome screen using **Super Admin sign in**. Additional administrator registration and account administration may require a valid registration key.

## Main API routes

All routes below are relative to the `/api` base URL.

| Area | Main routes |
| --- | --- |
| Health/public | `GET /health`, `GET /events`, `GET /events/:eventId` |
| Authentication | `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `GET /me` |
| Participant dashboard | `GET /participant/dashboard`, `GET /participant/tickets`, `GET /participant/wishlist` |
| Participant actions | Ticket purchase/cancel, profile/password updates, feedback, wishlist, category, sticker, and notification actions |
| Organizer dashboard | `GET /organizer/dashboard`, `GET /organizer/events` |
| Organizer operations | Event CRUD, ticket types, ticket issuance/refunds, participants, check-in, notifications, stickers, resources, payments, weekly data, and earnings |
| Administrator | `GET/POST/PUT/DELETE /admin/events`, account CRUD under `/admin/accounts`, registration keys, notifications, and dashboard/audit-log data |

Protected routes require:

```http
Authorization: Bearer <jwt>
```

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm start` | Start the Expo development server |
| `npm run android` | Start Expo for Android |
| `npm run ios` | Start Expo for iOS |
| `npm run web` | Start Expo for web |
| `npm run server` | Start the Express/MySQL API |
| `npm run migrate` | Apply the administrator and audit migration |
| `npm run create-admin` | Create a Super Admin account |
| `npm run lint` | Run Expo/ESLint checks |
| `npm run reset-project` | Move the starter app aside and create a blank app directory |

## Development notes

- The app primarily uses file-based React screen modules and React Navigation stacks rather than Expo Router despite some `src/router-app/` starter files.
- `App.js` is the Expo entry point configured by `package.json`.
- Role selection is handled from authentication state: `admin`, `organizer`, or `participant`.
- Most API modules live in `src/api/`.
- Theme values are centralized in `src/theme/`.
- Shared storage helpers use React Native AsyncStorage.
- SQL mutations should be reviewed for ownership and role restrictions before deployment.
- Production API processes should be run behind HTTPS and configured with restricted MySQL credentials.

## Troubleshooting

### API cannot connect to MySQL

- Confirm MySQL is running.
- Confirm the database name, host, port, user, and password in `.env`.
- Run `server/schema.sql`.
- Visit `/api/health`.

### A phone cannot reach the API

- Put the phone and computer on the same network.
- Set `EXPO_PUBLIC_API_URL=http://<computer-LAN-IP>:3000/api`.
- Restart Expo after changing `.env`.
- Allow Node.js/port 3000 through the computer firewall.

### Token or authentication problems

- Set `JWT_SECRET` to a fixed value before using the app across server restarts.
- Sign out and sign in again.
- Confirm the selected role matches the account role.

### Android or iOS build issues

- Reinstall dependencies with `npm install`.
- Start from a clean Expo process.
- Confirm native SDK tooling is installed.
- Review the Expo configuration in `app.json`.

## Expo documentation

- [Expo SDK v57 reference](https://docs.expo.dev/versions/v57.0.0/)
- [Expo application configuration](https://docs.expo.dev/develop/configuration/)
- [React Navigation](https://reactnavigation.org/docs/getting-started)
