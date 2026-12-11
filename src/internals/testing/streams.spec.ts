/** A stream that the spec feeds, and that records a cancel. */
export function createFeed<T>() {
  let controller!: ReadableStreamDefaultController<T>;
  let canceled = false;
  const stream = new ReadableStream<T>({
    start(value) {
      controller = value;
    },
    cancel() {
      canceled = true;
    },
  });

  return {
    stream,
    push: (chunk: T) => controller.enqueue(chunk),
    close: () => controller.close(),
    fail: (error: unknown) => controller.error(error),
    get canceled() {
      return canceled;
    },
  };
}
