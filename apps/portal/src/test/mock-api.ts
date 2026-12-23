import { vi } from "vitest";

type Handler = (request: { url: URL; body: unknown }) => {
  status?: number;
  body?: unknown;
};

export interface MockCall {
  method: string;
  path: string;
  body: unknown;
}

/**
 * Reemplaza `fetch` por un servidor falso que responde por "MÉTODO /ruta".
 * Cualquier ruta sin manejador falla la prueba: así no se pasa por alto una llamada nueva.
 */
export function mockApi(handlers: Record<string, Handler | Handler[]>) {
  const calls: MockCall[] = [];
  const queues = new Map<string, Handler[]>();
  for (const [key, value] of Object.entries(handlers)) {
    queues.set(key, Array.isArray(value) ? [...value] : [value]);
  }

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(href, "http://localhost");
    const method = init?.method ?? "GET";
    const key = `${method} ${url.pathname}`;
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : undefined;
    calls.push({ method, path: url.pathname + url.search, body });

    const queue = queues.get(key);
    const handler = queue && (queue.length > 1 ? queue.shift() : queue[0]);
    if (!handler) throw new Error(`Llamada sin manejador en la prueba: ${key}`);
    const { status = 200, body: payload } = handler({ url, body });
    return Promise.resolve(
      status === 204 || payload === undefined
        ? new Response(null, { status })
        : new Response(JSON.stringify(payload), {
            status,
            headers: { "Content-Type": "application/json" },
          }),
    );
  });

  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}
