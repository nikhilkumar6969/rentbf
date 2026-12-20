interface Env {
  API_ORIGIN?: string;
}

interface PagesFunctionContext {
  request: Request;
  env: Env;
}

function buildTargetUrl(requestUrl: string, apiOrigin: string): string {
  const incoming = new URL(requestUrl);
  const base = apiOrigin.trim().replace(/\/+$/, '');
  return `${base}${incoming.pathname}${incoming.search}`;
}

function copyRequestHeaders(source: Headers, incomingUrl: URL): Headers {
  const headers = new Headers();
  source.forEach((value, key) => {
    const lower = key.toLowerCase();
    // Skip hop-by-hop and host headers so fetch computes them for the upstream origin
    if (lower === 'host' || lower === 'connection' || lower === 'content-length') {
      return;
    }
    headers.set(key, value);
  });
  headers.set('X-Forwarded-Host', incomingUrl.host);
  headers.set('X-Forwarded-Proto', incomingUrl.protocol.replace(':', ''));
  return headers;
}

function copyResponseHeaders(source: Headers): Headers {
  const headers = new Headers();
  source.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === 'set-cookie' || lower === 'content-encoding' || lower === 'transfer-encoding') {
      return;
    }
    headers.set(key, value);
  });

  // Preserve multiple Set-Cookie headers cleanly (e.g. session + challenge cookies)
  const getSetCookie = (source as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === 'function') {
    for (const cookie of getSetCookie.call(source)) {
      headers.append('Set-Cookie', cookie);
    }
  } else {
    const singleCookie = source.get('set-cookie');
    if (singleCookie) headers.append('Set-Cookie', singleCookie);
  }

  return headers;
}

/**
 * Same-origin reverse proxy for all /api/* HTTP methods (GET, HEAD, POST, PUT,
 * PATCH, DELETE, OPTIONS) on Cloudflare Pages. Keeps HttpOnly SameSite=Lax
 * cookies working without exposing backend secrets or widening CORS.
 */
export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const { request, env } = context;
  const apiOrigin = env.API_ORIGIN?.trim();

  if (!apiOrigin) {
    return new Response(
      JSON.stringify({
        error:
          'API proxy is not configured. Set the API_ORIGIN environment variable in Cloudflare Pages to your Express backend URL.',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const incomingUrl = new URL(request.url);
  let targetUrl: string;
  try {
    targetUrl = buildTargetUrl(request.url, apiOrigin);
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid API_ORIGIN configuration.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';

  try {
    let body: ArrayBuffer | undefined;
    if (hasBody) {
      const buf = await request.arrayBuffer();
      if (buf.byteLength > 0) {
        body = buf;
      }
    }

    const upstream = await fetch(targetUrl, {
      method,
      headers: copyRequestHeaders(request.headers, incomingUrl),
      body,
      redirect: 'manual',
    });

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: copyResponseHeaders(upstream.headers),
    });
  } catch (err) {
    console.error('[DUOZA Pages Proxy Error]', method, targetUrl, err);
    return new Response(
      JSON.stringify({ error: 'Upstream API server is temporarily unreachable.' }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
