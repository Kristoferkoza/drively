// The backend takes one date exception per request, so a range goes out one by
// one and stops at the first refusal, whose response the action reports.
export const sendUntilFailure = async <T>(
    items: readonly T[],
    send: (item: T) => Promise<Response>,
): Promise<Response> => {
    let lastResponse = new Response(null, { status: 204 });

    for (const item of items) {
        lastResponse = await send(item);
        if (!lastResponse.ok) return lastResponse;
    }

    return lastResponse;
};
