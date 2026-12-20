export interface Env {
  API_ORIGIN?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

function buildSafeTargetUrl(
  incomingUrl: URL,
  apiOrigin: string
): { targetUrl?: string; errorResponse?: Response } {
  let originUrl: URL;
  try {
    originUrl = new URL(apiOrigin.trim());
  } catch {
    return {
      errorResponse: new Response(JSON.stringify({ error: 'Invalid API_ORIGIN configuration.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }),
    };
  }

  if (originUrl.protocol !== 'https:' && originUrl.protocol !== 'http:') {
    return {
      errorResponse: new Response(
        JSON.stringify({ error: 'API_ORIGIN must use http:// or https://.' }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      ),
    };
  }

  if (originUrl.host.toLowerCase() === incomingUrl.host.toLowerCase()) {
    return {
      errorResponse: new Response(
        JSON.stringify({
          error:
            'API_ORIGIN points to the same Cloudflare host (proxy loop blocked). Point API_ORIGIN to your Express backend URL.',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      ),
    };
  }

  const base = apiOrigin.trim().replace(/\/+$/, '');
  return { targetUrl: `${base}${incomingUrl.pathname}${incomingUrl.search}` };
}

function copyRequestHeaders(source: Headers, incomingUrl: URL): Headers {
  const headers = new Headers();
  source.forEach((value, key) => {
    const lower = key.toLowerCase();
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

async function proxyToOrigin(request: Request, apiOriginRaw?: string): Promise<Response> {
  const apiOrigin = apiOriginRaw?.trim();
  if (!apiOrigin) {
    return new Response(
      JSON.stringify({
        error:
          'API proxy is not configured. Set the API_ORIGIN environment variable in Cloudflare to your Express backend URL.',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const incomingUrl = new URL(request.url);
  const { targetUrl, errorResponse } = buildSafeTargetUrl(incomingUrl, apiOrigin);
  if (errorResponse || !targetUrl) {
    return errorResponse!;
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
    console.error('[DUOZA Worker Proxy Error]', method, targetUrl, err);
    return new Response(
      JSON.stringify({ error: 'Upstream API server is temporarily unreachable.' }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * Cloudflare Workers Static Assets entrypoint.
 * Intercepts /api/* and /uploads/* (via wrangler.jsonc run_worker_first) so
 * POST/PATCH/DELETE/OPTIONS requests never hit static assets and return 405.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (
      url.pathname === '/api' ||
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/uploads/')
    ) {
      return proxyToOrigin(request, env.API_ORIGIN);
    }
    return env.ASSETS.fetch(request);
  },
};
