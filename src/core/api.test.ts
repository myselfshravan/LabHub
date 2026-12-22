import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createApi } from './api';

const ORIGIN = 'https://gitlab.example.com';

function mockFetch(body: unknown, init: ResponseInit = {}) {
  const fetchMock = vi.fn(
    async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), init),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('createApi', () => {
  it('builds REST URLs, strips a leading slash and never accepts a cached answer', async () => {
    const fetchMock = mockFetch({ iid: 7 });
    const api = createApi(ORIGIN);
    await expect(api.get('/projects/1/merge_requests/7')).resolves.toEqual({ iid: 7 });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`${ORIGIN}/api/v4/projects/1/merge_requests/7`);
    expect(init?.cache).toBe('no-store');
    expect(init?.credentials).toBe('same-origin');
  });

  it('fetches GitLab page JSON outside /api/v4', async () => {
    const fetchMock = mockFetch({ status: 'success' });
    await createApi(ORIGIN).getPageJson('group/proj/-/jobs/1.json');
    expect(fetchMock.mock.calls[0]![0]).toBe(`${ORIGIN}/group/proj/-/jobs/1.json`);
  });

  it('throws ApiError with the status and the origin-relative path', async () => {
    mockFetch({ message: '404 Not Found' }, { status: 404 });
    const err = await createApi(ORIGIN)
      .get('projects/9')
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, path: '/api/v4/projects/9' });
  });

  it('reads list totals from X-Total and returns undefined when GitLab omits it', async () => {
    mockFetch([], { headers: { 'X-Total': '42' } });
    await expect(createApi(ORIGIN).total('projects/1/merge_requests')).resolves.toBe(42);
    mockFetch([]);
    await expect(createApi(ORIGIN).total('projects/1/merge_requests')).resolves.toBeUndefined();
  });

  it('URL-encodes project and group full paths', () => {
    const api = createApi(ORIGIN);
    expect(api.project('group/sub/proj')).toBe('projects/group%2Fsub%2Fproj');
    expect(api.group('group/sub')).toBe('groups/group%2Fsub');
  });
});
