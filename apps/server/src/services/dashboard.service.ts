
import mongoose from 'mongoose';
import { Ticket } from '../models/Ticket.js';
import { AppError } from '../utils/app-error.js';

interface DashboardRequester {
  id: string;
  organizationId: string;
  role: string;
}

export async function getDashboardSummary(
  requester: DashboardRequester,
) {
  if (
    !mongoose.isValidObjectId(requester.id) ||
    !mongoose.isValidObjectId(requester.organizationId)
  ) {
    throw new AppError(
      400,
      'INVALID_USER_CONTEXT',
      'Invalid authenticated user context',
    );
  }

  if (!['employee', 'agent', 'admin'].includes(requester.role)) {
    throw new AppError(
      403,
      'DASHBOARD_ACCESS_FORBIDDEN',
      'You are not allowed to view dashboard metrics',
    );
  }

  const match: Record<string, unknown> = {
    organizationId: new mongoose.Types.ObjectId(
      requester.organizationId,
    ),
  };

  if (requester.role === 'employee') {
    match.createdBy = new mongoose.Types.ObjectId(requester.id);
  } else if (requester.role === 'agent') {
    match.assignedTo = new mongoose.Types.ObjectId(requester.id);
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [summary] = await Ticket.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              unassigned: {
                $sum: {
                  $cond: [{ $eq: ['$assignedTo', null] }, 1, 0],
                },
              },
              createdLast7Days: {
                $sum: {
                  $cond: [
                    { $gte: ['$createdAt', sevenDaysAgo] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          { $project: { _id: 0 } },
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],
        byPriority: [
          { $group: { _id: '$priority', count: { $sum: 1 } } },
        ],
        byCategory: [
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ],
      },
    },
  ]);

  return {
    totals: summary.totals[0] ?? {
      total: 0,
      unassigned: 0,
      createdLast7Days: 0,
    },
    byStatus: summary.byStatus,
    byPriority: summary.byPriority,
    byCategory: summary.byCategory,
  };
}
