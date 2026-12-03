/**
 * TraceFlow Express Middleware SDK
 * Captures request latency, status codes, and error stack traces asynchronously.
 */

function sendTelemetry(ingestUrl, apiKey, payload) {
  // Fire-and-forget so client API latency is never impacted
  fetch(ingestUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify(payload),
  }).catch((err) => {
    if (process.env.TRACEFLOW_DEBUG === 'true') {
      console.error('[TraceFlow SDK] Failed to send telemetry:', err.message);
    }
  });
}

function traceflowMiddleware(options = {}) {
  const {
    apiKey,
    ingestUrl = 'http://localhost:5000/api/v1/ingest',
    captureBody = true,
  } = options;

  if (!apiKey) {
    console.warn('[TraceFlow SDK] Warning: apiKey is required. Telemetry disabled.');
    return (req, res, next) => next();
  }

  return (req, res, next) => {
    const startTime = process.hrtime.bigint();

    res.on('finish', () => {
      const durationNs = process.hrtime.bigint() - startTime;
      const latencyMs = Math.round(Number(durationNs) / 1e6);

      const capturedError = res.locals?.traceflowError;

      const payload = {
        method: req.method,
        endpoint: req.originalUrl || req.url,
        statusCode: res.statusCode,
        latencyMs,
        errorMessage: capturedError?.message || null,
        errorStack: capturedError?.stack || null,
        requestPayload: captureBody && req.body && Object.keys(req.body).length > 0 ? req.body : null,
        timestamp: new Date().toISOString(),
      };

      sendTelemetry(ingestUrl, apiKey, payload);
    });

    next();
  };
}

function traceflowErrorHandler(err, req, res, next) {
  res.locals = res.locals || {};
  res.locals.traceflowError = {
    message: err.message || 'Internal Server Error',
    stack: err.stack || null,
  };

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
}

module.exports = traceflowMiddleware;
module.exports.traceflowMiddleware = traceflowMiddleware;
module.exports.traceflowErrorHandler = traceflowErrorHandler;
