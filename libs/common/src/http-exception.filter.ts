import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';

/** Format error JSON yang konsisten untuk REST. Error tak terduga tidak membocorkan stack ke client. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') throw exception; // GraphQL ditangani Apollo
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const payload = typeof body === 'string' ? { statusCode: status, message: body } : body;
      return res.status(status).json({ ...(payload as object), path: req.url });
    }
    // Error Prisma P2002 = unique constraint
    const code = (exception as { code?: string })?.code;
    if (code === 'P2002') {
      return res.status(409).json({ statusCode: 409, message: 'Data sudah ada (duplikat)', path: req.url });
    }
    this.logger.error((exception as Error)?.stack ?? String(exception));
    return res.status(500).json({ statusCode: 500, message: 'Internal server error', path: req.url });
  }
}
