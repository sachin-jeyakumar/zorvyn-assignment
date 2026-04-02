import { Router, Request, Response } from 'express';
import { authenticate, authorize, canManageUsers } from '../middleware/auth';
import { userService } from '../services/user';
import { Role, ApiResponse, User } from '../types';

const router = Router();

// All user routes require authentication
router.use(authenticate);

/**
 * GET /users
 * Get all users (Admin only)
 */
router.get('/', authorize(Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const users = await userService.getAllUsers();
    res.json({
      success: true,
      data: users,
      message: 'Users retrieved successfully'
    } as ApiResponse<User[]>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /users/:id
 * Get a specific user
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = await userService.getUserById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: user
    } as ApiResponse<User>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * POST /users
 * Create a new user (Admin only)
 */
router.post('/', authorize(Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { email, name, role } = req.body;

    // Validate input
    if (!email || !name || !role) {
      return res.status(400).json({
        success: false,
        error: 'Email, name, and role are required'
      } as ApiResponse<null>);
    }

    if (!Object.values(Role).includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role. Must be one of: viewer, analyst, admin'
      } as ApiResponse<null>);
    }

    const user = await userService.createUser(email, name, role);

    res.status(201).json({
      success: true,
      data: user,
      message: 'User created successfully'
    } as ApiResponse<User>);
  } catch (error: any) {
    if (error.message.includes('Email already exists')) {
      return res.status(409).json({
        success: false,
        error: 'Email already exists'
      } as ApiResponse<null>);
    }

    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * PUT /users/:id
 * Update a user (Admin only)
 */
router.put('/:id', authorize(Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const user = await userService.updateUser(id, updates);

    res.json({
      success: true,
      data: user,
      message: 'User updated successfully'
    } as ApiResponse<User>);
  } catch (error: any) {
    if (error.message.includes('User not found')) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      } as ApiResponse<null>);
    }

    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * DELETE /users/:id
 * Delete a user (Admin only)
 */
router.delete('/:id', authorize(Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await userService.getUserById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      } as ApiResponse<null>);
    }

    await userService.deleteUser(id);

    res.json({
      success: true,
      message: 'User deleted successfully'
    } as ApiResponse<null>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

export default router;
