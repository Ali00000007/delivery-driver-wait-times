import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const { tryOverpassRequest } = require('../../server/server');

const respondWith = (status: number, contentType: string, body: string) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    status,
    headers: { get: () => contentType },
    text: async () => body,
    json: async () => JSON.parse(body),
  } as any);

describe('Overpass proxy failover', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([429, 502, 503, 504])('tries the next server on a %i error page', async (status) => {
    respondWith(status, 'text/html', '<html>Error</html>');
    await expect(tryOverpassRequest('query')).resolves.toMatchObject({ retry: true });
  });

  it('tries the next server when one is unreachable', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(tryOverpassRequest('query')).resolves.toMatchObject({ retry: true });
  });

  it('does not retry a bad query', async () => {
    respondWith(400, 'text/html', '<html>parse error</html>');
    const result = await tryOverpassRequest('query');
    expect(result.success).toBe(false);
    expect(result.retry).toBeUndefined();
  });

  it('returns data from a healthy server', async () => {
    respondWith(200, 'application/json', '{"elements":[]}');
    await expect(tryOverpassRequest('query')).resolves.toEqual({ success: true, data: { elements: [] } });
  });
});
