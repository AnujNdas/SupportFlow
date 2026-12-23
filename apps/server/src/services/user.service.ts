import { User } from '../models/User.js';
import { AppError } from '../utils/app-error.js';

export const getOrganizationAgents = async (requester: {
  id: string;
  organizationId: string;
  role: string;
}) => {
  if (requester.role !== 'admin') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Only admins can view organization agents',
    );
  }

  const agents = await User.find({
    organizationId: requester.organizationId,
    role: 'agent',
    isActive: true,
  })
    .select('_id name')
    .sort({ name: 1 })
    .lean();

  return agents.map((agent) => ({
    id: agent._id.toString(),
    name: agent.name,
  }));
};