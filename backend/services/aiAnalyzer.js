import { GoogleGenAI } from '@google/genai';

export const analyzeIncidentWithAI = async ({ endpoint, errorMessage, stackTrace }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in backend/.env');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const prompt = `
You are a senior Node.js backend engineer. Analyze this production API crash and return ONLY valid JSON with two keys: "rootCause" (2-3 crisp sentences) and "suggestedFix" (concise code snippet + explanation).

Endpoint: ${endpoint}
Error Message: ${errorMessage}
Stack Trace:
${stackTrace || 'Not provided'}
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  return JSON.parse(response.text);
};

