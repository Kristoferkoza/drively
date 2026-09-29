// Runs `run` now and answers the way an async call would: a throw arrives as a rejection.
export const asPromise = <T>(run: () => T): Promise<T> =>
    new Promise((resolve) => resolve(run()));
