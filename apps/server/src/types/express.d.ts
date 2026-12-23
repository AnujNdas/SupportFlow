
import type { UserRole } from '../models/User.js';

export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        organizationId: string;
        role: UserRole;
        isActive: boolean;
      };
    }
  }
}
