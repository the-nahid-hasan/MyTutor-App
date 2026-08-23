import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: this.config.get<string>('app.email'),
        pass: this.config.get<string>('app.emailPassword'),
      },
    });
  }

  async sendEmail(
    to: string,
    subject: string,
    text: string,
    html?: string,
  ): Promise<void> {
    const from = this.config.get<string>('app.email');
    try {
      await this.transporter.sendMail({
        from: `"MyTutor" <${from}>`,
        to,
        subject,
        text,
        html,
      });
      this.logger.log(`Email sent to ${to} (${subject})`);
    } catch (error) {
      this.logger.error(`Error sending email to ${to}: ${String(error)}`);
    }
  }

  verificationEmailHtml(code: string): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to MyTutor!</h2>
        <p>Thank you for joining our tutoring platform. To complete your registration, please verify your email address.</p>
        <div style="background-color: #f0f0f0; padding: 20px; text-align: center; margin: 20px 0;">
          <h3>Your verification code is:</h3>
          <div style="font-size: 24px; font-weight: bold; color: #007bff; letter-spacing: 3px;">${code}</div>
        </div>
        <p>This code will expire in 24 hours. If you didn't create an account with MyTutor, please ignore this email.</p>
        <p>Best regards,<br>The MyTutor Team</p>
      </div>
    `;
  }
}
