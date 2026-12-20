interface Env {
  API_ORIGIN?: string;
}

interface PagesFunctionContext {
  request: Request;
  env: Env;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const { request, env } = context;
  const apiOrigin = env.API_ORIGIN?.trim();

  if (!apiOrigin) {
    return new Response(JSON.stringify({ error: 'API_ORIGIN is not configured.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const incoming = new URL(request.url);
  const targetUrl = `${apiOrigin.replace(/\/+$/, '')}${incoming.pathname}${incoming.search}`;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: {
        Accept: request.headers.get('Accept') ?? '*/*',
      },
      redirect: 'manual',
    });

    const headers = new Headers();
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower !== 'content-encoding' && lower !== 'transfer-encoding') {
        headers.set(key, value);
      }
    });

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Upstream uploads service unreachable.' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
