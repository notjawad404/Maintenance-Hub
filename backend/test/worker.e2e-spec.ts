import { setTimeout as sleep } from 'node:timers/promises';
import { BullModule, getQueueToken, Processor } from '@nestjs/bullmq';
import { Test, TestingModule } from '@nestjs/testing';
import type { Job, Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { Logger } from 'nestjs-pino';
import { HOUSEKEEPING_QUEUE } from '../src/housekeeping/housekeeping.processor.js';
import { JobProcessor } from '../src/queue/job-processor.js';
import { WorkerModule } from '../src/worker.module.js';

const TEST_QUEUE = 'test';

@Processor(TEST_QUEUE)
class TestProcessor extends JobProcessor {
  async process(job: Job) {
    if (job.name === 'flaky' && job.attemptsMade === 0) {
      throw new Error('First attempt fails');
    }
    if (job.name === 'slow') await sleep(500);
    return 'done';
  }
}

describe('Worker (e2e)', () => {
  const redis = new Redis(process.env.REDIS_URL!);
  let worker: TestingModule;

  const startWorker = async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WorkerModule, BullModule.registerQueue({ name: TEST_QUEUE })],
      providers: [TestProcessor],
    }).compile();
    moduleRef.useLogger(moduleRef.get(Logger));
    return moduleRef.init();
  };
  const queue = (name: string) => worker.get<Queue>(getQueueToken(name));

  beforeEach(async () => {
    await redis.flushdb();
    worker = await startWorker();
  });

  afterEach(async () => {
    await worker.close();
  });

  afterAll(() => {
    redis.disconnect();
  });

  it('runs the heartbeat job', async () => {
    await vi.waitFor(async () => {
      const [job] = await queue(HOUSEKEEPING_QUEUE).getCompleted();
      expect(job?.name).toBe('heartbeat');
    });
  });

  it('keeps one heartbeat schedule when several workers start', async () => {
    const second = await startWorker();
    try {
      const schedulers = await queue(HOUSEKEEPING_QUEUE).getJobSchedulers();
      expect(schedulers).toHaveLength(1);
    } finally {
      await second.close();
    }
  });

  it('fails unknown jobs', async () => {
    await queue(HOUSEKEEPING_QUEUE).add('missing', {}, { attempts: 1 });
    await vi.waitFor(async () => {
      const [job] = await queue(HOUSEKEEPING_QUEUE).getFailed();
      expect(job?.failedReason).toBe('Unknown job: missing');
    });
  });

  it('retries a failed job', async () => {
    const job = await queue(TEST_QUEUE).add('flaky', {}, { backoff: 10 });
    expect(job.opts.attempts).toBe(5);
    await vi.waitFor(async () => {
      const [completed] = await queue(TEST_QUEUE).getCompleted();
      expect(completed?.attemptsMade).toBe(2);
    });
  });

  it('finishes the running job before shutting down', async () => {
    const { id } = await queue(TEST_QUEUE).add('slow', {});
    await vi.waitFor(async () => {
      expect(await queue(TEST_QUEUE).getActiveCount()).toBe(1);
    });

    await worker.close();
    expect(await redis.hget(`bull:${TEST_QUEUE}:${id}`, 'returnvalue')).toBe(
      '"done"',
    );
  });
});
