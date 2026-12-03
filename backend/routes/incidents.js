import express from 'express';
import { Incident } from '../models/Incident.js';
import { analyzeIncidentWithAI } from '../services/aiAnalyzer.js';

const router = express.Router();

// GET /api/v1/incidents — list incidents (optionally filter by projectId)
router.get('/', async (req, res) => {
  try {
    const filter = req.query.projectId ? { projectId: req.query.projectId } : {};
    const incidents = await Incident.find(filter).sort({ lastSeenAt: -1 }).limit(50).lean();
    res.json({ incidents });
  } catch (error) {
    console.error('Fetch incidents error:', error.message);
    res.status(500).json({ error: 'Failed to fetch incidents' });
  }
});

// POST /api/v1/incidents/:id/analyze — on-demand AI analysis with DB caching
router.post('/:id/analyze', async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ error: 'Incident not found' });
    }

    // Return cached AI analysis if already generated (saves Gemini quota)
    if (incident.aiAnalysis?.explanation && incident.aiAnalysis?.suggestedFix) {
      return res.json({
        cached: true,
        analysis: incident.aiAnalysis,
      });
    }

    const aiResult = await analyzeIncidentWithAI({
      endpoint: incident.endpoint,
      errorMessage: incident.errorMessage,
      stackTrace: incident.stackTrace,
    });

    incident.aiAnalysis = {
      explanation: aiResult.rootCause,
      suggestedFix: aiResult.suggestedFix,
      analyzedAt: new Date(),
    };

    await incident.save();

    res.json({
      cached: false,
      analysis: incident.aiAnalysis,
    });
  } catch (error) {
    console.error('AI analysis error:', error.message);
    res.status(500).json({ error: error.message || 'AI analysis failed' });
  }
});

export default router;

