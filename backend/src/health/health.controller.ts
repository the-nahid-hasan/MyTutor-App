import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/decorators';
import { PrismaService } from '../prisma/prisma.service';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('health')
  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        database: 'connected',
      };
    } catch {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        database: 'disconnected',
        error: 'Database connection failed',
      };
    }
  }

  @Public()
  @Get()
  root() {
    return {
      message: 'MyTutor Backend API',
      status: 'running',
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      framework: 'NestJS',
    };
  }
}
