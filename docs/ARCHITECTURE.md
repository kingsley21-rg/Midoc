# Architecture

## Now
- `App.js`: state and tabs
- `src/screens.js`: the four screens
- `src/ui.js`: shared components and colours
- `src/health.js`: blood pressure rules and summary text
- `src/storage.js`: AsyncStorage, key `midoc:v1`

## Planned backend
Node.js, Express, PostgreSQL.

Tables: users, conditions, allergies, medications, readings, connections, permissions, alerts.

- Check permissions on the server for every request.
- HTTPS only, encrypted storage, hashed passwords, access logs.
- Review duties under Nigeria's Data Protection Act 2023 before using real data.
