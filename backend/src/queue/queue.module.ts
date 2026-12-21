import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

const DAY_IN_SECONDS = 24 * 60 * 60;

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        connection: { url: config.get('REDIS_URL', { infer: true }) },
        defaultJobOptions: {
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: { age: DAY_IN_SECONDS, count: 1000 },
          removeOnFail: { age: 7 * DAY_IN_SECONDS, count: 5000 },
        },
      }),
    }),
  ],
})
export class QueueModule {}
