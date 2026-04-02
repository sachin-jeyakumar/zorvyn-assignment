import { Request, Response, NextFunction } from 'express';
import { Role, AuthRequest } from '../types';

// Extend Express Request to include auth info
declare global {
  namespace Express {
    interface Request {
      auth?: AuthRequest;
    }
  }
}

// Mock authentication middleware
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const userId = req.headers['x-user-id'] as string;
  const role = req.headers['x-user-role'] as string;

  if (!userId || !role) {
    return res.status(401).json({
      success: false,
      error: 'Missing authentication headers: x-user-id and x-user-role required'
    });
  }

  if (!Object.values(Role).includes(role as Role)) {
    return res.status(401).json({
      success: false,
      error: 'Invalid role'
    });
  }

  req.auth = {
    user_id: userId,
    role: role as Role
  };

  next();
};

// Authorization middleware factory
export const authorize = (...allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions for this action'
      });
    }

    next();
  };
};

// Role-based permissions helper
export const canViewRecords = (role: Role): boolean => {
  return [Role.VIEWER, Role.ANALYST, Role.ADMIN].includes(role);
};

export const canCreateRecord = (role: Role): boolean => {
  return [Role.ANALYST, Role.ADMIN].includes(role);
};

export const canUpdateRecord = (role: Role): boolean => {
  return [Role.ANALYST, Role.ADMIN].includes(role);
};

export const canDeleteRecord = (role: Role): boolean => {
  return [Role.ADMIN].includes(role);
};

export const canManageUsers = (role: Role): boolean => {
  return [Role.ADMIN].includes(role);
};

export const canViewAnalytics = (role: Role): boolean => {
  return [Role.ANALYST, Role.ADMIN].includes(role);
};
