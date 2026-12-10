
import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import {
    sendSuccess,
    sendCreated,
    sendNoContent,
    sendPaginated,
    createPaginationMeta
} from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserController');

export class UserController {

    // GET ALL USERS
    static async getAll(req: Request, res: Response) {
        const {
            page = 1,
            limit = 10,
            sort = 'createdAt',
            order = 'DESC'
        } = req.query;

        const [users, total] = await UserService.findAll({
            page: Number(page),
            limit: Number(limit),
            sort: sort as string,
            order: order as 'ASC' | 'DESC',
        });

        const meta = createPaginationMeta(
            total,
            Number(page),
            Number(limit)
        );

        logger.info('Users retrieved', {
            count: total,
            page,
            limit
        });

        sendPaginated(res, users, meta);
    }

    // GET DASHBOARD STATISTICS
    static async getStatistics(req: Request, res: Response) {
        const statistics = await UserService.getStatistics();

        logger.info('User statistics retrieved');

        sendSuccess(
            res,
            statistics,
            'Dashboard statistics retrieved successfully'
        );
    }

    // GET USER BY ID
    static async getById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.findById(id);

        logger.info('User retrieved', { userId: id });

        sendSuccess(res, user);
    }

    // CREATE USER - AUTOMATICALLY VERIFIED
    static async create(req: Request, res: Response) {
        const user = await UserService.create(req.body);

        logger.info('User created by admin', {
            userId: user.id,
            email: user.email,
            isVerified: user.isVerified
        });

        sendCreated(
            res,
            user,
            'User created successfully. The account is verified and ready to sign in.'
        );
    }

    // UPDATE USER
    static async update(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.update(id, req.body);

        logger.info('User updated', { userId: id });

        sendSuccess(
            res,
            user,
            'User updated successfully'
        );
    }

    // DELETE USER WITH SELF-DELETION PROTECTION
    static async delete(req: Request, res: Response) {
        const id = Number(req.params.id);

        const requestingUserId = req.user?.userId;

        if (!requestingUserId) {
            throw new Error(
                'Authenticated user information is missing.'
            );
        }

        await UserService.delete(id, requestingUserId);

        logger.info('User deleted', {
            userId: id,
            deletedBy: requestingUserId
        });

        sendNoContent(res);
    }
}
