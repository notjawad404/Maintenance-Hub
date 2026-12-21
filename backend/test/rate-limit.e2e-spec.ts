import { Controller, Get } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { RedisService } from '../src/redis/redis.service.js';

@Controller('test')
class TestController {
  @Get('one')
  one() {
    return 'one';
  }

  @Get('two')
  two() {
    return 'two';
  }
}

describe('Rate limiting (e2e)', () => {
  let app: NestExpressApplication;
  let redis: RedisService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestController],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.listen(0);
    redis = app.get(RedisService);
  });

  beforeEach(async () => {
    await redis.flushdb();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);
  const countStatus = (responses: request.Response[], status: number) =>
    responses.filter((res) => res.status === status).length;

  it('allows 20 requests per second across all routes', async () => {
    const responses = await Promise.all(
      Array.from({ length: 26 }, (_, i) =>
        get(i % 2 ? '/api/test/one' : '/api/test/two'),
      ),
    );
    expect(countStatus(responses, 200)).toBe(20);
    expect(countStatus(responses, 429)).toBe(6);

    const limited = responses.find((res) => res.status === 429)!;
    expect(limited.headers['retry-after']).toBe('1');
    expect(limited.body.error).toMatchObject({
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests. Try again in 1 second.',
    });
  });

  it('allows 300 requests per minute', async () => {
    await get('/api/test/one').expect(200);
    const [key] = await redis.keys('rate-limit:sustained:*');
    await redis.set(key, 299, 'PX', 30_000);

    await get('/api/test/one').expect(200);
    const limited = await get('/api/test/one').expect(429);
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(25);
  });

  it('ignores a client IP sent in a header', async () => {
    await get('/api/test/one').set('X-Forwarded-For', '203.0.113.1');
    await get('/api/test/one').set('X-Forwarded-For', '203.0.113.2');
    expect(await redis.keys('rate-limit:sustained:*')).toHaveLength(1);
  });

  it('never limits the health check', async () => {
    const responses = await Promise.all(
      Array.from({ length: 30 }, () => get('/health')),
    );
    expect(countStatus(responses, 200)).toBe(30);
  });

  it('keeps serving requests when Redis fails', async () => {
    vi.spyOn(redis, 'eval').mockRejectedValue(new Error('Redis is down'));
    await get('/api/test/one').expect(200);
  });

  it('keeps serving requests when Redis stops responding', async () => {
    await redis.client('PAUSE', 3000);
    const start = Date.now();
    await get('/api/test/one').expect(200);
    expect(Date.now() - start).toBeLessThan(2000);
    await vi.waitFor(() => redis.ping(), { timeout: 4000 });
  });
});
