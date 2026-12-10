
import jwt, { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
    email: string;
    password: string;
}

interface TokenPayload {
    userId: number;
    email: string;
    role: 'ADMIN' | 'USER';
}

interface AuthResponse {
    token: string;
    user: {
        id: number;
        email: string;
        name: string;
        role: 'ADMIN' | 'USER';
    };
}

export class AuthService {

    // LOGIN
    static async login(input: LoginInput): Promise<AuthResponse> {
        const email = input.email.trim().toLowerCase();
        const { password } = input;

        const user = await userRepository.findOne({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                password: true,
                isActive: true,
                isVerified: true,
                role: true,
            },
        });

        if (!user) {
            logger.warn('Login attempt with non-existent email', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        if (!user.isVerified) {
            logger.warn('Login attempt for unverified account', { email });
            throw new UnauthorizedError(
                'Please verify your email address before logging in. Check your inbox for the verification link.'
            );
        }

        if (!user.isActive) {
            logger.warn('Login attempt for inactive account', { email });
            throw new UnauthorizedError('Account is deactivated');
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            logger.warn('Login attempt with wrong password', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        const tokenPayload: TokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role,
        };

        const token = jwt.sign(
            tokenPayload,
            config.jwt.secret,
            {
                expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
            }
        );

        logger.info('User logged in successfully', {
            userId: user.id,
            email,
            role: user.role,
        });

        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        };
    }

    // VERIFY JWT TOKEN
    static async verifyToken(token: string): Promise<TokenPayload> {
        try {
            const decoded = jwt.verify(token, config.jwt.secret);

            if (
                typeof decoded === 'string' ||
                typeof decoded.userId !== 'number' ||
                typeof decoded.email !== 'string' ||
                (decoded.role !== 'ADMIN' && decoded.role !== 'USER')
            ) {
                throw new UnauthorizedError('Invalid token payload');
            }

            return {
                userId: decoded.userId,
                email: decoded.email,
                role: decoded.role,
            };

        } catch (error: unknown) {
            if (error instanceof UnauthorizedError) {
                throw error;
            }

            if (error instanceof TokenExpiredError) {
                throw new UnauthorizedError('Token has expired');
            }

            if (error instanceof JsonWebTokenError) {
                throw new UnauthorizedError('Invalid token');
            }

            logger.error('Token verification failed', { error });
            throw new UnauthorizedError('Authentication failed');
        }
    }

    // GET USER FROM TOKEN
    static async getUserFromToken(token: string): Promise<User> {
        const decoded = await this.verifyToken(token);

        const user = await userRepository.findOne({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                isActive: true,
                isVerified: true,
                role: true,
                createdAt: true,
            },
        });

        if (!user) {
            throw new UnauthorizedError('User not found');
        }

        if (!user.isVerified) {
            throw new UnauthorizedError('Email address is not verified');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        return user;
    }
}
