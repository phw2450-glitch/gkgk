export class HttpError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch (error) {
    throw new HttpError(400, "요청 JSON을 읽지 못했습니다.", error);
  }
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }
  headers.set("cache-control", "no-store");
  return new Response(JSON.stringify(data, null, 2), {
    ...init,
    headers,
  });
}

export function ensure(condition: unknown, status: number, message: string): asserts condition {
  if (!condition) {
    throw new HttpError(status, message);
  }
}

export function parseIdFromPath(pathname: string, pattern: RegExp): string | null {
  const match = pathname.match(pattern);
  return match?.[1] ?? null;
}

export function handleError(error: unknown): Response {
  if (error instanceof HttpError) {
    return json(
      {
        error: {
          message: error.message,
          details: error.details ?? null,
        },
      },
      { status: error.status },
    );
  }

  const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
  return json(
    {
      error: {
        message,
      },
    },
    { status: 500 },
  );
}
