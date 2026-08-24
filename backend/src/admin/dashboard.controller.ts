import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';
import { Role } from '@prisma/client';
import {
  ActiveOnly,
  Public,
  Roles,
  VerifiedOnly,
} from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { UpdateStatusDto } from '../posts/dto/post.dto';

class UpdatePostBookedDto {
  @IsBoolean()
  booked: boolean;
}

class UpdateMeetingBodyDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  start?: string;

  @IsOptional()
  @IsString()
  end?: string;

  @IsOptional()
  @IsString()
  link?: string;

  @IsOptional()
  @IsString()
  date?: string;
}

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly adminService: AdminService) {}

  @Public()
  @Get('public-stats')
  getPublicStatistics() {
    return this.adminService.getPublicStatistics();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get()
  getDashboardData() {
    return this.adminService.getDashboardData();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('analytics')
  getAnalytics() {
    return this.adminService.getDashboardAnalytics();
  }

  // users
  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('users')
  getUsers() {
    return this.adminService.getUsers();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Put('users/:id')
  updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.adminService.updateUserStatus(id, dto.status);
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Delete('users/:id')
  deleteUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteUser(id);
  }

  // posts
  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('posts')
  getPosts() {
    return this.adminService.getPosts();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Put('posts/:id')
  updatePostStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostBookedDto,
  ) {
    return this.adminService.updatePostStatus(id, dto.booked);
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Delete('posts/:id')
  deletePost(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deletePost(id);
  }

  // payments
  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('payments')
  getPayments() {
    return this.adminService.getPayments();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Put('payments/:id')
  updatePaymentStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.adminService.updatePaymentStatus(id, dto.status);
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Delete('payments/:id')
  deletePayment(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deletePayment(id);
  }

  // meetings
  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('meetings')
  getMeetings() {
    return this.adminService.getMeetings();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Put('meetings/:id')
  updateMeeting(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMeetingBodyDto,
  ) {
    return this.adminService.updateMeeting(id, dto);
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Delete('meetings/:id')
  deleteMeeting(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteMeeting(id);
  }

  // email verifications
  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Get('email-verifications')
  getEmailVerifications() {
    return this.adminService.getEmailVerifications();
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Put('email-verifications/:id/resend')
  resendEmailVerification(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.resendEmailVerification(id);
  }

  @Roles(Role.ADMIN)
  @VerifiedOnly()
  @ActiveOnly()
  @Delete('email-verifications/:id')
  deleteEmailVerification(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteEmailVerification(id);
  }
}
