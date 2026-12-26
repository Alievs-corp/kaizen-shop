const forwarded = ["accept-language", "user-agent", "x-forwarded-for"];

export function visitorHeaders(request: Request): Record<string, string> {
  return Object.fromEntries(
    forwarded.flatMap((name) => {
      const value = request.headers.get(name);
      return value ? [[name, value]] : [];
    }),
  );
}
