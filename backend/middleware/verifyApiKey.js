import { Project } from '../models/Project.js';

export const verifyApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey) {
      return res.status(401).json({ error: 'Missing x-api-key header' });
    }

    const project = await Project.findOne({ apiKey }).lean();
    if (!project) {
      return res.status(403).json({ error: 'Invalid API key' });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error('API key verification error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
};

