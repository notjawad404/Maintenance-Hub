import { Body, Controller, Get, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { RedisService } from '../src/redis/redis.service.js';

const UUID = /^[0-9a-f-]{36}$/;

@Controller('test')
class TestController {
  @Get('crash')
  crash() {
    throw new Error('secret internal detail');
  }

  @Post('echo')
  echo(@Body() body: unknown) {
    return body;
  }
}

describe('App (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestController],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('reports a failing dependency as 503 without details', async () => {
    vi.spyOn(app.get(RedisService), 'ping').mockRejectedValue(
      new Error('secret internal detail'),
    );
    const res = await http().get('/health').expect(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(res.text).not.toContain('secret');
  });

  it('reports healthy once the dependency recovers', async () => {
    await vi.waitFor(
      async () => {
        const res = await http().get('/health').expect(200);
        expect(res.body.info).toMatchObject({
          database: { status: 'up' },
          redis: { status: 'up' },
        });
      },
      { timeout: 4000, interval: 250 },
    );
  });

  it('returns unknown routes in the standard error shape', async () => {
    const res = await http().get('/api/nope').expect(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Cannot GET /api/nope',
        requestId: expect.stringMatching(UUID),
      },
    });
    expect(res.headers['x-request-id']).toBe(res.body.error.requestId);
  });

  it('hides the details of unexpected errors', async () => {
    const res = await http().get('/api/test/crash').expect(500);
    expect(res.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(res.text).not.toContain('secret');
  });

  it('returns malformed JSON as a 400 with a request ID', async () => {
    const res = await http()
      .post('/api/test/echo')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(res.body.error.requestId).toMatch(UUID);
  });

  it('rejects request bodies over 100 KB', async () => {
    const res = await http()
      .post('/api/test/echo')
      .send({ text: 'a'.repeat(101 * 1024) })
      .expect(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(res.body.error.requestId).toMatch(UUID);
  });

  it('allows only the configured CORS origins', async () => {
    const allowed = await http()
      .get('/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const blocked = await http()
      .get('/health')
      .set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sets security headers', async () => {
    const res = await http().get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
