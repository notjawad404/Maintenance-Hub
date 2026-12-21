import { execSync } from 'node:child_process';

export const TEST_DATABASE_URL =
  'postgresql://test:test@127.0.0.1:5433/maintenance_hub_test';

export default function setup() {
  execSync('pnpm exec prisma migrate deploy', {
    env: { ...process.env, DIRECT_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}
