import { GoogleGenAI } from '@google/genai';
import { isGeminiConfigured } from './geminiClient.js';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function cleanJson(text = '') {
  return text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

/**
 * Fallback private question generator based on details NOT publicly shown in the found listing
 * (or private identifying marks from the lost report). Never puts answers into the question text.
 */
function buildFallbackQuestions(lostItem, foundItem) {
  const questions = [
    {
      id: 'q1',
      question: `Describe one specific scratch, sticker, tag, or hidden detail on your ${lostItem.category.toLowerCase()} that is not mentioned in the found-item summary.`,
    },
    {
      id: 'q2',
      question: `Where inside or near "${foundItem.location}" do you believe you left or dropped the item, and approximately what time?`,
    },
    {
      id: 'q3',
      question:
        'Mention any personal accessory, case interior detail, engraving, or contents that would confirm ownership.',
    },
  ];

  const privateAnswerKey = [
    {
      id: 'q1',
      expected: `${lostItem.description || ''} ${lostItem.brand || ''} ${lostItem.color || ''}`.trim(),
    },
    {
      id: 'q2',
      expected: `${lostItem.location || ''} ${lostItem.date || ''} ${lostItem.time || ''}`.trim(),
    },
    {
      id: 'q3',
      expected: `${lostItem.title || ''} ${lostItem.description || ''}`.trim(),
    },
  ];

  return { publicQuestions: questions, privateAnswerKey, source: 'heuristic-fallback' };
}

/**
 * AGENT 3 (Part A): Generate 2–3 private ownership verification questions.
 * Questions rely on non-public details and NEVER expose hidden answers to the claimant.
 */
export async function generateOwnershipQuestions(lostItem, foundItem) {
  if (!isGeminiConfigured()) {
    return buildFallbackQuestions(lostItem, foundItem);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `
You are Agent 3 (Ownership Verification Agent) for a campus Lost & Found system.
Generate 3 private ownership verification questions to test whether a claimant truly owns the item.

CRITICAL RULES:
- Base questions on details from the LOST report or hidden/non-public attributes NOT explicitly given away in the FOUND listing summary.
- NEVER reveal or hint at the expected answer inside the question wording.
- Keep questions concise and answerable in 1 sentence.

LOST REPORT (private context):
- Title: ${lostItem.title}
- Category: ${lostItem.category}
- Colour: ${lostItem.color}
- Brand: ${lostItem.brand || 'Unspecified'}
- Location: ${lostItem.location}
- Date/Time: ${lostItem.date} ${lostItem.time || ''}
- Description: ${lostItem.description}

PUBLIC FOUND LISTING (what the claimant can already see):
- Title: ${foundItem.title}
- Location: ${foundItem.location}
- Description: ${foundItem.description}

Respond ONLY with valid JSON:
{
  "questions": [
    { "id": "q1", "question": "Question 1 without revealing answer", "expectedAnswer": "Concise private answer key" },
    { "id": "q2", "question": "Question 2 without revealing answer", "expectedAnswer": "Concise private answer key" },
    { "id": "q3", "question": "Question 3 without revealing answer", "expectedAnswer": "Concise private answer key" }
  ]
}
`.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(cleanJson(response.text));
    const list = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 3) : [];
    if (list.length < 2) {
      return buildFallbackQuestions(lostItem, foundItem);
    }

    return {
      publicQuestions: list.map((q, idx) => ({
        id: q.id || `q${idx + 1}`,
        question: q.question,
      })),
      privateAnswerKey: list.map((q, idx) => ({
        id: q.id || `q${idx + 1}`,
        expected: q.expectedAnswer || '',
      })),
      source: 'gemini-ai',
    };
  } catch {
    return buildFallbackQuestions(lostItem, foundItem);
  }
}

function evaluateAnswersFallback(answers, lostItem, foundItem, privateAnswerKey = []) {
  const referenceText = [
    lostItem?.title,
    lostItem?.description,
    lostItem?.brand,
    lostItem?.color,
    lostItem?.location,
    foundItem?.description,
    ...privateAnswerKey.map((k) => k.expected),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const refTokens = new Set(
    referenceText
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );

  let totalScore = 0;
  const feedback = answers.map((ans, idx) => {
    const cleanAns = (ans.answer || '').trim();
    const tokens = cleanAns
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);

    const hits = tokens.filter((t) => refTokens.has(t));
    const score = cleanAns.length < 3 ? 0 : Math.min(100, 40 + hits.length * 25);
    totalScore += score;

    return {
      id: ans.id || `q${idx + 1}`,
      matched: score >= 60,
      note:
        score >= 60
          ? 'Answer aligns with private report details.'
          : 'Insufficient alignment; review manually.',
    };
  });

  const avgScore = answers.length > 0 ? Math.round(totalScore / answers.length) : 0;
  return {
    score: avgScore,
    passed: avgScore >= 60,
    summary:
      avgScore >= 60
        ? 'Claimant responses align with private item attributes (heuristic check). Manual staff/finder confirmation is still required.'
        : 'Claimant responses have partial or low alignment. Please review manually before approving.',
    perQuestionFeedback: feedback,
    evaluatedBy: 'heuristic-fallback',
  };
}

/**
 * AGENT 3 (Part B): Evaluate claimant answers WITHOUT ever returning hidden expected answers.
 */
export async function evaluateClaimantAnswers({
  lostItem,
  foundItem,
  questions = [],
  answers = [],
  privateAnswerKey = [],
}) {
  if (!isGeminiConfigured()) {
    return evaluateAnswersFallback(answers, lostItem, foundItem, privateAnswerKey);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const qaPairs = questions.map((q, idx) => {
      const submitted = answers.find((a) => a.id === q.id)?.answer || '';
      const hidden = privateAnswerKey.find((k) => k.id === q.id)?.expected || '';
      return `Q${idx + 1} (${q.id}): ${q.question}\n- Hidden Reference Key: ${hidden || 'Use private lost report context'}\n- Claimant Answer: ${submitted || '(blank)'}`;
    });

    const prompt = `
You are Agent 3 (Ownership Verification Agent).
Evaluate the claimant's answers against the private lost-item report and hidden reference keys.
CRITICAL SECURITY RULE: Never include or leak the hidden reference answers in your feedback or summary.

PRIVATE LOST ITEM CONTEXT:
- Title: ${lostItem?.title || ''}
- Colour: ${lostItem?.color || ''}
- Brand: ${lostItem?.brand || ''}
- Location: ${lostItem?.location || ''}
- Date/Time: ${lostItem?.date || ''} ${lostItem?.time || ''}
- Description: ${lostItem?.description || ''}

QUESTIONS & CLAIMANT ANSWERS:
${qaPairs.join('\n\n')}

Respond ONLY with valid JSON:
{
  "score": 85,
  "passed": true,
  "summary": "Concise evaluation summary without leaking private expected answers.",
  "perQuestionFeedback": [
    { "id": "q1", "matched": true, "note": "Consistent with recorded details without revealing answer." }
  ]
}
`.trim();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(cleanJson(response.text));
    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));

    return {
      score,
      passed: Boolean(parsed.passed ?? score >= 60),
      summary:
        parsed.summary ||
        'Evaluation completed. Manual confirmation is required for final approval.',
      perQuestionFeedback: Array.isArray(parsed.perQuestionFeedback)
        ? parsed.perQuestionFeedback
        : [],
      evaluatedBy: 'gemini-ai',
    };
  } catch {
    return evaluateAnswersFallback(answers, lostItem, foundItem, privateAnswerKey);
  }
}
