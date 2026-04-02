# Finance Data Processing and Access Control Backend

A production-quality backend API for managing financial records with role-based access control, built with Node.js, Express, TypeScript, and SQLite.

## Project Overview

This backend system provides a complete solution for:
- **User & Role Management**: Create and manage users with three role tiers (Viewer, Analyst, Admin)
- **Financial Records Management**: Full CRUD operations for income/expense entries
- **Dashboard Analytics**: Comprehensive summary data including totals, category breakdown, and monthly trends
- **Access Control**: Middleware-enforced role-based permissions for all operations

## Architecture

### Project Structure
```
src/
├── index.ts                 # Main application entry point
├── types/
│   └── index.ts            # TypeScript interfaces and enums
├── middleware/
│   └── auth.ts             # Authentication & authorization middleware
├── services/
│   ├── database.ts         # SQLite database abstraction layer
│   ├── user.ts             # User management business logic
│   └── records.ts          # Financial records business logic
└── routes/
    ├── users.ts            # User management endpoints
    ├── records.ts          # Financial records endpoints
    └── dashboard.ts        # Analytics & dashboard endpoints
```

### Key Design Decisions

1. **Mock Authentication**: Header-based authentication using `x-user-id` and `x-user-role` headers for development flexibility
2. **Soft Delete for Records**: Analysts can soft-delete records, Admins can hard-delete for data recovery
3. **SQLite Database**: Lightweight, file-based persistence with indexed queries for performance
4. **Service Layer**: Business logic separated from routes for reusability and testability
5. **Type Safety**: Full TypeScript implementation with strict mode enabled

## Installation

### Prerequisites
- Node.js >= 16
- npm or yarn

### Setup Steps

```bash
# Install dependencies
npm install

# Create .env file (optional)
echo "PORT=3000" > .env

# Build TypeScript
npm run build

# Start development server
npm run dev

# Or start production server
npm start
```

The server will start on `http://localhost:3000`

## API Documentation

### Authentication

All endpoints (except `/health` and `/api`) require authentication headers:

```
x-user-id: <uuid>
x-user-role: viewer | analyst | admin
```

### User Management

#### Get All Users (Admin Only)
```
GET /api/users
Authorization: x-user-role: admin
Response: { success: true, data: User[] }
```

#### Get User by ID
```
GET /api/users/:id
Response: { success: true, data: User }
```

#### Create User (Admin Only)
```
POST /api/users
Body: {
  "email": "user@example.com",
  "name": "John Doe",
  "role": "analyst"
}
Response: { success: true, data: User, message: "User created successfully" }
```

#### Update User (Admin Only)
```
PUT /api/users/:id
Body: {
  "name": "Jane Doe",
  "role": "admin",
  "status": "inactive"
}
Response: { success: true, data: User, message: "User updated successfully" }
```

#### Delete User (Admin Only)
```
DELETE /api/users/:id
Response: { success: true, message: "User deleted successfully" }
```

### Financial Records

#### Get Records (with Filters)
```
GET /api/records?startDate=2024-01-01&endDate=2024-12-31&category=food&type=expense&limit=50&offset=0
Response: { success: true, data: FinancialRecord[] }

Query Parameters:
- startDate: ISO date string (optional)
- endDate: ISO date string (optional)
- category: string (optional)
- type: "income" | "expense" (optional)
- limit: number, max 100 (default: 50)
- offset: number (default: 0)
```

#### Get Record by ID
```
GET /api/records/:id
Response: { success: true, data: FinancialRecord }
```

#### Create Record (Analyst, Admin Only)
```
POST /api/records
Body: {
  "amount": 150.50,
  "type": "expense",
  "category": "groceries",
  "description": "Weekly shopping",
  "date": "2024-01-15T10:30:00Z"
}
Response: { success: true, data: FinancialRecord, message: "Record created successfully" }
```

#### Update Record (Analyst, Admin Only)
```
PUT /api/records/:id
Body: {
  "amount": 175.00,
  "category": "food"
}
Response: { success: true, data: FinancialRecord, message: "Record updated successfully" }
```

#### Delete Record (Analyst soft-delete, Admin hard-delete)
```
DELETE /api/records/:id
Response: { success: true, message: "Record deleted successfully" }
```

### Dashboard Analytics (Analyst, Admin Only)

#### Get Complete Dashboard Summary
```
GET /api/dashboard/summary
Response: {
  success: true,
  data: {
    total_income: 5000,
    total_expenses: 3200,
    net_balance: 1800,
    category_totals: {
      "groceries": -150,
      "salary": 5000,
      "utilities": -200
    },
    recent_activity: [FinancialRecord, ...],
    monthly_trend: [MonthlyTrend, ...]
  }
}
```

#### Get Quick Totals
```
GET /api/dashboard/totals
Response: {
  success: true,
  data: {
    total_income: 5000,
    total_expenses: 3200,
    net_balance: 1800
  }
}
```

#### Get Category Breakdown
```
GET /api/dashboard/categories
Response: {
  success: true,
  data: {
    "groceries": -150,
    "salary": 5000,
    "utilities": -200
  }
}
```

#### Get Monthly Trends
```
GET /api/dashboard/trends
Response: {
  success: true,
  data: [
    {
      "month": "2024-01",
      "income": 5000,
      "expenses": 2500,
      "balance": 2500
    },
    ...
  ]
}
```

#### Get Recent Activity
```
GET /api/dashboard/recent
Response: {
  success: true,
  data: [FinancialRecord, ...]
}
```

## Role-Based Access Control

### Viewer Role
- ✅ View financial records
- ✅ Access dashboard (no analytics access)
- ❌ Cannot create, update, or delete records
- ❌ Cannot manage users

### Analyst Role
- ✅ View financial records with advanced filtering
- ✅ Create new records
- ✅ Update own records
- ✅ Soft delete records (marked as deleted, recoverable)
- ✅ Access full dashboard analytics
- ❌ Cannot manage users
- ❌ Cannot hard delete records

### Admin Role
- ✅ Full access to all operations
- ✅ Manage users (create, update, delete)
- ✅ Hard delete financial records (permanent)
- ✅ Access all analytics and data

## Data Models

### User
```typescript
{
  id: string (UUID);
  email: string (unique);
  name: string;
  role: "viewer" | "analyst" | "admin";
  status: "active" | "inactive";
  created_at: ISO datetime;
  updated_at: ISO datetime;
}
```

### FinancialRecord
```typescript
{
  id: string (UUID);
  user_id: string;
  amount: number (positive);
  type: "income" | "expense";
  category: string;
  description?: string;
  date: ISO datetime;
  is_deleted: 0 | 1 (soft delete flag);
  created_at: ISO datetime;
  updated_at: ISO datetime;
}
```

### DashboardSummary
```typescript
{
  total_income: number;
  total_expenses: number;
  net_balance: number;
  category_totals: Record<string, number>;
  recent_activity: FinancialRecord[];
  monthly_trend?: MonthlyTrend[];
}
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "error": "Error description"
}
```

### HTTP Status Codes
- **200**: Successful GET/PUT request
- **201**: Successful POST request (resource created)
- **400**: Bad request (validation error)
- **401**: Unauthorized (missing authentication)
- **403**: Forbidden (insufficient permissions)
- **404**: Resource not found
- **409**: Conflict (e.g., duplicate email)
- **500**: Internal server error

## Validation

### Input Validation
- Email: Valid format required
- Amount: Must be positive number
- Date: Must be valid ISO 8601 format
- Role: Must be one of: viewer, analyst, admin
- Type: Must be one of: income, expense
- Category: Non-empty string

### Business Logic Validation
- Duplicate email prevention
- Amount > 0 enforcement
- Date format validation
- Role-based operation restrictions

## Database

### Schema
The system uses SQLite with the following tables:

**users**
- id (PRIMARY KEY)
- email (UNIQUE NOT NULL)
- name
- role
- status
- created_at, updated_at

**financial_records**
- id (PRIMARY KEY)
- user_id (FOREIGN KEY)
- amount, type, category, description
- date, is_deleted
- created_at, updated_at
- Indexes on: user_id, date, category

Database file: `finance.db` (created automatically)

## Testing the API

### Using cURL

```bash
# Get health check
curl http://localhost:3000/health

# Create a user (Admin)
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "x-user-id: admin-id-123" \
  -H "x-user-role: admin" \
  -d '{
    "email": "analyst@example.com",
    "name": "Jane Analyst",
    "role": "analyst"
  }'

# Create a financial record (Analyst)
curl -X POST http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-id-456" \
  -H "x-user-role: analyst" \
  -d '{
    "amount": 150.50,
    "type": "expense",
    "category": "groceries",
    "description": "Weekly shopping",
    "date": "2024-01-15T10:30:00Z"
  }'

# Get dashboard summary (Analyst)
curl http://localhost:3000/api/dashboard/summary \
  -H "x-user-id: user-id-456" \
  -H "x-user-role: analyst"
```

## Deployment Considerations

### For Production
1. Replace header-based mock auth with JWT tokens or OAuth2
2. Add database connection pooling for concurrent requests
3. Implement rate limiting and request throttling
4. Add request logging and monitoring
5. Use environment variables for configuration
6. Add database backup strategy
7. Implement caching for expensive queries
8. Add API versioning

### Environment Variables
```
PORT=3000                    # Server port
NODE_ENV=development         # Environment mode
DATABASE_PATH=./finance.db   # SQLite database path
```

## Code Quality

- ✅ Full TypeScript with strict mode
- ✅ Proper error handling and validation
- ✅ Service layer separation of concerns
- ✅ Middleware for cross-cutting concerns
- ✅ Type-safe interfaces for all data
- ✅ Consistent error response format
- ✅ SQL query parameterization (no SQL injection)
- ✅ CORS enabled for frontend integration

## Assumptions & Design Tradeoffs

### Assumptions
1. Mock authentication is sufficient for this assessment (not production JWT)
2. Single user database (not multi-tenant)
3. Users can only access their own records by default
4. SQLite is acceptable for this scope (not PostgreSQL/MySQL)
5. No authentication persistence needed across restarts

### Tradeoffs
1. **Soft vs Hard Delete**: Analysts get soft-delete for safety, Admins get hard-delete for management
2. **Header-based Auth**: Simpler testing, but less secure than token-based
3. **In-memory Aggregation**: Dashboard stats calculated in-memory vs database aggregation
4. **No Pagination by Default**: Recent activity limited to 10 records for simplicity

## Future Enhancements

- [ ] JWT token-based authentication
- [ ] Multi-tenant support
- [ ] Budget creation and tracking
- [ ] Recurring transaction support
- [ ] Receipt/attachment storage
- [ ] Real-time notifications
- [ ] Advanced search and filtering
- [ ] Data export (CSV, PDF)
- [ ] Integration tests
- [ ] API rate limiting
- [ ] Request/response logging
- [ ] GraphQL API variant

## Support & Documentation

For API documentation in JSON format, visit:
```
http://localhost:3000/api
```

Health check endpoint:
```
http://localhost:3000/health
```
