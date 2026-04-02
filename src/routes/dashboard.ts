import { Router, Request, Response } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { recordService } from '../services/records';
import { Role, ApiResponse, DashboardSummary } from '../types';

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

/**
 * GET /dashboard/summary
 * Get dashboard summary with analytics (Analyst and Admin only)
 */
router.get('/summary', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const summary = await recordService.getDashboardSummary(req.auth!.user_id);

    res.json({
      success: true,
      data: summary,
      message: 'Dashboard summary retrieved successfully'
    } as ApiResponse<DashboardSummary>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /dashboard/totals
 * Get quick totals (total income, expenses, balance)
 */
router.get('/totals', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const summary = await recordService.getDashboardSummary(req.auth!.user_id);

    const totals = {
      total_income: summary.total_income,
      total_expenses: summary.total_expenses,
      net_balance: summary.net_balance
    };

    res.json({
      success: true,
      data: totals,
      message: 'Totals retrieved successfully'
    } as ApiResponse<typeof totals>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /dashboard/categories
 * Get category-wise breakdown
 */
router.get('/categories', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const summary = await recordService.getDashboardSummary(req.auth!.user_id);

    res.json({
      success: true,
      data: summary.category_totals,
      message: 'Category totals retrieved successfully'
    } as ApiResponse<typeof summary.category_totals>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /dashboard/trends
 * Get monthly trend data
 */
router.get('/trends', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const summary = await recordService.getDashboardSummary(req.auth!.user_id);

    res.json({
      success: true,
      data: summary.monthly_trend,
      message: 'Monthly trends retrieved successfully'
    } as ApiResponse<typeof summary.monthly_trend>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

/**
 * GET /dashboard/recent
 * Get recent activity
 */
router.get('/recent', authorize(Role.ANALYST, Role.ADMIN), async (req: Request, res: Response) => {
  try {
    const summary = await recordService.getDashboardSummary(req.auth!.user_id);

    res.json({
      success: true,
      data: summary.recent_activity,
      message: 'Recent activity retrieved successfully'
    } as ApiResponse<typeof summary.recent_activity>);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    } as ApiResponse<null>);
  }
});

export default router;
