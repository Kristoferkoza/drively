// The first call a mock received; a mock that was never called fails the test here.
export const firstCall = <T extends unknown[]>(fn: {
    mock: { calls: T[] };
}): T => {
    const [call] = fn.mock.calls;
    if (!call) throw new Error('Expected the mock to have been called.');
    return call;
};
