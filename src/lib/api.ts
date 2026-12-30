import { notify } from "./toast";
import { isQuiet, successMessage } from "./toastMessages";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const method = options.method ?? "GET";
  // Changes are announced in a popup, whether they work or not. Loading a page stays quiet.
  const changing = method !== "GET" && !isQuiet(path);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    if (changing) notify("Cannot reach the server. Nothing was changed. Please try again.", "error");
    throw new ApiError(0, "Cannot reach the server. Check that the API is running.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (changing) notify(data.message ?? "Something went wrong", "error");
    throw new ApiError(res.status, data.message ?? "Something went wrong");
  }
  const done = successMessage(method, path, options.body);
  if (done) notify(done);
  return data as T;
}
