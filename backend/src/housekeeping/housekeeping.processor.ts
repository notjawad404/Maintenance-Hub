import { InjectQueue, Processor } from '@nestjs/bullmq';
import type { OnApplicationBootstrap } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import { JobProcessor } from '../queue/job-processor.js';

export const HOUSEKEEPING_QUEUE = 'housekeeping';

const HEARTBEAT = 'heartbeat';
const HEARTBEAT_INTERVAL_MS = 60_000;

@Processor(HOUSEKEEPING_QUEUE)
export class HousekeepingProcessor
  extends JobProcessor
  implements OnApplicationBootstrap
{
  constructor(@InjectQueue(HOUSEKEEPING_QUEUE) private readonly queue: Queue) {
    super();
    queue.on('error', (error) => this.onError(error));
  }

  async onApplicationBootstrap() {
    await this.queue.upsertJobScheduler(HEARTBEAT, {
      every: HEARTBEAT_INTERVAL_MS,
    });
  }

  async process(job: Job) {
    switch (job.name) {
      case HEARTBEAT:
        this.logger.log('Heartbeat');
        return;
      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  }
}
