// A lease never owns the finished picture. Only pending work is cancellable.
export function shared<T>(
  paint: (key: string, signal: AbortSignal) => Promise<T | undefined>,
  limit = 2,
) {
  const pictures = new Map<string, T>();
  type Job = { controller: AbortController; users: number; ready: Promise<T | undefined> };
  const jobs = new Map<string, Job>();
  return (key: string, signal: AbortSignal) => {
    const cached = pictures.get(key);
    if (cached) return Promise.resolve(cached);
    let job = jobs.get(key);
    if (!job) {
      const controller = new AbortController();
      const ready = paint(key, controller.signal)
        .then((value) => {
          if (controller.signal.aborted) return;
          if (!value) throw Error('Missing artwork: ' + key);
          if (pictures.size >= limit) pictures.delete(pictures.keys().next().value!);
          pictures.set(key, value);
          return value;
        })
        .finally(() => {
          if (jobs.get(key)?.controller === controller) jobs.delete(key);
        });
      job = { controller, ready, users: 0 };
      jobs.set(key, job);
    }
    const lease = job;
    lease.users++;
    signal.addEventListener(
      'abort',
      () => {
        if (--lease.users === 0 && jobs.get(key) === lease) {
          jobs.delete(key);
          lease.controller.abort();
        }
      },
      { once: true },
    );
    return lease.ready;
  };
}
