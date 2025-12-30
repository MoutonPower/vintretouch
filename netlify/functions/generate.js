const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const { prompt, imageBase64, mimeType, apiKey } = JSON.parse(event.body);

    if (!apiKey) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Clé API requise' }) };
    }

    if (!imageBase64 || !prompt) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Image et prompt requis' }) };
    }

    console.log('🍌 Appel Gemini API (Nano Banana)...');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } }
            ]
          }],
          generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({ error: errorData.error?.message || `Erreur API: ${response.status}` })
      };
    }

    const data = await response.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find(p => p.inlineData);
    
    if (imagePart?.inlineData) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          image: { data: imagePart.inlineData.data, mimeType: imagePart.inlineData.mimeType }
        })
      };
    } else {
      return { statusCode: 500, headers, body: JSON.stringify({ error: 'Aucune image générée' }) };
    }

  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
};
