import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class MeetingNotificationService {
  private readonly logger = new Logger(MeetingNotificationService.name);
  private isRunning = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // Every 5 minutes, email both participants of meetings starting within 30 minutes
  @Cron('*/5 * * * *')
  async handleCron() {
    if (this.isRunning) return;
    this.isRunning = true;
    try {
      await this.checkAndSendNotifications();
    } catch (error) {
      this.logger.error(`Notification scheduler error: ${String(error)}`);
    } finally {
      this.isRunning = false;
    }
  }

  async checkAndSendNotifications(): Promise<{ meetingsNotified: number }> {
    const now = new Date();
    const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);

    const upcomingMeetings = await this.prisma.meeting.findMany({
      where: { start: { gte: now, lte: thirtyMinutesFromNow } },
      include: {
        User: { select: { id: true, name: true, email: true } },
        Teacher: { select: { id: true, name: true, email: true } },
      },
    });

    for (const meeting of upcomingMeetings) {
      await this.sendMeetingNotification(meeting);
    }

    if (upcomingMeetings.length > 0) {
      this.logger.log(
        `Sent notifications for ${upcomingMeetings.length} upcoming meetings`,
      );
    }
    return { meetingsNotified: upcomingMeetings.length };
  }

  private async sendMeetingNotification(meeting: {
    title: string;
    start: Date;
    link: string;
    User: { name: string; email: string };
    Teacher: { name: string; email: string };
  }) {
    const meetingTime = new Date(meeting.start);
    const now = new Date();
    const minutesUntilMeeting = Math.floor(
      (meetingTime.getTime() - now.getTime()) / (1000 * 60),
    );

    const subject = `Meeting Reminder: ${meeting.title}`;
    const emailContent = `
      <h2>Meeting Reminder</h2>
      <p>Your meeting "${meeting.title}" starts in ${minutesUntilMeeting} minutes.</p>
      <p><strong>Time:</strong> ${meetingTime.toUTCString()}</p>
      <p><strong>Join link:</strong> <a href="${meeting.link}">${meeting.link}</a></p>
      <p>Best regards,<br>The MyTutor Team</p>
    `;

    const recipients = [meeting.User.email, meeting.Teacher.email];
    for (const email of recipients) {
      await this.mail.sendEmail(email, subject, emailContent, emailContent);
    }
  }
}
