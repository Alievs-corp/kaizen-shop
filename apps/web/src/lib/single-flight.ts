export function createSingleFlight<T>(holdMs: number) {
  const flights = new Map<string, Promise<T>>();

  return function run(key: string, start: () => Promise<T>): Promise<T> {
    const current = flights.get(key);
    if (current) return current;
    const flight = start();
    flights.set(key, flight);
    flight.then(
      () => setTimeout(() => flights.delete(key), holdMs),
      () => flights.delete(key),
    );
    return flight;
  };
}
