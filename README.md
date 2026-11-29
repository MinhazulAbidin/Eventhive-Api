# EventHive API

A RESTful Event Management and Ticket Booking API built with **Node.js, Express.js, TypeScript, and PostgreSQL**.

EventHive allows users to discover events, book tickets, manage their bookings, and organize events through role-based access control.

## Features

### Authentication & Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control (`attendee` and `organizer`).
- HTTP-only cookie support.

### Event Management
- Create events as an organizer.
- Retrieve all events with optional search functionality.
- Retrieve event details by ID.
- Update events owned by the authenticated organizer.
- Delete events with booking restrictions.
- Automatic available-seat management.
- Prevent reducing total seats below confirmed ticket quantities.

### Booking Management
- Book tickets for available events.
- Calculate total booking prices automatically.
- Prevent users from booking their own events.
- Prevent booking past events.
- Validate ticket quantities and seat availability.
- Retrieve personal booking history.
- Cancel bookings before the event starts.
- Automatically restore available seats after cancellation.
- Preserve existing booking prices when an event's price changes.

## Technologies Used

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| TypeScript | Type safety |
| PostgreSQL | Relational database |
| pg | PostgreSQL client |
| JWT | Authentication |
| bcrypt | Password hashing |
| cookie-parser | Cookie handling |
| dotenv | Environment configuration |

## Project Structure

```text
Eventhive-Api/
│
├── src/
│   ├── config/
│   │   ├── db.ts
│   │   └── index.ts
│   │
│   ├── errors/
│   │   └── app-errors.ts
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── global-error.ts
│   │   └── not-found.middleware.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.interface.ts
│   │   │   ├── auth.repository.ts
│   │   │   ├── auth.route.ts
│   │   │   └── auth.service.ts
│   │   │
│   │   ├── bookings/
│   │   │   ├── booking.controller.ts
│   │   │   ├── booking.interface.ts
│   │   │   ├── booking.repository.ts
│   │   │   ├── booking.route.ts
│   │   │   └── booking.service.ts
│   │   │
│   │   └── events/
│   │       ├── event.controller.ts
│   │       ├── event.interface.ts
│   │       ├── event.repository.ts
│   │       ├── event.route.ts
│   │       └── event.service.ts
│   │
│   ├── types/
│   │   └── express.d.ts
│   │
│   ├── utils/
│   │   ├── api-response.ts
│   │   ├── jwt-helper.ts
│   │   └── passwordHelper.ts
│   │
│   ├── app.ts
│   └── server.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

### Architecture

The project follows a modular architecture with separation of responsibilities:

- **Routes:** Define API endpoints and attach middleware.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Implement application business logic and validations.
- **Repositories:** Handle PostgreSQL database queries.
- **Interfaces:** Define TypeScript data types.
- **Middlewares:** Handle authentication, authorization, and errors.
- **Config:** Manage database and application configuration.
- **Utils:** Provide reusable helper functions.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/MinhazulAbidin/Eventhive-Api.git
```

### 2. Navigate to the Project

```bash
cd Eventhive-Api
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=1d
NODE_ENV=development
```

Replace the placeholder values with your actual configuration. Never commit your `.env` file or expose your database credentials and JWT secret.

### 5. Set Up PostgreSQL

Create a PostgreSQL database and configure its connection string in the `.env` file.

The application uses PostgreSQL with parameterized SQL queries.

### 6. Run the Application

Run the development script configured in `package.json`.

```bash
npm run dev
```

## API Documentation

**Base URL**

```text
http://localhost:5000/api/v1
```

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/signup` | Register a new user | Public |
| POST | `/auth/login` | Login user | Public |

Signup request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

Available roles:
- `attendee`
- `organizer`

### Events

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/events` | Create an event | Organizer |
| GET | `/events` | Retrieve all events | Public |
| GET | `/events/:id` | Retrieve event details | Public |
| PATCH | `/events/:id` | Update an event | Event Owner |
| DELETE | `/events/:id` | Delete an event | Event Owner |

Create event request:

```json
{
  "title": "Technology Summit",
  "description": "A technology event",
  "category": "technology",
  "date": "2027-07-20T10:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 100,
  "price": 500
}
```

Search events:

```text
GET /events?search=technology
```

### Bookings

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/bookings` | Book event tickets | Authenticated |
| GET | `/bookings` | Retrieve personal bookings | Authenticated |
| PATCH | `/bookings/:id/cancel` | Cancel a booking | Booking Owner |

Create booking request:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

## Response Format

Successful responses:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "confirmed"
  }
}
```

Error responses:

```json
{
  "success": false,
  "message": "Event not found",
  "error": {
    "statusCode": 404,
    "details": []
  }
}
```

## Business Rules

- Only organizers can create events.
- Organizers can update and delete only their own events.
- Users cannot book their own events.
- Tickets cannot be booked for past events.
- Bookings cannot exceed available seats.
- Event deletion is restricted while confirmed bookings exist.
- Cancelled bookings restore available seats.
- Bookings cannot be cancelled after the event has started.
- Existing booking prices remain unchanged when event prices are updated.

## Database

The application uses PostgreSQL with three primary entities:

- **Users:** Stores account information and user roles.
- **Events:** Stores event details, pricing, organizer information, and seat availability.
- **Bookings:** Stores ticket reservations, booking status, and total prices.

Relationships are maintained using PostgreSQL foreign keys and constraints.

## Deployment

**Live API:** Add your deployed API URL here.

**Database:** PostgreSQL (Neon / Supabase / other hosted PostgreSQL provider).

## Author

**Minhazul Abidin**

- GitHub: [MinhazulAbidin](https://github.com/MinhazulAbidin)
