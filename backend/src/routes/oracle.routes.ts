import { Router } from 'express';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

// Placeholder oracle routes
router.get('/prices', asyncHandler(async (req: any, res: any) => {
  res.json({
    success: true,
    data: {
      message: 'Oracle prices endpoint - implementation pending'
    }
  });
}));

export default router;
