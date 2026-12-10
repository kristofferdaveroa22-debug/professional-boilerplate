
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { NotFoundError, ForbiddenError } from '../utils/errors';

const taskRepository = AppDataSource.getRepository(Task);

export interface CreateTaskInput {
    title: string;
    description?: string;
    priority?: 'Low' | 'Medium' | 'High';
    dueDate: string;
    assignedTo?: string;
}

export interface UpdateTaskInput {
    title?: string;
    description?: string;
    priority?: 'Low' | 'Medium' | 'High';
    dueDate?: string;
    assignedTo?: string | null;
    status?: 'Pending' | 'Done';
    disabled?: boolean;
}

export class TaskService {

    // GET TASKS
    static async findAll(userId: number, isAdmin: boolean) {
        const query = taskRepository
            .createQueryBuilder('task')
            .leftJoinAndSelect('task.user', 'user')
            .select([
                'task.id',
                'task.title',
                'task.description',
                'task.priority',
                'task.dueDate',
                'task.assignedTo',
                'task.status',
                'task.disabled',
                'task.userId',
                'task.createdAt',
                'task.updatedAt',
                'user.id',
                'user.name',
                'user.email',
            ])
            .orderBy('task.createdAt', 'DESC');

        // Regular users only see their own tasks.
        // Admins can see all tasks.
        if (!isAdmin) {
            query.where('task.userId = :userId', { userId });
        }

        return query.getMany();
    }

    // CREATE TASK
    static async create(userId: number, data: CreateTaskInput) {
        const task = taskRepository.create({
            ...data,
            userId,
            status: 'Pending',
            disabled: false,
        });

        return taskRepository.save(task);
    }

    // UPDATE TASK
    static async update(
        id: number,
        userId: number,
        isAdmin: boolean,
        data: UpdateTaskInput
    ) {
        const task = await taskRepository.findOne({
            where: { id },
            relations: ['user'],
        });

        if (!task) {
            throw new NotFoundError('Task', id);
        }

        if (!isAdmin && task.userId !== userId) {
            throw new ForbiddenError(
                'You are not allowed to update this task.'
            );
        }

        Object.assign(task, data);

        return taskRepository.save(task);
    }

    // DELETE TASK
    static async delete(
        id: number,
        userId: number,
        isAdmin: boolean
    ): Promise<void> {
        const task = await taskRepository.findOne({
            where: { id },
        });

        if (!task) {
            throw new NotFoundError('Task', id);
        }

        if (!isAdmin && task.userId !== userId) {
            throw new ForbiddenError(
                'You are not allowed to delete this task.'
            );
        }

        await taskRepository.remove(task);
    }
}
