import {
  analyzeItemAttributesFallback,
  analyzeItemAttributesWithGemini,
  isGeminiConfigured,
} from './geminiClient.js';

/**
 * AGENT 1: IMAGE ANALYSIS AGENT
 * Analyses an uploaded image (and description) to extract structured attributes:
 * objectCategory, mainColour, brand, distinctiveCharacteristics, objectDescription.
 */
export async function runImageAnalysisAgent(item, addLog) {
  if (!isGeminiConfigured()) {
    const fallback = analyzeItemAttributesFallback(item);
    addLog?.({
      agent: 'Image Analysis Agent',
      action: `Analyzed Report (${item.id}) [Fallback]`,
      detail: `Extracted text attributes for "${item.title}": ${fallback.objectCategory}, ${fallback.mainColour}.`,
      status: 'info',
    });
    return fallback;
  }

  try {
    const analysis = await analyzeItemAttributesWithGemini(item);
    addLog?.({
      agent: 'Image Analysis Agent',
      action: `Analyzed Report (${item.id})`,
      detail: `Extracted structured JSON via Gemini${analysis.analyzedImage ? ' (image + description)' : ' (description)'}: ${analysis.objectCategory}, ${analysis.mainColour}, brand: ${analysis.brand}.`,
      status: 'info',
    });
    return analysis;
  } catch (err) {
    addLog?.({
      agent: 'Image Analysis Agent',
      action: 'Image Analysis Fallback',
      detail: `Gemini analysis failed (${err.message}); used structured text fallback for "${item.title}".`,
      status: 'warning',
    });
    return analyzeItemAttributesFallback(item);
  }
}
