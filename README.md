# Booking Platform API

A REST API for managing **services** and **customer bookings**, built with **NestJS**, **TypeScript**, **PostgreSQL**, and **TypeORM**.

> Built as the EN2H Software Engineer Intern (NestJS) technical assignment.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Features](#features)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Environment Variables](#environment-variables)
7. [Installation Steps](#installation-steps)
8. [Database Setup](#database-setup)
9. [Running Migrations](#running-migrations)
10. [Running the Application](#running-the-application)
11. [API Documentation](#api-documentation)
12. [Screenshots](#screenshots)
13. [API Endpoints](#api-endpoints)
14. [Business Rules](#business-rules)
15. [Running Tests](#running-tests)
16. [Assumptions Made](#assumptions-made)
17. [Future Improvements](#future-improvements)

---

## Project Overview

The Booking Platform API allows authenticated staff to manage a catalogue of
services (e.g. haircut, massage, consultation) and lets customers create bookings
against those services. It implements JWT authentication, input validation,
consistent error handling, pagination, and filtering.

## Tech Stack

| Concern        | Choice                          |
| -------------- | ------------------------------- |
| Framework      | NestJS 10                       |
| Language       | TypeScript                      |
| Database       | PostgreSQL                      |
| ORM            | TypeORM (migration-based)       |
| Auth           | JWT (access + refresh) + Passport |
| Validation     | class-validator / class-transformer |
| Docs           | Postman collection              |
| Testing        | Jest                            |

## Features

**Core**
- JWT authentication — register & login
- Full CRUD for services (protected)
- Booking management — create, list, get, update status, cancel
- Enforced business rules (see below)

**Bonus implemented**
- ✅ Access + **refresh tokens**
- ✅ **Pagination** on all list endpoints
- ✅ **Search** (services by title, bookings by customer name/email)
- ✅ **Filter** bookings by status / service; services by active state
- ✅ **Postman** collection for exercising every endpoint
- ✅ Request **validation** with a global `ValidationPipe`
- ✅ **Global exception handling** with a consistent error envelope
- ✅ **Unit tests** for auth and booking business rules
- ✅ **Prevent duplicate bookings** for the same service, date, and time
- ✅ Environment variable **validation** at boot
- ✅ Database **seed** script

## Project Structure

```
src/
├── main.ts                  # App bootstrap (pipes, filters)
├── app.module.ts            # Root module (config + TypeORM + features)
├── app.controller.ts        # Health check
├── config/
│   ├── data-source.ts       # TypeORM DataSource for the migration CLI
│   └── env.validation.ts    # Fail-fast env validation
├── common/
│   ├── dto/                 # Pagination query + paginated response
│   └── filters/             # Global exception filter
├── auth/                    # Register / login / refresh / me, JWT strategy & guard
├── users/                   # User entity + repository service
├── services/                # Service CRUD module
├── bookings/                # Booking module + business rules + status enum
└── database/
    ├── migrations/          # TypeORM migration files
    └── seed.ts              # Demo data seeder
```

## Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10
- **PostgreSQL** ≥ 13 running locally

## Environment Variables

Copy the example file and adjust as needed:

```bash
cp .env.example .env
```

| Variable                 | Description                          | Example                 |
| ------------------------ | ------------------------------------ | ----------------------- |
| `NODE_ENV`               | Environment                          | `development`           |
| `PORT`                   | HTTP port                            | `3000`                  |
| `DB_HOST`                | PostgreSQL host                      | `localhost`             |
| `DB_PORT`                | PostgreSQL port                      | `5432`                  |
| `DB_USERNAME`            | DB user                              | `postgres`              |
| `DB_PASSWORD`            | DB password                          | `postgres`              |
| `DB_NAME`                | Database name                        | `booking_platform`      |
| `JWT_ACCESS_SECRET`      | Secret for access tokens             | *(random string)*       |
| `JWT_ACCESS_EXPIRES_IN`  | Access token lifetime                | `15m`                   |
| `JWT_REFRESH_SECRET`     | Secret for refresh tokens            | *(random string)*       |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime               | `7d`                    |

## Installation Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env      # then edit values as needed
```

## Database Setup

Create the database in your local PostgreSQL instance:

```sql
CREATE DATABASE booking_platform;
```

Ensure the credentials in `.env` match your PostgreSQL instance.

## Running Migrations

Migrations create the schema (they do **not** rely on auto-sync):

```bash
npm run migration:run        # apply all pending migrations
npm run migration:revert     # roll back the last migration
```

Optionally seed demo data (an admin user + sample services):

```bash
npm run seed
# Admin credentials -> admin@example.com / Password123
```

## Running the Application

```bash
# Development (watch mode)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API is served at **http://localhost:3000/api**

## API Documentation

- **Postman:** import [`docs/booking-platform.postman_collection.json`](docs/booking-platform.postman_collection.json)
  into Postman. It includes a request for every endpoint, grouped by module
  (Auth, Services, Bookings, Health), with the Bearer token wired up via a
  `baseUrl` variable.

## Screenshots

A few requests exercised through the Postman collection:

**Register a user**

![Register] <img width="1920" height="1080" alt="Screenshot (3392)" src="https://github.com/user-attachments/assets/54527230-2b00-494b-a0b6-0f178bf578bc" />


**Create a service**

![Create Service]<img width="1920" height="1080" alt="Screenshot (3391)" src="https://github.com/user-attachments/assets/7f070301-5813-4ac9-b4a4-1a64767df964" />


**Get all services (paginated, searchable, filterable)**

![Get All Services]<img width="1920" height="1080" alt="Screenshot (3394)" src="https://github.com/user-attachments/assets/d016e530-1c0e-4e00-a3f9-2f5baadd8189" />


**Health check**

![Health]<img width="1920" height="1080" alt="Screenshot (3393)" src="https://github.com/user-attachments/assets/c683cc45-ecca-4d66-ace5-a743f43e91b4" />


## API Endpoints

Base path: `/api`

### Auth
| Method | Endpoint          | Auth | Description                         |
| ------ | ----------------- | ---- | ----------------------------------- |
| POST   | `/auth/register`  | —    | Register a new user, returns tokens |
| POST   | `/auth/login`     | —    | Login, returns tokens               |
| POST   | `/auth/refresh`   | —    | Exchange refresh token for new pair |
| GET    | `/auth/me`        | ✅   | Current authenticated user          |

### Services *(all require authentication)*
| Method | Endpoint         | Description                                   |
| ------ | ---------------- | --------------------------------------------- |
| POST   | `/services`      | Create a service                              |
| GET    | `/services`      | List services (`page`, `limit`, `search`, `isActive`) |
| GET    | `/services/:id`  | Get a service by id                           |
| PATCH  | `/services/:id`  | Update a service                              |
| DELETE | `/services/:id`  | Delete a service                              |

### Bookings
| Method | Endpoint                 | Auth | Description                                   |
| ------ | ------------------------ | ---- | --------------------------------------------- |
| POST   | `/bookings`              | —    | Create a booking (public — customers)         |
| GET    | `/bookings`              | ✅   | List bookings (`page`, `limit`, `status`, `serviceId`, `search`) |
| GET    | `/bookings/:id`          | ✅   | Get a booking by id                           |
| PATCH  | `/bookings/:id/status`   | ✅   | Update booking status                         |
| PATCH  | `/bookings/:id/cancel`   | ✅   | Cancel a booking                              |

### Health
| Method | Endpoint   | Description  |
| ------ | ---------- | ------------ |
| GET    | `/health`  | Health check |

## Business Rules

- ✅ A booking must belong to an **existing service** (validated on creation).
- ✅ Booking dates/times **cannot be in the past**.
- ✅ A **cancelled** booking cannot be changed to another status (incl. completed).
- ✅ A **completed** booking is terminal and cannot be cancelled/re-opened.
- ✅ **Only authenticated users** can manage services.
- ✅ **Customers can create bookings without authentication.**
- ✅ **No duplicate** active bookings for the same service + date + time.

## Running Tests

```bash
npm test              # run unit tests
npm run test:cov      # with coverage
```

Tests cover authentication (registration/login) and the booking business rules
(past dates, duplicate slots, cancel/complete transitions).

## Assumptions Made

- **Service reads require authentication.** The assignment lists *Get All* and
  *Get Service by ID* under "Authenticated users should be able to…", so every
  service endpoint is protected. (Easily relaxed by removing the guard on GET routes.)
- **Booking reads/management require authentication**, while **booking creation is
  public**, matching "Customers can create bookings without authentication." The
  assumption is that staff (authenticated) review and manage bookings.
- **A single user role** is used (any authenticated user is "staff"); no role
  hierarchy was required by the spec.
- **Duplicate prevention** ignores `CANCELLED` bookings, so a freed slot can be
  re-booked.
- **`bookingTime`** is stored as `HH:mm` (24-hour). Slot granularity is one minute.
- Prices are stored as `numeric(10,2)` and returned as JS numbers.

## Future Improvements

- Role-based access control (admin vs. staff vs. customer).
- Customer accounts + "my bookings" self-service.
- Refresh-token rotation with server-side revocation (store hashed tokens).
- Availability/scheduling engine (working hours, service capacity, overlapping durations).
- Email/SMS notifications on booking confirmation and reminders.
- Rate limiting and request logging/observability.
- E2E test suite and CI pipeline.
