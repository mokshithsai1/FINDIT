import {
  analyzeItemAttributesFallback,
  analyzeItemAttributesWithGemini,
  compareItemsWithGemini,
  isGeminiConfigured,
} from './geminiClient.js';

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'near', 'from', 'that', 'this', 'have', 'been',
  'lost', 'found', 'item', 'campus', 'inside', 'outside', 'around', 'left',
]);

function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function parseReportTimestamp(item) {
  if (!item.date) return null;
  const timePart = item.time && /^\d{2}:\d{2}/.test(item.time) ? item.time : '12:00';
  const ts = Date.parse(`${item.date}T${timePart}:00`);
  return Number.isNaN(ts) ? null : ts;
}

/**
 * Runs structured item attribute extraction via Gemini API,
 * falling back transparently to text extraction if Gemini is unavailable or errors.
 */
export async function analyzeItemReport(item, addLog) {
  if (!isGeminiConfigured()) {
    return analyzeItemAttributesFallback(item);
  }

  try {
    const analysis = await analyzeItemAttributesWithGemini(item);
    if (addLog) {
      addLog({
        agent: 'Vision & Attribute Agent',
        action: `Analyzed Report (${item.id})`,
        detail: `Extracted attributes via Gemini AI${analysis.analyzedImage ? ' (image + description)' : ' (description)'}: ${analysis.objectCategory}, ${analysis.mainColour}.`,
        status: 'info',
      });
    }
    return analysis;
  } catch (err) {
    if (addLog) {
      addLog({
        agent: 'Vision & Attribute Agent',
        action: 'Attribute Fallback Used',
        detail: `Gemini attribute extraction failed (${err.message}); used text fallback for "${item.title}".`,
        status: 'warning',
      });
    }
    return analyzeItemAttributesFallback(item);
  }
}

/**
 * Transparent Demo / Heuristic Fallback Matching Algorithm.
 * Uses category, colour, brand, description, location, and date/time.
 * Explicitly labels itself as heuristic and NEVER claims to measure actual image similarity.
 */
export function scoreWithHeuristicFallback(
  lostItem,
  foundItem,
  fallbackReason = 'Gemini API unavailable'
) {
  const matchingReasons = [];
  const differencesOrUncertainty = [];

  // 1. Attribute & Colour Proxy (40% weight slot — text metadata only, NOT image similarity)
  let visualProxy = 0;
  if (lostItem.category && lostItem.category === foundItem.category) {
    visualProxy += 45;
    matchingReasons.push(`Same category (${lostItem.category})`);
  } else {
    differencesOrUncertainty.push(
      `Different categories (${lostItem.category || 'N/A'} vs ${foundItem.category || 'N/A'}).`
    );
  }

  if (
    lostItem.color &&
    foundItem.color &&
    lostItem.color.trim().toLowerCase() === foundItem.color.trim().toLowerCase()
  ) {
    visualProxy += 35;
    matchingReasons.push(`Matching colour (${lostItem.color})`);
  } else if (lostItem.color || foundItem.color) {
    differencesOrUncertainty.push(
      `Colour differs or is incomplete (${lostItem.color || 'unspecified'} vs ${foundItem.color || 'unspecified'}).`
    );
  }

  if (
    lostItem.brand &&
    foundItem.brand &&
    lostItem.brand.trim().toLowerCase() === foundItem.brand.trim().toLowerCase()
  ) {
    visualProxy += 20;
    matchingReasons.push(`Matching brand (${lostItem.brand})`);
  }

  // 2. Description similarity (30% weight)
  const lostWords = new Set(
    tokenize(`${lostItem.title} ${lostItem.description} ${lostItem.brand || ''}`)
  );
  const foundWords = tokenize(
    `${foundItem.title} ${foundItem.description} ${foundItem.brand || ''}`
  );
  const sharedWords = [...new Set(foundWords.filter((w) => lostWords.has(w)))];
  const unionSize = new Set([...lostWords, ...foundWords]).size;

  let descriptionScore = 0;
  if (sharedWords.length > 0) {
    const jaccard = unionSize > 0 ? sharedWords.length / unionSize : 0;
    descriptionScore = Math.min(
      100,
      Math.round(jaccard * 140 + sharedWords.length * 14)
    );
    matchingReasons.push(
      `Shared keywords: ${sharedWords.slice(0, 4).join(', ')}`
    );
  } else {
    differencesOrUncertainty.push(
      'Minimal keyword overlap in item titles and descriptions.'
    );
  }

  // 3. Location proximity (20% weight)
  const lostLocTokens = tokenize(lostItem.location);
  const foundLocTokens = new Set(tokenize(foundItem.location));
  const sharedLoc = [...new Set(lostLocTokens.filter((t) => foundLocTokens.has(t)))];

  let locationScore = 15;
  if (
    lostItem.location &&
    foundItem.location &&
    lostItem.location.trim().toLowerCase() ===
      foundItem.location.trim().toLowerCase()
  ) {
    locationScore = 100;
    matchingReasons.push(`Exact campus location (${lostItem.location})`);
  } else if (sharedLoc.length > 0) {
    locationScore = Math.min(90, 50 + sharedLoc.length * 20);
    matchingReasons.push(`Nearby campus location (${sharedLoc.join(', ')})`);
  } else {
    differencesOrUncertainty.push(
      `Different campus locations (${lostItem.location} vs ${foundItem.location}).`
    );
  }

  // 4. Time proximity (10% weight)
  const lostTs = parseReportTimestamp(lostItem);
  const foundTs = parseReportTimestamp(foundItem);
  let timeScore = 50;

  if (lostTs !== null && foundTs !== null) {
    const diffHours = Math.abs(foundTs - lostTs) / (1000 * 60 * 60);
    if (diffHours <= 2) {
      timeScore = 100;
      matchingReasons.push('Reported within 2 hours of each other');
    } else if (diffHours <= 8) {
      timeScore = 85;
      matchingReasons.push('Reported on the same day');
    } else if (diffHours <= 24) {
      timeScore = 70;
      matchingReasons.push('Reported within 24 hours');
    } else if (diffHours <= 72) {
      timeScore = 45;
    } else {
      timeScore = 20;
      differencesOrUncertainty.push(
        `Reports are ${Math.round(diffHours / 24)} days apart.`
      );
    }
  } else {
    differencesOrUncertainty.push('Incomplete date/time information.');
  }

  // Explicit transparency notice required for heuristic fallback
  differencesOrUncertainty.unshift(
    `Demo / Heuristic Fallback (${fallbackReason}): the 40% visual slot is computed from text attributes (category, colour, brand), NOT actual image similarity.`
  );

  const confidence = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        visualProxy * 0.4 +
          descriptionScore * 0.3 +
          locationScore * 0.2 +
          timeScore * 0.1
      )
    )
  );

  return {
    confidence,
    breakdown: {
      visualSimilarity: Math.min(100, visualProxy),
      descriptionSimilarity: Math.min(100, descriptionScore),
      locationProximity: Math.min(100, locationScore),
      timeProximity: Math.min(100, timeScore),
    },
    matchingReasons,
    differencesOrUncertainty,
    reason:
      matchingReasons.length > 0
        ? `Heuristic match on ${matchingReasons.join(' • ')}.`
        : 'Low overlap across category, colour, description, location, and date.',
    signals: matchingReasons,
    isFallback: true,
    engine: 'heuristic-fallback',
    fallbackNotice:
      'Demo / Heuristic Match — based on category, colour, description, location, and date/time (not Gemini image analysis).',
  };
}

function isPlausibleCandidate(lostItem, foundItem) {
  if (lostItem.category === foundItem.category) return true;
  if (lostItem.imageUrl || foundItem.imageUrl) return true;
  const lostWords = new Set(tokenize(`${lostItem.title} ${lostItem.description}`));
  const foundWords = tokenize(`${foundItem.title} ${foundItem.description}`);
  return foundWords.some((w) => lostWords.has(w));
}

/**
 * Runs the weighted matching engine across all active lost and found items.
 * Supports refreshPending=true so clicking "Run AI Match" re-evaluates pending pairs with Gemini.
 */
export async function runMatchingAgent(
  items,
  existingMatches = [],
  addLog,
  { refreshPending = false, targetItemId = null } = {}
) {
  const activeLost = items.filter(
    (i) => i.type === 'lost' && i.status !== 'recovered'
  );
  const activeFound = items.filter(
    (i) => i.type === 'found' && i.status !== 'recovered'
  );

  const usingGemini = isGeminiConfigured();

  addLog({
    agent: 'MatchFinder Agent',
    action: 'Scan Started',
    detail: `Evaluating ${activeLost.length} lost × ${activeFound.length} found reports using weighted scoring (40% visual, 30% description, 20% location, 10% time) via ${usingGemini ? 'Google Gemini API' : 'Heuristic Fallback'}.`,
    status: 'info',
  });

  const existingByPair = new Map(
    existingMatches.map((m) => [`${m.lostItemId}::${m.foundItemId}`, m])
  );

  // Collect plausible pairs to evaluate
  const candidatePairs = [];
  for (const lostItem of activeLost) {
    for (const foundItem of activeFound) {
      if (
        targetItemId &&
        lostItem.id !== targetItemId &&
        foundItem.id !== targetItemId
      ) {
        continue;
      }

      const pairKey = `${lostItem.id}::${foundItem.id}`;
      const existing = existingByPair.get(pairKey);

      if (existing) {
        if (existing.status !== 'pending' || !refreshPending) {
          continue;
        }
      }

      if (!isPlausibleCandidate(lostItem, foundItem)) {
        continue;
      }

      candidatePairs.push({ lostItem, foundItem, existing, pairKey });
    }
  }

  // Extract structured attributes concurrently only for items in candidate pairs
  if (usingGemini && candidatePairs.length > 0) {
    const involvedItems = new Map();
    for (const { lostItem, foundItem } of candidatePairs) {
      involvedItems.set(lostItem.id, lostItem);
      involvedItems.set(foundItem.id, foundItem);
    }
    await Promise.all(
      [...involvedItems.values()]
        .filter((it) => !it.aiAnalysis || it.aiAnalysis.source !== 'gemini-ai')
        .map(async (it) => {
          it.aiAnalysis = await analyzeItemReport(it, addLog);
        })
    );
  }

  const createdMatches = [];
  const updatedMatches = [];
  let usedGeminiCount = 0;
  let usedFallbackCount = 0;

  const evaluated = await Promise.all(
    candidatePairs.map(async ({ lostItem, foundItem, existing, pairKey }) => {
      let result;
      if (usingGemini) {
        try {
          result = await compareItemsWithGemini(lostItem, foundItem);
          usedGeminiCount += 1;
        } catch (err) {
          addLog({
            agent: 'MatchFinder Agent',
            action: 'Gemini Fallback Triggered',
            detail: `Gemini matching failed (${err.message}); used transparent heuristic fallback for "${lostItem.title}" vs "${foundItem.title}".`,
            status: 'warning',
          });
          result = scoreWithHeuristicFallback(
            lostItem,
            foundItem,
            `Gemini error: ${err.message}`
          );
          usedFallbackCount += 1;
        }
      } else {
        result = scoreWithHeuristicFallback(
          lostItem,
          foundItem,
          'GEMINI_API_KEY not configured'
        );
        usedFallbackCount += 1;
      }

      return { lostItem, foundItem, existing, pairKey, result };
    })
  );

  for (const { lostItem, foundItem, existing, pairKey, result } of evaluated) {
    if (result.confidence >= 45) {
      if (existing && existing.status === 'pending') {
        Object.assign(existing, {
          ...result,
          updatedAt: new Date().toISOString(),
        });
        updatedMatches.push(existing);
      } else {
        const match = {
          id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          lostItemId: lostItem.id,
          foundItemId: foundItem.id,
          ...result,
          status: 'pending', // pending | confirmed | dismissed
          createdAt: new Date().toISOString(),
        };
        createdMatches.push(match);
        existingByPair.set(pairKey, match);

        addLog({
          agent: 'MatchFinder Agent',
          action: result.isFallback
            ? 'Heuristic Match Detected'
            : 'Gemini AI Match Detected',
          detail: `${result.confidence}% match between "${lostItem.title}" and "${foundItem.title}" (${result.isFallback ? 'Demo/Heuristic' : 'Gemini AI'}).`,
          status: result.isFallback ? 'warning' : 'success',
        });
      }
    }
  }

  const mode =
    usedGeminiCount > 0 && usedFallbackCount === 0
      ? 'gemini-ai'
      : usedGeminiCount > 0
      ? 'mixed'
      : 'heuristic-fallback';

  addLog({
    agent: 'MatchFinder Agent',
    action: 'Scan Completed',
    detail: `Created ${createdMatches.length} new match(es) and refreshed ${updatedMatches.length} pending match(es) (Gemini: ${usedGeminiCount}, Fallback: ${usedFallbackCount}).`,
    status:
      createdMatches.length > 0 || updatedMatches.length > 0 ? 'success' : 'info',
  });

  return { createdMatches, updatedMatches, mode };
}
