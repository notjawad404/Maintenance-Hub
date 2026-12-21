import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';
import type { Env } from '../config/env.js';

const withoutQuery = (url = '') => url.split('?')[0];

export function loggerOptions(config: ConfigService<Env, true>): Params {
  const isDevelopment =
    config.get('NODE_ENV', { infer: true }) === 'development';

  return {
    pinoHttp: {
      level: config.get('LOG_LEVEL', { infer: true }),
      genReqId: (req) => req.id,
      autoLogging: { ignore: (req) => withoutQuery(req.url) === '/health' },
      customLogLevel: (_req, res, error) => {
        if (error || res.statusCode >= 500) return 'error';
        return res.statusCode >= 400 ? 'warn' : 'info';
      },
      // Headers, bodies and query strings can hold tokens or personal data.
      serializers: {
        req: (req: IncomingMessage) => ({
          id: req.id,
          method: req.method,
          path: withoutQuery(req.url),
        }),
        res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
      },
      transport: isDevelopment
        ? {
            target: 'pino-pretty',
            options: { singleLine: true, ignore: 'pid,hostname' },
          }
        : undefined,
    },
  };
}
