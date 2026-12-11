
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env';

// ==========================================
// HELMET SECURITY
// ==========================================

export const helmetMiddleware = helmet({
    contentSecurityPolicy: config.isProd ? undefined : false,
    crossOriginEmbedderPolicy: false,
});

// ==========================================
// CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
    'https://auth-frontend-theta-ashen.vercel.app',
    'http://localhost:4200',
    'http://localhost:3000',
];

// Normalize configured frontend URL
const configuredFrontendUrl = config.frontendUrl?.replace(/\/+$/, '');

if (configuredFrontendUrl && !allowedOrigins.includes(configuredFrontendUrl)) {
    allowedOrigins.push(configuredFrontendUrl);
}

console.log('CORS Allowed Origins:', allowedOrigins);

export const corsMiddleware = cors({
    origin: (origin, callback) => {

        // Allow requests without Origin (Postman/server-to-server)
        if (!origin) {
            return callback(null, true);
        }

        // Normalize incoming origin
        const normalizedOrigin = origin.replace(/\/+$/, '');

        if (allowedOrigins.includes(normalizedOrigin)) {
            return callback(null, true);
        }

        console.error('CORS BLOCKED ORIGIN:', origin);

        return callback(new Error(`Not allowed by CORS: ${origin}`));
    },

    credentials: true,

    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
    ],

    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
    ],

    optionsSuccessStatus: 204,
});

// ==========================================
// API RATE LIMITER
// ==========================================

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
        },
    },
});
