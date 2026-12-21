import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong. Please try again.';
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      if (status < 500) message = exception.message;
    }

    if (status >= 500) this.logger.error(exception);

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(status).json({
      error: {
        code: HttpStatus[status] ?? 'UNKNOWN_ERROR',
        message,
        requestId: request.id,
      },
    });
  }
}
