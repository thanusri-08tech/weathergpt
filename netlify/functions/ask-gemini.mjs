// ============================================================
// WeatherGPT - netlify/functions/ask-gemini.mjs
// Secure backend proxy to Google Gemini API
// The API key NEVER touches the frontend.
// ============================================================

export default async (request) => {
  // Only allow POST
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Check if the API key is configured
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          'The AI assistant is not yet configured. ' +
          'Please add your GEMINI_API_KEY in Netlify Environment Variables ' +
          'under Site Settings → Environment Variables, then redeploy. ' +
          'The weather dashboard works fully without this key!'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const { question, weatherContext } = body;

  if (!question || typeof question !== 'string') {
    return new Response(JSON.stringify({ error: 'No question provided.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Build the prompt for Gemini
  const systemPrompt = `You are WeatherGPT, a helpful and friendly AI weather assistant.
Your job is to answer weather-related questions using the real-time weather data provided.
Always be concise, helpful, and clear. Use emojis to make responses friendly.
If the question is not weather-related, politely redirect the user to ask about weather.
Give practical advice based on the weather conditions (what to wear, whether to carry an umbrella, safety tips, etc.).
Important: These are informational estimates, not official government warnings.`;

  const userPrompt = `Current Weather Data:
${weatherContext}

User Question: ${question}

Please provide a helpful, concise answer based on the weather data above.`;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  try {
    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
          topK: 40,
          topP: 0.95
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT',       threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH',      threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT',threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
        ]
      })
    });

    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      const errMsg = geminiData?.error?.message || 'Gemini API error.';
      return new Response(JSON.stringify({ error: `AI Error: ${errMsg}` }), {
        status: geminiRes.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const answer =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';

    return new Response(JSON.stringify({ answer }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to reach the AI service. Please try again later.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

// Netlify Functions v2 config
export const config = {
  path: '/api/ask-gemini'
};
