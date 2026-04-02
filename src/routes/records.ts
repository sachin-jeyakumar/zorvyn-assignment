import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { recordService } from '../services/records';
import { Role, ApiResponse, FinancialRecord, RecordType, DashboardSummary } from '../types';

const router = Router();

// All record routes require authentication
router.use(authenticate);

/**
 * GET /records
 * Get financial records for authenticated user with optional filters
 * Viewers, Analysts, and Admins can view records
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, category, type, limit = 50, offset = 0 } = req.query;

    const filters: any = {
      limit: Math.min(Number(limit) || 50, 100),
      offset: Number(offset) || 0
    };

    if (startDate) filters.startDate = startDate as string;
    if (endDate) filters.endDate = endDate as string;
    if (category) filters.category = category as string;
    if (type && Object.values(RecordType).includes(type as RecordType)) {
      filters.type = type as RecordType;
    }

    const records = await recordService.getRecordsByUserId(req.auth!.user_id, filters);

    res.json({
      success: true,
      data: records,
      message: `Retrieved ${records.length} records`
    } as ApiResponse<FinancialRecord[]>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /records/:id
 * Get a specific record
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const record = await recordService.getRecordById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Record not found'
      } as ApiResponse<null>);
    }

    res.json({
      success: true,
      data: record
    } as ApiResponse<FinancialRecord>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * POST /records
 * Create a new financial record (Analyst and Admin only)
 */
router.post('/', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { amount, type, category, description, date } = req.body;

    // Validate required fields
    if (!amount || !type || !category || !date) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, type, category, date'
      } as ApiResponse<null>);
    }

    // Validate types
    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be a positive number'
      } as ApiResponse<null>);
    }

    if (!Object.values(RecordType).includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid type. Must be "income" or "expense"'
      } as ApiResponse<null>);
    }

    if (typeof category !== 'string' || category.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Category must be a non-empty string'
      } as ApiResponse<null>);
    }

    // Create record
    const record = await recordService.createRecord(
      req.auth!.user_id,
      amount,
      type,
      category,
      description || '',
      date
    );

    res.status(201).json({
      success: true,
      data: record,
      message: 'Record created successfully'
    } as ApiResponse<FinancialRecord>);
  } catch (error: any) {
    if (error.message.includes('Invalid date format')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use ISO 8601 format'
      } as ApiResponse<null>);
    }

    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * PUT /records/:id
 * Update a financial record (Analyst and Admin only)
 */
router.put('/:id', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate update data
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No updates provided'
      } as ApiResponse<null>);
    }

    const record = await recordService.updateRecord(id, updates);

    res.json({
      success: true,
      data: record,
      message: 'Record updated successfully'
    } as ApiResponse<FinancialRecord>);
  } catch (error: any) {
    if (error.message.includes('Record not found')) {
      return res.status(404).json({
        success: false,
        error: 'Record not found'
      } as ApiResponse<null>);
    }

    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * DELETE /records/:id
 * Delete a record - soft delete for Analysts, hard delete for Admins
 */
router.delete('/:id', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const record = await recordService.getRecordById(id);
    if (!record) {
      return res.status(404).json({
        success: false,
        error: 'Record not found'
      } as ApiResponse<null>);
    }

    // Admins can hard delete, Analysts get soft delete
    if (req.auth!.role === Role.ADMIN) {
      await recordService.hardDeleteRecord(id);
    } else {
      await recordService.softDeleteRecord(id);
    }

    res.json({
      success: true,
      message: 'Record deleted successfully'
    } as ApiResponse<null>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

export default router;
