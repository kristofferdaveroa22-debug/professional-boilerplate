
import { DataSource } from 'typeorm';
import { config } from './env';
import { User } from '../entities/User';
import { Task } from '../entities/Task';
import path from 'path';

export const AppDataSource = new DataSource({
    type: 'mysql',

    // Database connection
    host: config.db.host,
    port: config.db.port,
    username: config.db.username,
    password: config.db.password,
    database: config.db.database,

    // SSL for cloud database
    ssl: config.db.ssl
        ? { rejectUnauthorized: false }
        : undefined,

    // Entities
    entities: [User, Task],

    // Never synchronize automatically in production
    synchronize: false,

    // Database migrations
    migrations: [
        path.join(__dirname, '../migrations/*.{ts,js}')
    ],

    // Logging
    logging: config.isDev
        ? ['error', 'warn', 'info']
        : ['error'],

    // Connection pool
    extra: {
        connectionLimit: config.isProd ? 20 : 5,
    },
});
