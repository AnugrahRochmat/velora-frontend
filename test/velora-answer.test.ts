import { describe, expect, it } from 'vitest';
import { isVeloraAnswer } from '../src/logic/velora-answer';

const isVelora = (status: number, body: unknown) => isVeloraAnswer({ status, body }, 'velora');

describe('which answer means Velora is running (AC-12)', () => {
  it('accepts 200 that names Velora', () => {
    expect(isVelora(200, { app: 'velora' })).toBe(true);
  });

  it.each([
    ['another status', 500, { app: 'velora' }],
    ['another success status', 201, { app: 'velora' }],
    ['another program', 200, { app: 'other' }],
    ['no name', 200, {}],
    ['no object', 200, 'velora'],
    ['nothing', 200, null],
  ])('rejects %s', (_situation, status, body) => {
    expect(isVelora(status, body)).toBe(false);
  });
});
