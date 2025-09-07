import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const healthData = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services: {
      database: 'healthy', // TODO: Add actual database health check
      blockchain: 'healthy', // TODO: Add actual blockchain health check
      ai: 'healthy' // TODO: Add actual AI service health check
    }
  };

  res.json({
    success: true,
    data: healthData
  });
}));

export default router;
