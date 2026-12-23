
import type { RequestHandler } from 'express';
import { getDashboardSummary } from '../services/dashboard.service.js';

export const getDashboardSummaryHandler: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const result = await getDashboardSummary(req.user);

    return res.status(200).json({
      success: true,
      message: 'Dashboard summary retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
