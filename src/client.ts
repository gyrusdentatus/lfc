import { getCurrentProject } from "./config.js";
import { error } from "./output.js";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  rawResponse?: boolean;
}

interface ApiResponse<T = unknown> {
  ok: boolean;
  status: number;
  data: T;
}

let verbose = false;

export function setVerbose(v: boolean): void {
  verbose = v;
}

function buildUrl(
  base: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  // Auto-prepend /api/public so commands just call get("/traces")
  const fullPath = path.startsWith("/api/") ? path : `/api/public${path}`;
  const url = new URL(fullPath, base);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function request<T = unknown>(
  method: HttpMethod,
  path: string,
  opts: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const project = getCurrentProject();
  const auth = btoa(`${project.publicKey}:${project.secretKey}`);
  const url = buildUrl(project.host, path, opts.params);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Basic ${auth}`,
    ...opts.headers,
  };

  if (verbose) {
    console.error(`→ ${method} ${url}`);
    if (opts.body) console.error(`  Body: ${JSON.stringify(opts.body)}`);
  }

  const fetchOpts: RequestInit = {
    method,
    headers,
  };
  if (opts.body && method !== "GET") {
    fetchOpts.body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(url, fetchOpts);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Network error: ${msg}\n  URL: ${url}`);
  }

  if (verbose) {
    console.error(`← ${res.status} ${res.statusText}`);
  }

  if (opts.rawResponse) {
    return { ok: res.ok, status: res.status, data: res as unknown as T };
  }

  let data: T;
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    data = (await res.json()) as T;
  } else {
    data = (await res.text()) as unknown as T;
  }

  if (!res.ok) {
    const errMsg =
      typeof data === "object" && data !== null
        ? (data as Record<string, unknown>).message ??
          (data as Record<string, unknown>).error ??
          res.statusText
        : res.statusText;
    throw new Error(`API ${res.status}: ${errMsg}`);
  }

  return { ok: true, status: res.status, data };
}

// Public API
export async function get<T = unknown>(
  path: string,
  opts?: RequestOptions
): Promise<T> {
  const res = await request<T>("GET", path, opts);
  return res.data;
}

export async function post<T = unknown>(
  path: string,
  body?: unknown,
  opts?: RequestOptions
): Promise<T> {
  const res = await request<T>("POST", path, { ...opts, body });
  return res.data;
}

export async function put<T = unknown>(
  path: string,
  body?: unknown,
  opts?: RequestOptions
): Promise<T> {
  const res = await request<T>("PUT", path, { ...opts, body });
  return res.data;
}

export async function patch<T = unknown>(
  path: string,
  body?: unknown,
  opts?: RequestOptions
): Promise<T> {
  const res = await request<T>("PATCH", path, { ...opts, body });
  return res.data;
}

export async function del<T = unknown>(
  path: string,
  opts?: RequestOptions
): Promise<T> {
  const res = await request<T>("DELETE", path, opts);
  return res.data;
}

export async function getRaw(
  path: string,
  opts?: RequestOptions
): Promise<Response> {
  const res = await request<Response>("GET", path, {
    ...opts,
    rawResponse: true,
  });
  return res.data;
}
