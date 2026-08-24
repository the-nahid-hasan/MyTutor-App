import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import type { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { Public, Roles } from '../common/decorators/decorators';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { UpdateStatusDto } from '../posts/dto/post.dto';

class AdminLoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

class CreateAdminDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: AdminLoginDto, @Res({ passthrough: true }) res: Response) {
    const admin = await this.adminService.adminLogin(dto.email, dto.password);
    // Shorter expiry for admin sessions (8 hours)
    const token = this.jwtService.sign(
      { userId: admin.id, role: admin.role },
      { expiresIn: '8h' },
    );
    const cookieOptions = {
      httpOnly: false,
      maxAge: 8 * 3600 * 1000,
      secure: false,
      sameSite: 'lax' as const,
      path: '/',
    };
    res.cookie('token', token, cookieOptions);
    res.cookie('user', JSON.stringify(admin), cookieOptions);
    return { message: 'Admin login successful!' };
  }

  @Public()
  @Post('create-admin')
  @HttpCode(201)
  createAdmin(@Body() dto: CreateAdminDto) {
    return this.adminService.createAdminUser(dto.name, dto.email, dto.password);
  }

  @Roles(Role.ADMIN)
  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboardData();
  }

  @Roles(Role.ADMIN)
  @Get('analytics')
  getAnalytics() {
    return this.adminService.getDashboardAnalytics();
  }

  @Roles(Role.ADMIN)
  @Get('reports')
  getReports() {
    return this.adminService.getReports();
  }

  @Roles(Role.ADMIN)
  @Get('users')
  getUsers() {
    return this.adminService.getUsers();
  }

  @Roles(Role.ADMIN)
  @Get('users/:id')
  getUserById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserById(id);
  }

  @Roles(Role.ADMIN)
  @Put('users/:id/status')
  updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.adminService.updateUserStatus(id, dto.status);
  }

  @Roles(Role.ADMIN)
  @Delete('users/:id')
  deleteUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteUser(id);
  }

  @Roles(Role.ADMIN)
  @Get('posts')
  getPosts() {
    return this.adminService.getPosts();
  }

  @Roles(Role.ADMIN)
  @Delete('posts/:id')
  deletePost(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deletePost(id);
  }

  @Roles(Role.ADMIN)
  @Get('payments')
  getPayments() {
    return this.adminService.getPayments();
  }
}
