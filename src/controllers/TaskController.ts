
import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import {
    sendSuccess,
    sendCreated,
    sendNoContent,
} from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskController');

export class TaskController {

    // GET TASKS
    static async getAll(req: Request, res: Response) {
        const userId = req.user!.userId;
        const isAdmin = req.user!.role === 'ADMIN';

        const tasks = await TaskService.findAll(userId, isAdmin);

        logger.info('Tasks retrieved', {
            count: tasks.length,
            userId,
            isAdmin,
        });

        sendSuccess(res, tasks, 'Tasks retrieved successfully');
    }

    // CREATE TASK
    static async create(req: Request, res: Response) {
        const userId = req.user!.userId;

        const task = await TaskService.create(userId, req.body);

        logger.info('Task created', {
            taskId: task.id,
            userId,
        });

        sendCreated(res, task, 'Task created successfully');
    }

    // UPDATE TASK
    static async update(req: Request, res: Response) {
        const id = Number(req.params.id);
        const userId = req.user!.userId;
        const isAdmin = req.user!.role === 'ADMIN';

        const task = await TaskService.update(
            id,
            userId,
            isAdmin,
            req.body
        );

        logger.info('Task updated', {
            taskId: id,
            userId,
        });

        sendSuccess(res, task, 'Task updated successfully');
    }

    // DELETE TASK
    static async delete(req: Request, res: Response) {
        const id = Number(req.params.id);
        const userId = req.user!.userId;
        const isAdmin = req.user!.role === 'ADMIN';

        await TaskService.delete(id, userId, isAdmin);

        logger.info('Task deleted', {
            taskId: id,
            userId,
        });

        sendNoContent(res);
    }
}
