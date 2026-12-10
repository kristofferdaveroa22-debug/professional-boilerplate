
import { Router } from 'express';
import { TaskController } from '../controllers/TaskController';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

// All task endpoints require authentication
taskRoutes.use(authMiddleware);

// GET all tasks
taskRoutes.get(
    '/',
    asyncHandler(TaskController.getAll)
);

// CREATE task
taskRoutes.post(
    '/',
    asyncHandler(TaskController.create)
);

// UPDATE task
taskRoutes.put(
    '/:id',
    asyncHandler(TaskController.update)
);

// DELETE task
taskRoutes.delete(
    '/:id',
    asyncHandler(TaskController.delete)
);
