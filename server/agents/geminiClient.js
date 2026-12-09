import { GoogleGenAI } from '@google/genai';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Checks whether a Gemini API key is configured in server/.env.
 * Never expose this key to the frontend.
 */
export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim() !== '' && key !== 'your_gemini_api_key_here');
}

function parseDataUrl(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.startsWith('data:image/')) {
    return null;
  }
  const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function cleanJsonResponse(text = '') {
  return text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

/**
 * AI Analysis Function:
 * Accepts an item report (with optional uploaded image Data URL and description)
 * and uses Google Gemini API on the backend to extract structured attributes.
 */
export async function analyzeItemAttributesWithGemini(item) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const imagePart = parseDataUrl(item.imageUrl);

  const prompt = `
You are FindIt AI, a campus lost-and-found vision and text analysis agent.
Analyze the provided item report${imagePart ? ' and uploaded image' : ''} and extract structured object attributes.

REPORT INPUT:
- Title: ${item.title || 'Unspecified'}
- Reported Category: ${item.category || 'Unspecified'}
- Reported Colour: ${item.color || 'Unspecified'}
- Reported Brand: ${item.brand || 'Unspecified'}
- Description: ${item.description || 'None provided'}
- Campus Location: ${item.location || 'Unspecified'}

Respond ONLY with valid JSON using this exact schema:
{
  "objectCategory": "Concise object category",
  "mainColour": "Primary colour observed or reported",
  "brand": "Brand if visible in image or mentioned, otherwise 'Not visible'",
  "distinctiveCharacteristics": ["Characteristic 1", "Characteristic 2"],
  "objectDescription": "One clear sentence summarizing the physical object and identifying marks."
}
`.trim();

  const contents = imagePart
    ? [{ inlineData: imagePart }, { text: prompt }]
    : prompt;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const parsed = JSON.parse(cleanJsonResponse(response.text));

  return {
    objectCategory: parsed.objectCategory || item.category || 'Other',
    mainColour: parsed.mainColour || item.color || 'Unknown',
    brand: parsed.brand || item.brand || 'Not visible',
    distinctiveCharacteristics: Array.isArray(parsed.distinctiveCharacteristics)
      ? parsed.distinctiveCharacteristics.slice(0, 5)
      : [],
    objectDescription:
      parsed.objectDescription || item.description || item.title || '',
    source: 'gemini-ai',
    analyzedImage: Boolean(imagePart),
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Transparent text-only fallback attribute extraction when Gemini is unavailable.
 */
export function analyzeItemAttributesFallback(item) {
  const characteristics = [];
  if (item.color) characteristics.push(`Reported colour: ${item.color}`);
  if (item.brand) characteristics.push(`Reported brand: ${item.brand}`);
  if (item.location) characteristics.push(`Campus area: ${item.location}`);

  return {
    objectCategory: item.category || 'Other',
    mainColour: item.color || 'Unknown',
    brand: item.brand || 'Not specified',
    distinctiveCharacteristics: characteristics,
    objectDescription: `${item.description || item.title || 'Item report'} (Extracted via text fallback — no AI image analysis performed.)`,
    source: 'heuristic-fallback',
    analyzedImage: false,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Compares a lost item and a found item using Google Gemini API across:
 * 1. Visual similarity (40%)
 * 2. Description similarity (30%)
 * 3. Location proximity (20%)
 * 4. Time proximity (10%)
 */
export async function compareItemsWithGemini(lostItem, foundItem) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const lostImg = parseDataUrl(lostItem.imageUrl);
  const foundImg = parseDataUrl(foundItem.imageUrl);

  const lostAttr = lostItem.aiAnalysis || {};
  const foundAttr = foundItem.aiAnalysis || {};

  const prompt = `
You are FindIt AI, a campus lost-and-found matching engine.
Compare the LOST item and FOUND item below using any attached images and extracted attributes.

Score each of the 4 criteria from 0 to 100:
1. visualSimilarity (weight 40%): Compare photos if provided, plus colour, brand, object category, and distinctive visible traits. If neither item has a photo, score conservatively based on visual attributes and explicitly note the missing photo uncertainty.
2. descriptionSimilarity (weight 30%): Overlap in item type, features, stickers, scratches, contents, and wording.
3. locationProximity (weight 20%): Same building/room (85-100), nearby campus area (55-80), far/unrelated buildings (0-45).
4. timeProximity (weight 10%): Logical timeline (found on or shortly after lost date/time = 80-100; days apart or found noticeably before lost = lower).

LOST ITEM (${lostItem.id}):
- Title: ${lostItem.title}
- Category: ${lostAttr.objectCategory || lostItem.category}
- Colour: ${lostAttr.mainColour || lostItem.color || 'Unknown'}
- Brand: ${lostAttr.brand || lostItem.brand || 'Not specified'}
- Distinctive Traits: ${(lostAttr.distinctiveCharacteristics || []).join(', ') || 'None'}
- Description: ${lostItem.description}
- Location: ${lostItem.location}
- Date & Time: ${lostItem.date} ${lostItem.time || ''}
- Has Uploaded Image: ${lostImg ? 'Yes (Image 1 attached)' : 'No'}

FOUND ITEM (${foundItem.id}):
- Title: ${foundItem.title}
- Category: ${foundAttr.objectCategory || foundItem.category}
- Colour: ${foundAttr.mainColour || foundItem.color || 'Unknown'}
- Brand: ${foundAttr.brand || foundItem.brand || 'Not specified'}
- Distinctive Traits: ${(foundAttr.distinctiveCharacteristics || []).join(', ') || 'None'}
- Description: ${foundItem.description}
- Location: ${foundItem.location}
- Date & Time: ${foundItem.date} ${foundItem.time || ''}
- Has Uploaded Image: ${foundImg ? `Yes (Image ${lostImg ? '2' : '1'} attached)` : 'No'}

Respond ONLY with valid JSON in this exact schema:
{
  "visualSimilarity": 82,
  "descriptionSimilarity": 88,
  "locationProximity": 95,
  "timeProximity": 90,
  "matchingReasons": ["Reason 1", "Reason 2"],
  "differencesOrUncertainty": ["Difference or uncertainty 1"]
}
`.trim();

  const contents = [];
  if (lostImg) contents.push({ inlineData: lostImg });
  if (foundImg) contents.push({ inlineData: foundImg });
  contents.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: contents.length > 1 ? contents : prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  const parsed = JSON.parse(cleanJsonResponse(response.text));

  const visual = clampScore(parsed.visualSimilarity);
  const description = clampScore(parsed.descriptionSimilarity);
  const location = clampScore(parsed.locationProximity);
  const time = clampScore(parsed.timeProximity);

  const overallScore = clampScore(
    visual * 0.4 + description * 0.3 + location * 0.2 + time * 0.1
  );

  const matchingReasons = Array.isArray(parsed.matchingReasons)
    ? parsed.matchingReasons.filter(Boolean).slice(0, 5)
    : [];

  const differencesOrUncertainty = Array.isArray(parsed.differencesOrUncertainty)
    ? parsed.differencesOrUncertainty.filter(Boolean).slice(0, 4)
    : [];

  if (!lostImg || !foundImg) {
    const missingMsg =
      !lostImg && !foundImg
        ? 'Neither report includes an uploaded photo, so visual similarity relies on described attributes.'
        : 'Only one report includes an uploaded photo; visual comparison is partially text-based.';
    if (
      !differencesOrUncertainty.some((d) =>
        d.toLowerCase().includes('photo') || d.toLowerCase().includes('image')
      )
    ) {
      differencesOrUncertainty.push(missingMsg);
    }
  }

  return {
    confidence: overallScore,
    breakdown: {
      visualSimilarity: visual,
      descriptionSimilarity: description,
      locationProximity: location,
      timeProximity: time,
    },
    matchingReasons,
    differencesOrUncertainty,
    reason:
      matchingReasons[0] ||
      'Evaluated using Google Gemini AI weighted matching.',
    signals: matchingReasons,
    isFallback: false,
    engine: 'gemini-ai',
    model: GEMINI_MODEL,
  };
}
