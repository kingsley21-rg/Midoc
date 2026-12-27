# MiDoc

MiDoc is a health app for keeping a record of your illnesses and conditions, and for staying connected to the people who look out for you.

It starts as a web app and will later become a mobile app.

## Why MiDoc

MiDoc is an idea I have had since I was little: one place for your medical information, where family and friends can keep an eye on you and be told when something is wrong.

## The vision

1. **Register your conditions.** Record illnesses and health issues such as blood pressure and allergies.
2. **Keep the records.** Your history stays in one place, ready for whenever you need it.
3. **Connect with family and friends.** Invite people you trust so they can see your conditions and monitor you through the app.
4. **Get notified.** When there is an issue, MiDoc alerts your family and friends.
5. **Reach emergency help.** In the future, MiDoc may be able to call emergency services.

## Current status

| Feature | Status |
|---|---|
| Conditions, allergies and medications | Working, saved on the device |
| Blood pressure log with high and low warnings | Working, saved on the device |
| Family and friends contact list | Working, saved on the device |
| Call 112, text a contact, share a health summary | Built (calls and texts need a capable device) |
| API server and database tables | Working |
| Sign up and login | Next |
| Cloud records | Planned |
| Family monitoring and permissions | Planned |
| Automatic alerts | Planned |
| Emergency service integration | Future |

The app and the API are not yet connected to each other.

## Tech stack

- **App:** React Native with Expo (web, and later Android and iOS)
- **API:** Node.js and Express
- **Database:** PostgreSQL, hosted on Supabase

## Project structure

    midoc/
    ├── App.js            app entry and tabs
    ├── src/              screens, components, health rules, local storage
    ├── server/           API
    │   └── src/          server, database connection, table definitions
    └── docs/             product and architecture documents

## Getting started

You need Node.js (a recent version), Git and a Supabase account.

### Run the app

    npm install
    npm run web

To try it on a phone, run `npm start` and scan the code with Expo Go. Expo Go must support the project's Expo version.

### Run the API

    cd server
    npm install
    copy .env.example .env

On macOS or Linux use `cp` instead of `copy`.

In `server/.env`, set `DATABASE_URL` to your Supabase **Session pooler** connection string, with your database password, ending in:

    ?uselibpqcompat=true&sslmode=require

Then run:

    npm run db:setup
    npm run dev

Visit http://localhost:4000/health. A working setup returns `{"api":"ok","database":"ok"}`.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Checks the API and database |

## Database

| Table | Holds |
|---|---|
| `users` | Account details and blood pressure limits |
| `records` | Conditions, allergies and medications |
| `readings` | Blood pressure readings |
| `contacts` | Family and friends |

## Privacy and safety

- MiDoc does **not** diagnose, treat or replace a doctor or emergency services.
- Nobody should see a user's information without that user's permission.
- Records in the app are currently stored unencrypted on the device. Use made-up data during development.
- The database connection is encrypted but does not yet verify the server certificate. Fix this before real users.
- Never commit `server/.env`.
- Review obligations under Nigeria's Data Protection Act 2023 before handling real health data.

## Documentation

- [Product document](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
