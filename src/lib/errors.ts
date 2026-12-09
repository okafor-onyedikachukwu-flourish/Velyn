/** Turns technical errors into a sentence a learner can act on. */
export function friendlyError(e: unknown): string {
  const err = (e ?? {}) as { message?: string };
  const msg = err.message ?? (typeof e === 'string' ? e : 'Something went wrong. Try again.');
  if (/network request failed|failed to fetch|fetch failed|network error/i.test(msg)) {
    return 'No internet connection. Check your data and try again.';
  }
  return msg.replace(/^Calling the '\w+' function has failed\s*→\s*Caused by:\s*/i, '');
}
