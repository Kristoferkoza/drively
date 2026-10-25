// The API client calls the global `fetch`, so tests install a fake here and assert
// on the recorded calls. Deliberately small: a duck-typed Response, because the
// client only touches `ok`, `status`, `headers.get` and `json`.

type FetchHandler = (
    url: string,
    init?: RequestInit,
) => Response | Promise<Response>;

// Minimal Response the client understands. Not a real DOM Response (jest-expo
// runs without one); the four members below are all `apiFetch` reads.
export function fakeResponse(
    body: unknown,
    status = 200,
    headers: Record<string, string> = {},
): Response {
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: { get: (name: string) => headers[name] ?? null },
        json: async () => body,
    } as Response;
}

// Install a handler as global.fetch and return the jest mock for call assertions.
export function mockFetch(handler: FetchHandler) {
    const fn = jest.fn((input: unknown, init?: RequestInit) =>
        Promise.resolve(handler(String(input), init)),
    );
    global.fetch = fn;
    return fn;
}

// Shorthand: every request resolves to the same JSON body/status.
export function mockFetchJson(body: unknown, status = 200) {
    return mockFetch(() => fakeResponse(body, status));
}
