import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser, Roles, type SafeUser } from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { MeetingService } from './meeting.service';
import { MeetingNotificationService } from './meeting-notification.service';
import { CreateMeetingDto, UpdateMeetingDto } from '../posts/dto/post.dto';

@Controller('meeting')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MeetingController {
  constructor(
    private readonly meetingService: MeetingService,
    private readonly notificationService: MeetingNotificationService,
  ) {}

  @Roles(Role.STUDENT)
  @Get(':postId')
  getMeetingsByPostId(@Param('postId') postId: string) {
    return this.meetingService.getMeetingsByPostId(postId);
  }

  @Get('get/:userId/:role')
  getMeetingsByUserId(
    @Param('userId') userId: string,
    @Param('role') role: string,
  ) {
    return this.meetingService.getMeetingsByUserId(userId, role);
  }

  @Get('upcoming/:userId')
  checkUpcomingMeetings(@Param('userId') userId: string) {
    return this.meetingService.checkUpcomingMeetings(userId);
  }

  @Roles(Role.STUDENT)
  @Post('create')
  createMeeting(@Body() dto: CreateMeetingDto) {
    return this.meetingService.createMeeting(dto);
  }

  @Post('send-notifications')
  async sendNotifications() {
    const result = await this.notificationService.checkAndSendNotifications();
    return {
      message: 'Notifications sent successfully',
      meetingsNotified: result.meetingsNotified,
    };
  }

  @Roles(Role.STUDENT)
  @Put(':meetingId')
  updateMeeting(
    @Param('meetingId') meetingId: string,
    @Body() dto: UpdateMeetingDto,
  ) {
    return this.meetingService.updateMeeting(meetingId, dto);
  }

  @Roles(Role.STUDENT)
  @Delete(':postId')
  deleteMeeting(@Param('postId') postId: string) {
    return this.meetingService.deleteMeeting(postId);
  }
}
