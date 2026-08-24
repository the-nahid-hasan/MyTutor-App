import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Prisma } from '@prisma/client';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Record<string, unknown> = {
      message: 'Something went wrong!',
      errorCode: 1000,
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        body = { message: response };
      } else if (response && typeof response === 'object') {
        const res = response as Record<string, unknown>;
        // class-validator pipe responses carry an array of constraints
        if (Array.isArray(res['message'])) {
          body = {
            message: (res['message'] as string[]).join(', '),
            errorCode: 1007,
            details: res['message'],
          };
        } else {
          body = {
            message: res['message'] ?? 'Request failed',
            errorCode: res['errorCode'] ?? status,
            details: res['details'],
          };
        }
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      status = HttpStatus.BAD_REQUEST;
      const messages: Record<string, string> = {
        P2002: 'A record with this data already exists',
        P2021: 'The table does not exist in the current database',
        P2025: 'Record not found',
      };
      body = {
        message: messages[exception.code] ?? 'Database error occurred',
        errorCode: 1007,
      };
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error on ${request?.method} ${(request as any)?.url}: ${exception.message}`,
        exception.stack,
      );
    }

    httpAdapter.reply(ctx.getResponse(), body, status);
  }
}
