import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-codes.enum';

export class AppException extends HttpException {
  readonly errorCode: ErrorCode;
  readonly details?: unknown;

  constructor(
    message: string,
    status: HttpStatus,
    errorCode: ErrorCode,
    details?: unknown,
  ) {
    super({ message, errorCode, details: details ?? null }, status);
    this.errorCode = errorCode;
    this.details = details;
  }
}

export class InternalError extends AppException {
  constructor(message: string, errorCode = ErrorCode.INTERNA_EXCEPTION) {
    super(message, HttpStatus.INTERNAL_SERVER_ERROR, errorCode);
  }
}

export class UnauthorizedError extends AppException {
  constructor(message: string, errorCode = ErrorCode.UNAUTHORIZED) {
    super(message, HttpStatus.UNAUTHORIZED, errorCode);
  }
}

export class ForbiddenError extends AppException {
  constructor(message: string, errorCode = ErrorCode.FORBIDDEN) {
    super(message, HttpStatus.FORBIDDEN, errorCode);
  }
}

export class NotFoundError extends AppException {
  constructor(message: string, errorCode = ErrorCode.NOT_FOUND) {
    super(message, HttpStatus.NOT_FOUND, errorCode);
  }
}

export class BadRequestError extends AppException {
  constructor(message: string, errorCode = ErrorCode.BAD_REQUEST) {
    super(message, HttpStatus.BAD_REQUEST, errorCode);
  }
}

export class ValidationError extends AppException {
  constructor(
    message: string,
    errorCode = ErrorCode.UNPROCESSABLE_ENTITY,
    details?: unknown,
  ) {
    super(message, HttpStatus.UNPROCESSABLE_ENTITY, errorCode, details);
  }
}
