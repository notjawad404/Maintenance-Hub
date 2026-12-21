import { validateEnv } from './env.js';

const valid = { DATABASE_URL: 'postgresql://user:pass@localhost:5432/db' };

describe('validateEnv', () => {
  it('converts PORT to a number and defaults it to 3000', () => {
    expect(validateEnv({ ...valid, PORT: '4000' }).PORT).toBe(4000);
    expect(validateEnv(valid).PORT).toBe(3000);
  });

  it('names the variable that is missing or invalid', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ ...valid, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('keeps values out of the error message', () => {
    const env = { DATABASE_URL: 'mysql://user:secret@host/db' };
    expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
    expect(() => validateEnv(env)).not.toThrow(/secret/);
  });
});
