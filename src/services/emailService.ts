
import nodemailer from 'nodemailer';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';
import { InternalError } from '../utils/errors';

const logger = createLogger('EmailService');

// ==========================================
// FRONTEND URL CONFIGURATION
// ==========================================

// Production uses the deployed Vercel frontend.
// Development uses the local Angular frontend.
const frontendBaseUrl = (
  config.isProd
    ? 'https://auth-frontend-theta-ashen.vercel.app'
    : config.frontendUrl
).replace(/\/+$/, '');

console.log('Email frontend URL:', frontendBaseUrl);

// ==========================================
// BREVO SMTP TRANSPORTER
// ==========================================

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

// Verify SMTP connection on startup
transporter.verify()
  .then(() => {
    console.log('Email service connected successfully');
  })
  .catch((error) => {
    console.error('Email service connection failed:', error);
    logger.error('SMTP connection verification failed', { error });
  });

// ==========================================
// EMAIL SERVICE
// ==========================================

export class EmailService {

  /**
   * Send verification email
   */
  static async sendVerificationEmail(email: string, token: string) {

    const verificationLink =
      `${frontendBaseUrl}/verify-email?token=${encodeURIComponent(token)}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
          }

          .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }

          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #007bff;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }

          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>

      <body>
        <div class="container">

          <h2>Welcome to Our App!</h2>

          <p>
            Thank you for registering.
            Please verify your email address by clicking the button below:
          </p>

          <a href="${verificationLink}" class="button">
            Verify Email Address
          </a>

          <p>Or copy and paste this link into your browser:</p>

          <p style="word-break: break-all; font-size: 12px;">
            ${verificationLink}
          </p>

          <p><strong>This link will expire in 24 hours.</strong></p>

          <p>If you didn't create an account, please ignore this email.</p>

          <div class="footer">
            <p>This is an automated message. Please do not reply.</p>
          </div>

        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Verify Your Email Address',
      html,
    });
  }

  /**
   * Send password reset email
   */
  static async sendPasswordResetEmail(email: string, token: string) {

    const resetLink =
      `${frontendBaseUrl}/reset-password?token=${encodeURIComponent(token)}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
          }

          .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }

          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #dc3545;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
          }

          .warning {
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 10px;
            margin: 20px 0;
          }

          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>

      <body>
        <div class="container">

          <h2>Password Reset Request</h2>

          <p>
            We received a request to reset your password.
            Click the button below to create a new password:
          </p>

          <a href="${resetLink}" class="button">
            Reset Password
          </a>

          <p>Or copy and paste this link into your browser:</p>

          <p style="word-break: break-all; font-size: 12px;">
            ${resetLink}
          </p>

          <div class="warning">
            <strong>This link will expire in 1 hour.</strong>
          </div>

          <p>If you didn't request a password reset, please ignore this email.</p>

          <div class="footer">
            <p>This is an automated message. Please do not reply.</p>
          </div>

        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Reset Your Password',
      html,
    });
  }

  /**
   * Generic email sender
   */
  private static async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
  }) {

    try {
      console.log(`Sending email to: ${options.to}`);

      const info = await transporter.sendMail({
        from: `"Your App" <${config.email.from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
      });

      console.log('Email sent successfully!');
      console.log('Message ID:', info.messageId);

      // Display Ethereal preview URL only when using Ethereal
      if (config.email.host === 'smtp.ethereal.email') {

        const previewUrl = nodemailer.getTestMessageUrl(info);

        console.log('\n======================================');
        console.log('ETHEREAL EMAIL PREVIEW');
        console.log('======================================');
        console.log(previewUrl || 'Preview URL unavailable');
        console.log('======================================\n');
      }

      logger.info('Email sent successfully', {
        to: options.to,
        subject: options.subject,
        messageId: info.messageId,
      });

      return info;

    } catch (error) {

      console.error('FAILED TO SEND EMAIL:', error);

      logger.error('Failed to send email', {
        to: options.to,
        subject: options.subject,
        error,
      });

      throw new InternalError('Failed to send email');
    }
  }
}
