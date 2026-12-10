
import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AdminMiddleware');

export const adminMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // User must be authenticated first
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        // Only ADMIN accounts are allowed
        if (req.user.role !== 'ADMIN') {
            logger.warn('Admin access denied', {
                userId: req.user.userId,
                email: req.user.email,
                role: req.user.role,
                path: req.path,
            });

            throw new ForbiddenError(
                'Access denied. Admin privileges required.'
            );
        }

        logger.info('Admin access granted', {
            userId: req.user.userId,
        });

        next();

    } catch (error) {
        next(error);
    }
};
