
import 'reflect-metadata';
import express from 'express';
import compression from 'compression';

import { config } from './config/env';
import { AppDataSource } from './config/data-source';
import { logger } from './utils/logger';

import {
    helmetMiddleware,
    corsMiddleware,
    apiLimiter
} from './middleware/security';

import { requestLoggingMiddleware } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Import routes
import { userRoutes } from './routes/userRoutes';
import { healthRoutes } from './routes/healthRoutes';
import { authRoutes } from './routes/authRoutes';
import { taskRoutes } from './routes/taskRoutes';

const app = express();

console.log('DEBUG NODE_ENV:', process.env.NODE_ENV);
console.log('DEBUG CONFIG ENV:', config.env);
console.log('DEBUG IS PRODUCTION:', config.isProd);

// Trust proxy (required for Render)
app.set('trust proxy', 1);

// ==========================================
// SECURITY AND CORS CONFIGURATION
// ==========================================

// Security headers
app.use(helmetMiddleware);

// CORS - Allow deployed Vercel frontend and local development
app.use(corsMiddleware);

// Compression
app.use(compression());

// ==========================================
// REQUEST PARSING
// ==========================================

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ==========================================
// API MIDDLEWARE
// ==========================================

app.use('/api/', apiLimiter);
app.use(requestLoggingMiddleware);

// ==========================================
// REGISTER ROUTES
// ==========================================

app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// ==========================================
// ERROR HANDLING (KEEP LAST)
// ==========================================

app.use(notFoundHandler);
app.use(errorHandler);

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
    try {
        console.log('DEBUG: Starting database connection...');

        await AppDataSource.initialize();

        console.log('DEBUG: Database initialized successfully');
        logger.info('Database connected successfully');

        // Run migrations in production
        if (config.isProd) {
            console.log('DEBUG: Running production migrations...');

            await AppDataSource.runMigrations();

            console.log('DEBUG: Migrations completed successfully');
            logger.info('Migrations executed');
        }

        // Start server
        console.log('DEBUG: About to start Express server...');
        console.log('DEBUG: Configured port:', config.port);

        const server = app.listen(config.port, () => {
            console.log(`SUCCESS: Server running on port ${config.port}`);
            console.log(`SUCCESS: Healthcheck: http://localhost:${config.port}/health`);

            logger.info(`Server running on port ${config.port}`);
            logger.info(`Environment: ${config.env}`);
            logger.info(`Healthcheck: http://localhost:${config.port}/health`);
        });

        server.on('error', (error) => {
            console.error('SERVER LISTEN ERROR:', error);
        });

        // Graceful shutdown
        const gracefulShutdown = async (signal: string) => {
            logger.info(`${signal} received. Starting graceful shutdown...`);

            server.close(async () => {
                try {
                    logger.info('HTTP server closed');

                    if (AppDataSource.isInitialized) {
                        await AppDataSource.destroy();
                    }

                    logger.info('Database connection closed');
                    logger.info('Graceful shutdown complete');

                    process.exit(0);
                } catch (error) {
                    logger.error('Error during graceful shutdown:', error);
                    process.exit(1);
                }
            });

            setTimeout(() => {
                logger.error('Forced shutdown due to timeout');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        console.error('DEBUG STARTUP ERROR:', error);
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
