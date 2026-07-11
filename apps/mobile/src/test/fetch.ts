// Fetch mocking for API/hook tests. The API client (`src/lib/api/client.ts`)
// calls the global `fetch`, so tests install a fake here and assert on the
// recorded calls. Kept deliberately small: a duck-typed Response (the client
// only touches `ok`/`status`/`statusText`/`json`) plus a handler installer.

type FetchHandler = (
    url: string,
    init?: RequestInit,
) => Response | Promise<Response>;

// Minimal Response the client understands. Not a real DOM Response (jest-expo
// runs without one); the four members below are all `apiFetch` reads.
export function fakeResponse(body: unknown, status = 200): Response {
    return {
        ok: status >= 200 && status < 300,
        status,
        statusText: '',
        json: async () => body,
    } as Response;
}

// Install a handler as global.fetch and return the jest mock for call assertions.
export function mockFetch(handler: FetchHandler): jest.Mock {
    const fn = jest.fn((input: unknown, init?: RequestInit) =>
        Promise.resolve(handler(String(input), init)),
    );
    global.fetch = fn as unknown as typeof fetch;
    return fn;
}

// Shorthand: every request resolves to the same JSON body/status.
export function mockFetchJson(body: unknown, status = 200): jest.Mock {
    return mockFetch(() => fakeResponse(body, status));
}
