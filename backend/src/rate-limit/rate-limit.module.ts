import { ExecutionContext, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { seconds, ThrottlerModule } from '@nestjs/throttler';
import { RedisService } from '../redis/redis.service.js';
import { RateLimitGuard } from './rate-limit.guard.js';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

const sharedKey = (_context: ExecutionContext, tracker: string, name: string) =>
  `rate-limit:${name}:${tracker}`;

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [RedisService],
      useFactory: (redis: RedisService) => ({
        storage: new RedisThrottlerStorage(redis),
        setHeaders: false,
        generateKey: sharedKey,
        throttlers: [
          { name: 'burst', limit: 20, ttl: seconds(1) },
          { name: 'sustained', limit: 300, ttl: seconds(60) },
        ],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class RateLimitModule {}
