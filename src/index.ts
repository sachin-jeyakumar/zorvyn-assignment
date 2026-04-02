import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './services/database';
import usersRouter from './routes/users';
import recordsRouter from './routes/records';
import dashboardRouter from './routes/dashboard';
import { ApiResponse } from './types';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Finance backend is running'
  } as ApiResponse<null>);
});

// API Routes
app.use('/api/users', usersRouter);
app.use('/api/records', recordsRouter);
app.use('/api/dashboard', dashboardRouter);

// Root endpoint with API documentation
app.get('/api', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Finance Data Processing and Access Control Backend',
    version: '1.0.0',
    endpoints: {
      users: {
        'GET /api/users': 'Get all users (Admin only)',
        'GET /api/users/:id': 'Get specific user',
        'POST /api/users': 'Create new user (Admin only)',
        'PUT /api/users/:id': 'Update user (Admin only)',
        'DELETE /api/users/:id': 'Delete user (Admin only)'
      },
      records: {
        'GET /api/records': 'Get user financial records with filters',
        'GET /api/records/:id': 'Get specific record',
        'POST /api/records': 'Create record (Analyst, Admin)',
        'PUT /api/records/:id': 'Update record (Analyst, Admin)',
        'DELETE /api/records/:id': 'Delete record (Analyst soft-delete, Admin hard-delete)'
      },
      dashboard: {
        'GET /api/dashboard/summary': 'Get complete dashboard summary (Analyst, Admin)',
        'GET /api/dashboard/totals': 'Get income, expenses, balance totals',
        'GET /api/dashboard/categories': 'Get category-wise breakdown',
        'GET /api/dashboard/trends': 'Get monthly trend data',
        'GET /api/dashboard/recent': 'Get recent activity'
      }
    },
    authentication: {
      method: 'Header-based mock authentication',
      headers: {
        'x-user-id': 'UUID of the user',
        'x-user-role': 'viewer | analyst | admin'
      }
    },
    roles: {
      viewer: 'Can only view dashboard data',
      analyst: 'Can view, create, update records and access analytics',
      admin: 'Full access - can manage users and records'
    }
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  } as ApiResponse<null>);
});

// Error handler
app.use((err: any, req: Request, res: Response) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  } as ApiResponse<null>);
});

// Initialize database and start server
async function start() {
  try {
    await db.initialize();
    console.log('Database initialized successfully');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`API documentation available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
