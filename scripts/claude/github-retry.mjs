const TRANSIENT_GITHUB_ERROR = /(?:error connecting to api\.github\.com|could not resolve host|connection (?:reset|refused)|network is unreachable|temporary failure|timed? out|timeout|tls handshake|econnreset|enotfound|socket hang up)/i;

function defaultWait(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

function detail(value) {
  if (value instanceof Error) return value.message;
  return `${value?.stderr || ""}\n${value?.stdout || ""}\n${value?.error?.message || ""}`.trim();
}

export function isTransientGithubFailure(value) {
  return TRANSIENT_GITHUB_ERROR.test(detail(value));
}

export function withGithubRetry(operation, options = {}) {
  const attempts = options.attempts ?? 4;
  const delays = options.delays ?? [1000, 3000, 8000];
  const wait = options.wait ?? defaultWait;
  const onRetry = options.onRetry ?? (() => {});
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const result = operation();
      if (result?.status === 0 || !isTransientGithubFailure(result) || attempt === attempts) return result;
      lastError = result;
    } catch (error) {
      if (!isTransientGithubFailure(error) || attempt === attempts) throw error;
      lastError = error;
    }
    const delay = delays[Math.min(attempt - 1, delays.length - 1)] ?? 0;
    onRetry({ attempt, attempts, delay, detail: detail(lastError) });
    if (delay > 0) wait(delay);
  }
  return lastError;
}
