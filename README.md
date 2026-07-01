# 🎟️ Passes

A small full-stack app for creating and managing **digital passes** — event
tickets, boarding passes, memberships, loyalty cards, and coupons — each with a
scannable QR code.

## Features

- Create passes of several types, each with a colour-coded wallet-style card.
- Add free-form extra fields (Seat, Gate, Tier, …).
- Optional expiry with automatic **Valid / Expired** status.
- QR code generated per pass, encoding a verifiable JSON payload.
- JSON-file persistence with atomic writes — no database required.
- REST API and a dependency-free vanilla-JS frontend.

## Getting started

```bash
npm install
npm start
# open http://localhost:3000
```

Run the tests:

```bash
npm test
```

## Configuration

| Variable    | Default              | Description                     |
| ----------- | -------------------- | ------------------------------- |
| `PORT`      | `3000`               | HTTP port                       |
| `DATA_FILE` | `./data/passes.json` | Where passes are persisted      |

## API

| Method   | Path                     | Description                    |
| -------- | ------------------------ | ------------------------------ |
| `GET`    | `/api/pass-types`        | Available pass categories      |
| `GET`    | `/api/passes`            | List passes (newest first)     |
| `POST`   | `/api/passes`            | Create a pass                  |
| `GET`    | `/api/passes/:id`        | Fetch a single pass            |
| `GET`    | `/api/passes/:id/qrcode` | PNG QR code for the pass       |
| `DELETE` | `/api/passes/:id`        | Delete a pass                  |

### Create example

```bash
curl -X POST http://localhost:3000/api/passes \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "event",
    "title": "Summer Music Festival",
    "holderName": "Alex Doe",
    "description": "General admission",
    "fields": { "Seat": "12A", "Gate": "C" },
    "expiresAt": "2030-08-01T18:00"
  }'
```

## Project layout

```
server.js          Express app + REST API
src/passes.js      Pass domain model, validation, QR payload
src/store.js       Atomic JSON-file store
public/            Frontend (HTML, CSS, JS)
test/              Node built-in test runner suite
```

## License

MIT
