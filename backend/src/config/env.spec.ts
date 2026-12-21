import { validateEnv } from './env.js';

const valid = {
  CORS_ORIGINS: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
};

describe('validateEnv', () => {
  it('converts PORT to a number and defaults it to 3000', () => {
    expect(validateEnv({ ...valid, PORT: '4000' }).PORT).toBe(4000);
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it('defaults NODE_ENV to production', () => {
    expect(validateEnv(valid).NODE_ENV).toBe('production');
  });

  it('splits CORS_ORIGINS into a list', () => {
    const env = { ...valid, CORS_ORIGINS: 'https://a.com, https://b.com' };
    expect(validateEnv(env).CORS_ORIGINS).toEqual([
      'https://a.com',
      'https://b.com',
    ]);
  });

  it.each(['*', '', 'https://a.com/', 'a.com'])(
    'rejects %j as a CORS origin',
    (origin) => {
      expect(() => validateEnv({ ...valid, CORS_ORIGINS: origin })).toThrow(
        /CORS_ORIGINS/,
      );
    },
  );

  it('names the variable that is missing or invalid', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ ...valid, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('keeps values out of the error message', () => {
    const env = { ...valid, DATABASE_URL: 'mysql://user:secret@host/db' };
    expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
    expect(() => validateEnv(env)).not.toThrow(/secret/);
  });
});
