const express = require('express');
const traceflowMiddleware = require('../sdk');
const { traceflowErrorHandler } = require('../sdk');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());

// Attach TraceFlow observability middleware
app.use(
  traceflowMiddleware({
    apiKey: process.env.TRACEFLOW_API_KEY || 'tf_test123',
    ingestUrl:
      process.env.TRACEFLOW_INGEST_URL ||
      'https://traceflow-ai-powered-api-observability.onrender.com/api/v1/ingest',
  })
);

app.get('/api/products', (req, res) => {
  res.json({
    products: [
      { id: 1, name: 'Mechanical Keyboard', price: 120 },
      { id: 2, name: 'USB-C Hub', price: 45 },
    ],
  });
});

app.post('/api/orders', (req, res) => {
  res.status(201).json({
    orderId: `ord_${Date.now()}`,
    items: req.body?.items || [],
    status: 'confirmed',
  });
});

app.get('/api/slow', async (req, res) => {
  const delayMs = 900;
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  res.json({ message: 'Slow query completed', delayMs });
});

app.get('/api/crash', (req, res, next) => {
  try {
    // Simulate a realistic null-pointer bug
    const user = null;
    res.json({ email: user.email });
  } catch (err) {
    next(err);
  }
});

// Capture error stack traces for TraceFlow before sending 500 response
app.use(traceflowErrorHandler);

app.listen(PORT, () => {
  console.log(`Demo Client App running on http://localhost:${PORT}`);
});

