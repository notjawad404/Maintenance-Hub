import { randomUUID } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { validateEnv } from '../src/config/env.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('PrismaService (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          validate: validateEnv,
        }),
        PrismaModule,
      ],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('runs against the test database', async () => {
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT current_database() AS name`;
    expect(rows[0].name).toBe('maintenance_hub_test');
  });

  it('treats emails as case-insensitive', async () => {
    const user = { id: randomUUID(), email: 'Sam@Example.com', name: 'Sam' };
    await prisma.user.create({ data: user });

    const found = await prisma.user.findUnique({
      where: { email: 'sam@example.com' },
    });
    expect(found?.id).toBe(user.id);

    await expect(
      prisma.user.create({
        data: { ...user, id: randomUUID(), email: 'SAM@example.com' },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
