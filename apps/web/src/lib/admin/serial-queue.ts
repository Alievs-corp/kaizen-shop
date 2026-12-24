export function createSerialQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return function runInTurn<Result>(task: () => Result | PromiseLike<Result>): Promise<Result> {
    const result = tail.then(task);
    tail = result.catch(() => undefined);
    return result;
  };
}
