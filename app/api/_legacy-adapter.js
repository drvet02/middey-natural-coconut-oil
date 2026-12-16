const MAX_BODY_BYTES = 1024 * 1024;

async function readBody(request) {
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('Request body too large.');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks);
}

export function adaptLegacyHandler(handler) {
  return async function nextRouteHandler(request) {
    let rawBody;
    try {
      rawBody = await readBody(request);
    } catch {
      return Response.json({ error: 'Request body too large.' }, { status: 413 });
    }

    const url = new URL(request.url);
    const req = {
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(request.headers.entries()),
      query: Object.fromEntries(url.searchParams.entries()),
      body: rawBody.length ? rawBody.toString('utf8') : undefined,
      async *[Symbol.asyncIterator]() {
        if (rawBody.length) yield rawBody;
      },
    };

    let statusCode = 200;
    let payload;
    let responded = false;
    const headers = new Headers();
    const res = {
      setHeader(name, value) {
        headers.set(name, String(value));
      },
      status(status) {
        statusCode = Number(status);
        return this;
      },
      json(value) {
        payload = value;
        responded = true;
        return this;
      },
      send(value) {
        payload = value;
        responded = true;
        return this;
      },
    };

    try {
      await handler(req, res);
    } catch (error) {
      console.error('API route failed', error);
      return Response.json({ error: 'The request could not be completed.' }, { status: 500 });
    }

    if (!responded) return new Response(null, { status: statusCode, headers });
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json; charset=utf-8');
    return new Response(typeof payload === 'string' ? payload : JSON.stringify(payload), {
      status: statusCode,
      headers,
    });
  };
}
