# Welcome to your Expo app 👋

## MySQL API

The mobile app connects to MySQL through the Express server in `server/`. Do not put MySQL credentials in Expo variables or mobile code.

1. Create the database and starter table by running `server/schema.sql` in MySQL.
2. Copy `.env.example` to `.env` and replace the MySQL values.
3. Set `EXPO_PUBLIC_API_URL` in `.env`:
   - Web: `http://localhost:3000/api`
   - Android emulator: `http://10.0.2.2:3000/api`
   - Physical device: `http://YOUR_COMPUTER_LAN_IP:3000/api`
4. Start the API with `npm run server`.
5. Start Expo with `npm start` (or use `npm run android`, `npm run ios`, or `npm run web`).

Check `http://localhost:3000/api/health` to verify the API and MySQL connection.

### Super Admin and audit logs

Apply the additive migration to the database configured in `.env`, then create the first Super Admin interactively:

```bash
npm run migrate
npm run create-admin
```

The Super Admin signs in from the Welcome screen using **Super Admin sign in**. Admin accounts cannot be registered from the app. The audit log records authentication events and API write attempts, including actor, route, response status, timestamp, and IP address; request bodies, passwords, and payment details are not stored. Only the admin role can read the system-wide audit log.

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npm start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
