import express from 'express';
import { ApiLog } from '../models/ApiLog.js';
import { Incident } from '../models/Incident.js';

const router = express.Router();

// 1. GET /api/v1/analytics/overview — summary KPIs
router.get('/overview', async (req, res) => {
  try {
    const [stats] = await ApiLog.aggregate([
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          avgLatencyMs: { $avg: '$responseTimeMs' },
          errorCount: {
            $sum: { $cond: [{ $gte: ['$statusCode', 500] }, 1, 0] },
          },
        },
      },
    ]);

    const openIncidents = await Incident.countDocuments({ status: 'open' });

    const totalRequests = stats?.totalRequests || 0;
    const avgLatencyMs = Math.round(stats?.avgLatencyMs || 0);
    const errorRate =
      totalRequests > 0 ? Number(((stats.errorCount / totalRequests) * 100).toFixed(1)) : 0;

    res.json({
      totalRequests,
      avgLatencyMs,
      errorRate,
      openIncidents,
    });
  } catch (error) {
    console.error('Overview analytics error:', error.message);
    res.status(500).json({ error: 'Failed to load overview analytics' });
  }
});

// 2. GET /api/v1/analytics/latency — recent latency series for chart
router.get('/latency', async (req, res) => {
  try {
    const logs = await ApiLog.find()
      .sort({ timestamp: -1 })
      .limit(30)
      .select('method endpoint statusCode responseTimeMs timestamp')
      .lean();

    const series = logs.reverse().map((log) => ({
      time: new Date(log.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      latencyMs: log.responseTimeMs,
      statusCode: log.statusCode,
      endpoint: log.endpoint,
    }));

    res.json({ series });
  } catch (error) {
    console.error('Latency analytics error:', error.message);
    res.status(500).json({ error: 'Failed to load latency series' });
  }
});

// 3. GET /api/v1/analytics/logs — latest API request logs
router.get('/logs', async (req, res) => {
  try {
    const logs = await ApiLog.find()
      .sort({ timestamp: -1 })
      .limit(25)
      .select('method endpoint statusCode responseTimeMs timestamp')
      .lean();

    res.json({ logs });
  } catch (error) {
    console.error('Recent logs error:', error.message);
    res.status(500).json({ error: 'Failed to load recent logs' });
  }
});

export default router;

