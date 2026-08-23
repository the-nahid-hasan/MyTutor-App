import { Module } from '@nestjs/common';
import { MeetingController } from './meeting.controller';
import { MeetingService } from './meeting.service';
import { MeetingNotificationService } from './meeting-notification.service';

@Module({
  controllers: [MeetingController],
  providers: [MeetingService, MeetingNotificationService],
})
export class MeetingModule {}
