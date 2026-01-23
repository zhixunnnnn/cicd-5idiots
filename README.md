<div align="center">

# ✈️ TravelBuddy

**A Collaborative Travel Planning Platform**

[![CI/CD](https://github.com/soc-cicd/ay2526s2-project-class-2b02-group-404notfound/actions/workflows/main_cicd-assignment-404notfound.yml/badge.svg)](https://github.com/soc-cicd/ay2526s2-project-class-2b02-group-404notfound/actions/workflows/main_cicd-assignment-404notfound.yml)
[![Playwright Tests](https://github.com/soc-cicd/ay2526s2-project-class-2b02-group-404notfound/actions/workflows/playwright.yml/badge.svg)](https://github.com/soc-cicd/ay2526s2-project-class-2b02-group-404notfound/actions/workflows/playwright.yml)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)

[Features](#-features) • [Getting Started](#-getting-started) • [API Documentation](#-api-documentation) • [Architecture](#-architecture) • [Contributing](#-contributing)

</div>

---

## 📖 Overview

TravelBuddy is a full-stack collaborative travel planning application that helps groups plan trips together. From itinerary management to budget tracking, packing lists to flight monitoring — TravelBuddy streamlines the entire travel planning experience.

## ✨ Features

### 🗺️ Trip Management
- Create and manage multiple trips with customizable details
- Collaborative trip planning with role-based access (Owner, Editor, Viewer)
- Trip invitation system via email
- Trip progress tracking and status management

### 📅 Itinerary Planning
- Day-by-day itinerary builder
- Activity scheduling with time slots
- Interactive maps with geocoding support
- Route planning between activities

### 💰 Budget Planner
- Multi-currency support
- Expense tracking by category (Food, Transport, Activities, etc.)
- Budget visualization with charts
- Shared expense management

### 🧳 Packing Lists
- AI-powered packing recommendations
- Customizable packing templates
- Item suggestions based on destination and trip type
- Collaborative packing with group members

### ✈️ Flight Tracking
- Real-time flight status monitoring
- Flight schedule management
- Timezone-aware departure/arrival times

### 🌤️ Weather Integration
- Destination weather forecasts
- Weather-based activity suggestions

### 🧠 Personality Quiz
- Travel personality assessment
- Personalized trip recommendations based on travel style

### 👥 User Management
- Secure authentication (Email + OAuth)
- User profiles with customizable settings
- Privacy controls for profile visibility
- Admin dashboard for user management

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18.x or higher
- **npm** 9.x or higher
- **PostgreSQL** database (or [Neon](https://neon.tech/) for serverless)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/soc-cicd/ay2526s2-project-class-2b02-group-404notfound.git
   cd ay2526s2-project-class-2b02-group-404notfound
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create two environment files for development and testing:

   ```bash
   # .env.development
   DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"
   PORT=3000
   JWT_SECRET="your-secure-jwt-secret-key"
   COOKIE_SECRET="your-secure-cookie-secret"
   
   # OAuth (optional)
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   
   # Email (optional)
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT=587
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-app-password"
   ```

   ```bash
   # .env.test
   DATABASE_URL="postgresql://user:password@host:5432/testdb?sslmode=require"
   PORT=3001
   JWT_SECRET="test-jwt-secret"
   COOKIE_SECRET="test-cookie-secret"
   ```

4. **Set up the database**
   ```bash
   npm run migration:dev
   ```

5. **Build assets**
   ```bash
   npm run build
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:3000`

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm start` | Start production server |
| `npm run build` | Build CSS and copy static assets |
| `npm run build:css` | Compile and minify Tailwind CSS |
| `npm run watch:css` | Watch and compile CSS changes |
| `npm test` | Run Playwright end-to-end tests |
| `npm run test-trace` | Run tests with trace recording |
| `npm run lint` | Run ESLint code analysis |
| `npm run migration:dev` | Run Prisma migrations (development) |
| `npm run migration:reset` | Reset database and apply all migrations |
| `npm run db:pull` | Pull schema from existing database |
| `npm run prisma:generate` | Generate Prisma client |

---

## 📚 API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/register` | Register new user |
| `POST` | `/auth/login` | User login |
| `POST` | `/auth/logout` | User logout |
| `GET` | `/auth/google` | Google OAuth login |
| `GET` | `/auth/facebook` | Facebook OAuth login |
| `POST` | `/auth/forgot-password` | Request password reset |
| `POST` | `/auth/reset-password` | Reset password with token |

### Trips

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/trip` | Get all user trips |
| `POST` | `/trip` | Create new trip |
| `GET` | `/trip/:id` | Get trip details |
| `PUT` | `/trip/:id` | Update trip |
| `DELETE` | `/trip/:id` | Delete trip |

### Invitations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/invite` | Send trip invitation |
| `GET` | `/api/invite/:token` | Get invitation details |
| `POST` | `/api/invite/:token/accept` | Accept invitation |
| `POST` | `/api/invite/:token/reject` | Reject invitation |

### Activities

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/activities/:tripId` | Get trip activities |
| `POST` | `/api/activities` | Create activity |
| `PUT` | `/api/activities/:id` | Update activity |
| `DELETE` | `/api/activities/:id` | Delete activity |

### Budget

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/budget/:tripId` | Get trip budget |
| `POST` | `/api/budget/expense` | Add expense |
| `PUT` | `/api/budget/expense/:id` | Update expense |
| `DELETE` | `/api/budget/expense/:id` | Delete expense |

### User Settings

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/user/settings` | Get user settings |
| `PUT` | `/api/user/profile` | Update profile |
| `PUT` | `/api/user/preferences` | Update preferences |
| `PUT` | `/api/user/password` | Change password |
| `PUT` | `/api/user/notifications` | Update notification settings |
| `PUT` | `/api/user/privacy` | Update privacy settings |
| `DELETE` | `/api/user/account` | Delete account |

---

## 🏗️ Architecture

### Project Structure

```
├── .github/
│   └── workflows/          # CI/CD pipeline configurations
├── configs/                # ESLint, Playwright configs
├── e2e/                    # End-to-end test files
├── prisma/
│   ├── migrations/         # Database migrations
│   └── schema.prisma       # Database schema
├── scripts/                # Build and utility scripts
├── src/
│   ├── config/             # App configuration
│   ├── controller/         # Route controllers
│   ├── middleware/         # Express middleware
│   ├── models/             # Prisma data models
│   ├── routers/            # Express route definitions
│   ├── services/           # Business logic services
│   ├── utils/              # Helper utilities
│   ├── public/
│   │   ├── assets/         # Static assets (images, icons)
│   │   ├── pages/          # HTML pages
│   │   ├── scripts/        # Client-side JavaScript
│   │   └── styles/         # CSS stylesheets
│   ├── app.js              # Express app setup
│   ├── db.js               # Database connection
│   └── server.js           # Server entry point
└── tests/                  # Unit and integration tests
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| **Runtime** | Node.js 18+ |
| **Framework** | Express.js 4.x |
| **Database** | PostgreSQL 15+ |
| **ORM** | Prisma 6.x |
| **Authentication** | JWT (jose) + OAuth 2.0 |
| **Password Hashing** | Argon2 |
| **Styling** | Tailwind CSS 3.x |
| **Icons** | Lucide |
| **Charts** | Chart.js |
| **AI Integration** | OpenAI API |
| **Email** | Nodemailer |
| **Testing** | Playwright |
| **Linting** | ESLint 9.x |

### Database Schema (Simplified)

```
User ─────────┬─────────── Trip
              │              │
              │              ├── TripMember
              │              ├── TripInvitation
              │              ├── ItineraryDay ── Activity
              │              ├── BudgetCategory ── Expense
              │              ├── PackingSelection
              │              └── Flight
              │
              ├── UserPreferences
              ├── PersonalityProfile
              └── Subscription (upcoming)
```

---

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests with UI
npx playwright test --ui

# Run tests with trace (for debugging)
npm run test-trace

# Run specific test file
npx playwright test e2e/auth.spec.js
```

### Test Reports

After running tests, view the HTML report:

```bash
npx playwright show-report
```

---

## 🔐 Security

- **Password Security**: Argon2 hashing algorithm
- **Session Management**: HTTP-only, secure cookies
- **JWT Tokens**: Signed with HS256 algorithm
- **CSRF Protection**: SameSite cookie policy
- **Input Validation**: Server-side validation on all endpoints
- **SQL Injection Prevention**: Prisma parameterized queries

---

## 🚢 Deployment

### Environment Variables (Production)

```bash
DATABASE_URL="postgresql://..."
PORT=3000
NODE_ENV=production
JWT_SECRET="production-secret-min-32-chars"
COOKIE_SECRET="production-cookie-secret"
APP_URL="https://your-domain.com"
```

### CI/CD Pipeline

The project uses GitHub Actions for continuous integration and deployment:

1. **On Pull Request**: Runs Playwright tests
2. **On Push to Main**: Deploys to Azure Web App

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork the repository**

2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make your changes**
   - Follow the existing code style
   - Add tests for new features
   - Update documentation as needed

4. **Run quality checks**
   ```bash
   npm run lint
   npm test
   ```

5. **Commit with conventional commits**
   ```bash
   git commit -m "feat: add new feature"
   git commit -m "fix: resolve bug in auth"
   git commit -m "docs: update README"
   ```

6. **Push and create a Pull Request**
   ```bash
   git push origin feature/your-feature-name
   ```

### Commit Convention

| Prefix | Description |
|--------|-------------|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `docs:` | Documentation changes |
| `style:` | Code style changes (formatting) |
| `refactor:` | Code refactoring |
| `test:` | Adding or updating tests |
| `chore:` | Maintenance tasks |

---

## 📄 License

This project is licensed under the **ISC License** - see the [LICENSE](LICENSE) file for details.

---

## 👥 Team

**Group 404NotFound** - ST0526 CI/CD Project

---

<div align="center">

Made with ❤️ for travelers everywhere

[⬆ Back to Top](#️-travelbuddy)

</div>