import type { RequestHandler } from 'express';
import { getOrganizationAgents } from '../services/user.service.js';

export const getOrganizationAgentsHandler: RequestHandler = async (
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

    const agents = await getOrganizationAgents(req.user);

    return res.status(200).json({
      success: true,
      message: 'Organization agents retrieved successfully',
      data: agents,
    });
  } catch (error) {
    next(error);
  }
};