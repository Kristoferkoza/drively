export type ApiRouteResult<TData> =
    { ok: true; data: TData } | { ok: false; message: string };

const readMessage = (data: unknown): string | undefined => {
    if (data && typeof data === 'object' && 'message' in data) {
        const { message } = data as { message?: unknown };
        if (typeof message === 'string' && message) return message;
    }
    return undefined;
};

// A client component posting to one of the app's own `/api` routes: the route
// answers JSON, and a refusal carries its Polish `message`.
export const postToApiRoute = async <TData = unknown>(
    url: string,
    body: unknown,
    fallbackMessage: string,
): Promise<ApiRouteResult<TData>> => {
    const response = await fetch(url, {
        method: 'POST',
        ...(body === undefined
            ? {}
            : {
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(body),
              }),
    });
    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
        return { ok: false, message: readMessage(data) ?? fallbackMessage };
    }
    return { ok: true, data: data as TData };
};
