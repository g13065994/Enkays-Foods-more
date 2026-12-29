/** Calls an admin API and turns every failure into a readable message. */
export async function adminFetch<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(url, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("No connection. Check your internet and try again.");
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(json?.error?.message ?? `Request failed (${response.status})`);
  return json.data as T;
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong");
