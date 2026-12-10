
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import {
    NotFoundError,
    ConflictError,
    BadRequestError
} from '../utils/errors';
import bcrypt from 'bcrypt';

const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

type UserRole = 'ADMIN' | 'USER';

type SafeUser = Pick<
    User,
    | 'id'
    | 'name'
    | 'email'
    | 'isActive'
    | 'role'
    | 'isVerified'
    | 'age'
    | 'createdAt'
    | 'updatedAt'
>;

export class UserService {

    private static toSafeUser(user: User): SafeUser {
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            isActive: user.isActive,
            role: user.role,
            isVerified: user.isVerified,
            age: user.age,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }

    private static validateRole(role: unknown): UserRole {
        if (role !== 'ADMIN' && role !== 'USER') {
            throw new BadRequestError(
                'Role must be either ADMIN or USER.'
            );
        }

        return role;
    }

    // GET ALL USERS
    static async findAll(
        options: FindAllOptions
    ): Promise<[SafeUser[], number]> {

        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;

        const [users, total] = await userRepository.findAndCount({
            select: [
                'id',
                'name',
                'email',
                'isActive',
                'role',
                'isVerified',
                'age',
                'createdAt',
                'updatedAt',
            ],
            order: { [sort]: order },
            skip,
            take: limit,
        });

        return [users.map(user => this.toSafeUser(user)), total];
    }

    // GET USER BY ID
    static async findById(id: number): Promise<SafeUser> {

        const user = await userRepository.findOne({
            where: { id },
            select: [
                'id',
                'name',
                'email',
                'isActive',
                'role',
                'isVerified',
                'age',
                'createdAt',
                'updatedAt',
            ],
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        return this.toSafeUser(user);
    }

    // CREATE USER
    static async create(data: {
        name: string;
        email: string;
        password: string;
        age?: number | null;
        role?: UserRole;
    }): Promise<SafeUser> {

        const existing = await userRepository.findOne({
            where: { email: data.email },
        });

        if (existing) {
            throw new ConflictError(
                'A user with this email already exists'
            );
        }

        const role: UserRole =
            data.role === undefined
                ? 'USER'
                : this.validateRole(data.role);

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const user = userRepository.create({
            name: data.name,
            email: data.email,
            password: hashedPassword,
            ...(data.age != null ? { age: data.age } : {}),
            role,
            isActive: true,
            isVerified: true,
            verificationToken: null,
            verificationTokenExpiry: null,
        });

        const savedUser = await userRepository.save(user);

        return this.toSafeUser(savedUser);
    }

    // UPDATE USER
    static async update(
        id: number,
        data: {
            name?: string;
            email?: string;
            age?: number | null;
            isActive?: boolean;
            role?: UserRole;
        }
    ): Promise<SafeUser> {

        const user = await userRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (data.email && data.email !== user.email) {
            const existing = await userRepository.findOne({
                where: { email: data.email },
            });

            if (existing) {
                throw new ConflictError(
                    'A user with this email already exists'
                );
            }
        }

        if (data.role !== undefined) {
            user.role = this.validateRole(data.role);
        }

        if (data.name !== undefined) {
            user.name = data.name;
        }

        if (data.email !== undefined) {
            user.email = data.email;
        }

        if (data.age != null) {
            user.age = data.age;
        }

        if (data.isActive !== undefined) {
            user.isActive = data.isActive;
        }

        const updatedUser = await userRepository.save(user);

        return this.toSafeUser(updatedUser);
    }

    // GET DASHBOARD STATISTICS
    static async getStatistics() {
        const [
            totalUsers,
            activeUsers,
            inactiveUsers,
            verifiedUsers,
            unverifiedUsers,
            adminUsers,
            regularUsers,
        ] = await Promise.all([
            userRepository.count(),
            userRepository.countBy({ isActive: true }),
            userRepository.countBy({ isActive: false }),
            userRepository.countBy({ isVerified: true }),
            userRepository.countBy({ isVerified: false }),
            userRepository.countBy({ role: 'ADMIN' }),
            userRepository.countBy({ role: 'USER' }),
        ]);

        return {
            totalUsers,
            activeUsers,
            inactiveUsers,
            verifiedUsers,
            unverifiedUsers,
            adminUsers,
            regularUsers,
        };
    }

    // DELETE USER
    static async delete(
        id: number,
        requestingUserId: number
    ): Promise<void> {

        if (id === requestingUserId) {
            throw new ConflictError(
                'You cannot delete your own account.'
            );
        }

        const user = await userRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        await userRepository.remove(user);
    }
}
