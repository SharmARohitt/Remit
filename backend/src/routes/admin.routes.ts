import { Router } from 'express';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

// Placeholder admin routes
router.get('/stats', asyncHandler(async (req: any, res: any) => {
  res.json({
    success: true,
    data: {
      message: 'Admin stats endpoint - implementation pending'
    }
  });
}));

export default router;
