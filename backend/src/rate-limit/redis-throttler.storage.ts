import { Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { RedisService } from '../redis/redis.service.js';

const INCREMENT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return { hits, redis.call('PTTL', KEYS[1]) }
`;

export class RedisThrottlerStorage implements ThrottlerStorage {
  private readonly logger = new Logger(RedisThrottlerStorage.name);

  constructor(private readonly redis: RedisService) {}

  async increment(key: string, ttl: number, limit: number) {
    try {
      const [totalHits, remainingMs] = (await this.redis.eval(
        INCREMENT,
        1,
        key,
        ttl,
      )) as [number, number];
      const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
      return {
        totalHits,
        timeToExpire: seconds,
        isBlocked: totalHits > limit,
        timeToBlockExpire: seconds,
      };
    } catch (error) {
      // Allow the request: a Redis outage shouldn't take the API down.
      this.logger.warn(`Rate limit skipped: ${String(error)}`);
      return {
        totalHits: 0,
        timeToExpire: 0,
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }
  }
}
