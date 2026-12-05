export interface HttpErrorOptions {
  details?: unknown;
  headers?: Record<string, string>;
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly headers?: Record<string, string>;

  constructor(status: number, code: string, message: string, options: HttpErrorOptions = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.details = options.details;
    this.headers = options.headers;
  }
}

export interface ErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function toErrorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    const body: ErrorPayload = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    };
    return Response.json(body, {
      status: error.status,
      headers: error.headers,
    });
  }

  // Never leak raw internal error messages or stack traces to clients.
  const fallbackBody: ErrorPayload = {
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
  };
  return Response.json(fallbackBody, { status: 500 });
}
