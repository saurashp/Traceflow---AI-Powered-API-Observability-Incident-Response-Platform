import express from 'express';
import { verifyApiKey } from '../middleware/verifyApiKey.js';
import { logQueue } from '../queues/logQueue.js';

const router = express.Router();

router.post('/', verifyApiKey, async (req, res) => {
  try {
    const {
      method,
      endpoint,
      statusCode,
      responseTimeMs,
      latencyMs,
      errorMessage,
      errorStack,
      requestPayload,
      timestamp,
    } = req.body;

    const resolvedLatency = responseTimeMs ?? latencyMs;

    if (!method || !endpoint || statusCode === undefined || resolvedLatency === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: method, endpoint, statusCode, responseTimeMs/latencyMs',
      });
    }

    await logQueue.add('ingest-log', {
      projectId: req.project._id,
      method,
      endpoint,
      statusCode,
      responseTimeMs: resolvedLatency,
      errorMessage: errorMessage || null,
      errorStack: errorStack || null,
      requestPayload: requestPayload || null,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });

    res.status(202).json({ status: 'queued' });
  } catch (error) {
    console.error('Ingest error:', error.message);
    res.status(500).json({ error: 'Failed to queue log' });
  }
});

export default router;

