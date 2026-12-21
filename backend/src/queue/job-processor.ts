import { OnWorkerEvent, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

export abstract class JobProcessor extends WorkerHost {
  protected readonly logger = new Logger(this.constructor.name);

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error) {
    // Job data can hold personal data, so it isn't logged.
    const label = job
      ? `Job ${job.name} (${job.id}) failed, attempt ${job.attemptsMade} of ${job.opts.attempts}`
      : 'Job failed';
    this.logger.error({ err: error }, label);
  }

  @OnWorkerEvent('error')
  onError(error: Error) {
    this.logger.error(error);
  }
}
