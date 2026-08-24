import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestError, NotFoundError } from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';
import { CreateMeetingDto, UpdateMeetingDto } from '../posts/dto/post.dto';

/** The timezone every session time in this app is quoted in. */
const BD_OFFSET = '+06:00';

@Injectable()
export class MeetingService {
  private readonly logger = new Logger(MeetingService.name);

  constructor(private readonly prisma: PrismaService) {}

  // Meeting times arrive as Bangladesh wall-clock (UTC+6) from <input type="date">
  // and <input type="time">, and are stored as UTC instants.
  //
  // The offset has to be part of the string: `new Date('...T20:00:00')` with no
  // offset is parsed in the *server's* timezone, so subtracting six hours by hand
  // afterwards double-converts on any machine that is already set to UTC+6 —
  // which is what made a session booked for 20:00 turn up as 14:00 in the UI,
  // while a reschedule (which posts a full ISO string) kept the right time.
  private convertBdTimeToUtc(dateStr: string, timeStr: string): Date {
    const instant = new Date(`${dateStr}T${timeStr}:00${BD_OFFSET}`);
    if (isNaN(instant.getTime())) {
      throw new BadRequestError('Invalid date or time format');
    }
    return instant;
  }

  async createMeeting(dto: CreateMeetingDto) {
    const start = this.convertBdTimeToUtc(dto.date, dto.start);
    const end = this.convertBdTimeToUtc(dto.date, dto.end);

    await this.prisma.meeting.create({
      data: {
        title: dto.title,
        userId: dto.userId,
        teacherId: dto.teacherId,
        postId: dto.postId,
        start,
        end,
        link: dto.link,
        date: this.convertBdTimeToUtc(dto.date, '00:00'),
      },
    });

    await this.prisma.post.update({
      where: { id: dto.postId },
      data: { booked: true },
    });

    return { message: 'Meeting created successfully!' };
  }

  async getMeetingsByUserId(userId: string, role: string) {
    return this.prisma.meeting.findMany({
      where: {
        [role === 'TEACHER' ? 'teacherId' : 'userId']: userId,
      },
      // The counterpart and the tuition are what the UI actually labels a
      // session with, so hydrate them here instead of making the client
      // fan out one request per meeting.
      include: {
        Rating: true,
        User: { select: { id: true, name: true, email: true, profileImage: true } },
        Teacher: { select: { id: true, name: true, email: true, profileImage: true } },
        Post: {
          select: { id: true, subject: true, Class: true, medium: true, fees: true },
        },
      },
      orderBy: { start: 'asc' },
    });
  }

  async getMeetingsByPostId(postId: string) {
    if (!postId) {
      throw new BadRequestError('postId is required');
    }
    return this.prisma.meeting.findFirst({
      where: { postId },
      select: { id: true, userId: true, teacherId: true },
    });
  }

  async checkUpcomingMeetings(userId: string) {
    const now = new Date();
    const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);
    return this.prisma.meeting.findMany({
      where: {
        OR: [{ userId }, { teacherId: userId }],
        start: { gte: now, lte: thirtyMinutesFromNow },
      },
      include: {
        User: { select: { id: true, name: true, email: true } },
        Teacher: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async deleteMeeting(postId: string) {
    if (!postId) {
      throw new BadRequestError('postId is required');
    }

    const meeting = await this.prisma.meeting.findFirst({
      where: { postId },
      select: { id: true },
    });
    if (!meeting) {
      throw new NotFoundError('Meeting not found', ErrorCode.NOT_FOUND);
    }

    await this.prisma.post.update({
      where: { id: postId },
      data: { booked: false },
    });

    await this.prisma.meeting.delete({ where: { id: meeting.id } });

    const payment = await this.prisma.payment.findFirst({
      where: { postId },
      select: { id: true },
    });
    if (payment) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'CANCELLED' },
      });
    }

    return { message: 'Meeting deleted successfully' };
  }

  async updateMeeting(meetingId: string, dto: UpdateMeetingDto) {
    if (!meetingId) {
      throw new BadRequestError('meetingId is required');
    }
    const updatedMeeting = await this.prisma.meeting.update({
      where: { id: meetingId },
      data: {
        title: dto.title,
        start: new Date(dto.start),
        end: new Date(dto.end),
        link: dto.link,
        date: new Date(dto.date),
      },
    });
    return { message: 'Meeting updated successfully', meeting: updatedMeeting };
  }
}
