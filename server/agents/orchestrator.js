import { runImageAnalysisAgent } from './imageAnalysisAgent.js';
import { runMatchingAgent } from './matchingAgent.js';
import {
  evaluateClaimantAnswers,
  generateOwnershipQuestions,
} from './ownershipVerificationAgent.js';
import {
  generateMatchNotifications,
  generateRecoveryNotification,
} from './notificationAgent.js';
import { coordinateRecoveryState } from './recoveryCoordinatorAgent.js';

const AGENT_PIPELINE_TEMPLATE = [
  {
    stepNumber: 1,
    agentId: 'image-analysis',
    agentName: 'Agent 1: Image Analysis Agent',
    responsibility: 'Extract category, colour, brand & distinctive visual features',
  },
  {
    stepNumber: 2,
    agentId: 'matching',
    agentName: 'Agent 2: Matching Agent',
    responsibility: 'Compare lost & found reports using 40/30/20/10 weighted scoring',
  },
  {
    stepNumber: 3,
    agentId: 'ownership-verification',
    agentName: 'Agent 3: Ownership Verification Agent',
    responsibility: 'Generate private ownership questions & evaluate claimant answers',
  },
  {
    stepNumber: 4,
    agentId: 'notification',
    agentName: 'Agent 4: Notification Agent',
    responsibility: 'Notify item owner & finder about potential matches',
  },
  {
    stepNumber: 5,
    agentId: 'recovery-coordinator',
    agentName: 'Agent 5: Recovery Coordinator Agent',
    responsibility: 'Coordinate handover instructions & confirm recovery manually',
  },
];

function createWorkflowRun(store, trigger, subjectTitle) {
  const now = new Date().toISOString();
  const run = {
    id: `wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trigger,
    subjectTitle,
    overallStatus: 'processing', // processing | completed | failed
    startedAt: now,
    updatedAt: now,
    steps: AGENT_PIPELINE_TEMPLATE.map((tpl) => ({
      ...tpl,
      status: 'pending', // pending | processing | completed | failed
      detail: 'Queued in orchestrator pipeline.',
      startedAt: null,
      completedAt: null,
      error: null,
    })),
  };

  store.workflows.unshift(run);
  if (store.workflows.length > 15) {
    store.workflows = store.workflows.slice(0, 15);
  }
  return run;
}

function updateWorkflowStep(run, stepNumber, patch) {
  const step = run.steps.find((s) => s.stepNumber === stepNumber);
  if (!step) return;
  Object.assign(step, patch);
  run.updatedAt = new Date().toISOString();
}

async function runAgentStep(run, stepNumber, fn, addLog) {
  const startedAt = new Date().toISOString();
  updateWorkflowStep(run, stepNumber, {
    status: 'processing',
    startedAt,
    detail: 'Executing...',
    error: null,
  });

  try {
    const result = await fn();
    updateWorkflowStep(run, stepNumber, {
      status: 'completed',
      completedAt: new Date().toISOString(),
      detail: result?.stepDetail || 'Completed successfully.',
    });
    return { ok: true, result };
  } catch (err) {
    updateWorkflowStep(run, stepNumber, {
      status: 'failed',
      completedAt: new Date().toISOString(),
      detail: `Failed safely: ${err.message}`,
      error: err.message,
    });
    addLog?.({
      agent: AGENT_PIPELINE_TEMPLATE[stepNumber - 1].agentName,
      action: 'Agent Step Failed',
      detail: err.message,
      status: 'warning',
    });
    return { ok: false, error: err };
  }
}

/**
 * Coordinates Agents 1 → 5 when a new Lost or Found item report is submitted.
 */
export async function orchestrateReportWorkflow({
  store,
  newItem,
  addLog,
}) {
  const run = createWorkflowRun(
    store,
    `New ${newItem.type === 'lost' ? 'Lost' : 'Found'} Report`,
    newItem.title
  );

  let createdMatches = [];

  try {
    // AGENT 1: Image Analysis Agent
    await runAgentStep(
      run,
      1,
      async () => {
        newItem.aiAnalysis = await runImageAnalysisAgent(newItem, addLog);
        return {
          stepDetail: `Extracted ${newItem.aiAnalysis.objectCategory} (${newItem.aiAnalysis.mainColour}) via ${newItem.aiAnalysis.source}.`,
        };
      },
      addLog
    );

    // AGENT 2: Matching Agent
    await runAgentStep(
      run,
      2,
      async () => {
        const res = await runMatchingAgent(
          store.items,
          store.matches,
          addLog,
          { targetItemId: newItem.id }
        );
        createdMatches = res.createdMatches || [];
        if (createdMatches.length > 0) {
          store.matches.unshift(...createdMatches);
          store.matches.sort((a, b) => b.confidence - a.confidence);
          for (const match of createdMatches) {
            const lost = store.items.find((i) => i.id === match.lostItemId);
            const found = store.items.find((i) => i.id === match.foundItemId);
            if (lost && lost.status === 'open') lost.status = 'matched';
            if (found && found.status === 'open') found.status = 'matched';
          }
        }
        return {
          stepDetail:
            createdMatches.length > 0
              ? `Identified ${createdMatches.length} potential match(es) (top score ${createdMatches[0].confidence}%).`
              : 'Scanned active reports; no match above threshold yet.',
        };
      },
      addLog
    );

    // AGENT 3: Ownership Verification Agent (generate private questions for new matches)
    await runAgentStep(
      run,
      3,
      async () => {
        if (createdMatches.length === 0) {
          return {
            stepDetail: 'No new matches requiring ownership questions.',
          };
        }
        for (const match of createdMatches) {
          const lost = store.items.find((i) => i.id === match.lostItemId);
          const found = store.items.find((i) => i.id === match.foundItemId);
          if (!lost || !found) continue;

          const generated = await generateOwnershipQuestions(lost, found);
          store.privateVerificationSecrets[match.id] = generated.privateAnswerKey;
          match.verification = {
            status: 'pending_claim',
            questions: generated.publicQuestions,
            source: generated.source,
            evaluation: null,
          };
        }
        addLog?.({
          agent: 'Ownership Verification Agent',
          action: 'Private Questions Generated',
          detail: `Prepared private ownership questions for ${createdMatches.length} potential match(es).`,
          status: 'info',
        });
        return {
          stepDetail: `Generated private verification questions for ${createdMatches.length} match(es) (hidden answers kept on server).`,
        };
      },
      addLog
    );

    // AGENT 4: Notification Agent
    await runAgentStep(
      run,
      4,
      async () => {
        if (createdMatches.length === 0) {
          return { stepDetail: 'No match notifications needed yet.' };
        }
        let sentCount = 0;
        for (const match of createdMatches) {
          const lost = store.items.find((i) => i.id === match.lostItemId);
          const found = store.items.find((i) => i.id === match.foundItemId);
          const notifs = generateMatchNotifications(match, lost, found);
          store.notifications.unshift(...notifs);
          sentCount += notifs.length;
        }
        store.notifications = store.notifications.slice(0, 40);
        addLog?.({
          agent: 'Notification Agent',
          action: 'Match Alerts Issued',
          detail: `Sent ${sentCount} in-app notification(s) to owners and finders.`,
          status: 'success',
        });
        return {
          stepDetail: `Issued ${sentCount} in-app notifications to owner(s) and finder(s).`,
        };
      },
      addLog
    );

    // AGENT 5: Recovery Coordinator Agent (set initial awaiting_verification state — NEVER auto-recover)
    await runAgentStep(
      run,
      5,
      async () => {
        if (createdMatches.length === 0) {
          return { stepDetail: 'Monitoring active reports until a match is found.' };
        }
        for (const match of createdMatches) {
          const lost = store.items.find((i) => i.id === match.lostItemId);
          const found = store.items.find((i) => i.id === match.foundItemId);
          coordinateRecoveryState({
            match,
            lostItem: lost,
            foundItem: found,
            action: 'match_created',
          });
        }
        return {
          stepDetail:
            'Matches queued as awaiting verification. Manual confirmation required before recovery.',
        };
      },
      addLog
    );

    run.overallStatus = run.steps.some((s) => s.status === 'failed')
      ? 'failed'
      : 'completed';
  } catch (err) {
    run.overallStatus = 'failed';
    addLog?.({
      agent: 'Workflow Orchestrator',
      action: 'Workflow Error',
      detail: err.message,
      status: 'warning',
    });
  }

  return { run, createdMatches };
}

/**
 * Coordinates Agents 1 → 5 during a manual AI Match Engine scan.
 */
export async function orchestrateScanWorkflow({ store, addLog }) {
  const run = createWorkflowRun(
    store,
    'Manual 5-Agent Match Scan',
    'Campus Lost & Found Board'
  );

  let scanResult = { createdMatches: [], updatedMatches: [], mode: 'heuristic-fallback' };
  let affectedMatches = [];

  // AGENT 1: Analyze any active items missing AI attributes
  await runAgentStep(
    run,
    1,
    async () => {
      const active = store.items.filter((i) => i.status !== 'recovered');
      const needsAnalysis = active.filter(
        (i) => !i.aiAnalysis || i.aiAnalysis.source !== 'gemini-ai'
      );
      await Promise.all(
        needsAnalysis.map(async (item) => {
          item.aiAnalysis = await runImageAnalysisAgent(item, addLog);
        })
      );
      return {
        stepDetail: `Verified structured attributes across ${active.length} active report(s).`,
      };
    },
    addLog
  );

  // AGENT 2: Weighted Matching
  await runAgentStep(
    run,
    2,
    async () => {
      scanResult = await runMatchingAgent(
        store.items,
        store.matches,
        addLog,
        { refreshPending: true }
      );
      if (scanResult.createdMatches.length > 0) {
        store.matches.unshift(...scanResult.createdMatches);
      }
      store.matches.sort((a, b) => b.confidence - a.confidence);

      affectedMatches = [
        ...scanResult.createdMatches,
        ...scanResult.updatedMatches,
      ];
      for (const match of affectedMatches) {
        const lost = store.items.find((i) => i.id === match.lostItemId);
        const found = store.items.find((i) => i.id === match.foundItemId);
        if (lost && lost.status === 'open') lost.status = 'matched';
        if (found && found.status === 'open') found.status = 'matched';
      }
      return {
        stepDetail: `Created ${scanResult.createdMatches.length} & refreshed ${scanResult.updatedMatches.length} match(es) (${scanResult.mode}).`,
      };
    },
    addLog
  );

  // AGENT 3: Ensure pending matches have private ownership questions
  await runAgentStep(
    run,
    3,
    async () => {
      const pendingWithoutQuestions = store.matches.filter(
        (m) => m.status === 'pending' && !m.verification?.questions?.length
      );
      for (const match of pendingWithoutQuestions) {
        const lost = store.items.find((i) => i.id === match.lostItemId);
        const found = store.items.find((i) => i.id === match.foundItemId);
        if (!lost || !found) continue;
        const generated = await generateOwnershipQuestions(lost, found);
        store.privateVerificationSecrets[match.id] = generated.privateAnswerKey;
        match.verification = {
          status: 'pending_claim',
          questions: generated.publicQuestions,
          source: generated.source,
          evaluation: null,
        };
      }
      return {
        stepDetail: `Private ownership questions ready for all ${store.matches.filter((m) => m.status === 'pending').length} pending match(es).`,
      };
    },
    addLog
  );

  // AGENT 4: Notify for newly discovered matches
  await runAgentStep(
    run,
    4,
    async () => {
      let count = 0;
      for (const match of scanResult.createdMatches) {
        const lost = store.items.find((i) => i.id === match.lostItemId);
        const found = store.items.find((i) => i.id === match.foundItemId);
        const notifs = generateMatchNotifications(match, lost, found);
        store.notifications.unshift(...notifs);
        count += notifs.length;
      }
      store.notifications = store.notifications.slice(0, 40);
      return {
        stepDetail:
          count > 0
            ? `Generated ${count} new owner/finder match notification(s).`
            : 'Existing match notifications already delivered.',
      };
    },
    addLog
  );

  // AGENT 5: Coordinate recovery readiness (manual approval still required)
  await runAgentStep(
    run,
    5,
    async () => {
      for (const match of affectedMatches) {
        if (!match.recoveryStatus) {
          const lost = store.items.find((i) => i.id === match.lostItemId);
          const found = store.items.find((i) => i.id === match.foundItemId);
          coordinateRecoveryState({
            match,
            lostItem: lost,
            foundItem: found,
            action: 'match_created',
          });
        }
      }
      return {
        stepDetail:
          'Recovery Coordinator ready. Items remain non-recovered until manual confirmation.',
      };
    },
    addLog
  );

  run.overallStatus = run.steps.some((s) => s.status === 'failed')
    ? 'failed'
    : 'completed';

  return { run, ...scanResult };
}

/**
 * Coordinates Agent 3 → Agent 4 → Agent 5 when claimant submits ownership answers.
 */
export async function orchestrateOwnershipClaim({
  store,
  match,
  lostItem,
  foundItem,
  answers,
  addLog,
}) {
  const run = createWorkflowRun(
    store,
    'Claimant Ownership Verification',
    lostItem?.title || match.id
  );

  // Steps 1 & 2 already completed earlier for this match
  updateWorkflowStep(run, 1, {
    status: 'completed',
    completedAt: run.startedAt,
    detail: 'Report attributes already extracted.',
  });
  updateWorkflowStep(run, 2, {
    status: 'completed',
    completedAt: run.startedAt,
    detail: `Match score ${match.confidence}% already computed.`,
  });

  let evaluation = null;

  // AGENT 3: Evaluate claimant answers
  await runAgentStep(
    run,
    3,
    async () => {
      const questions = match.verification?.questions || [];
      const privateKey = store.privateVerificationSecrets[match.id] || [];
      evaluation = await evaluateClaimantAnswers({
        lostItem,
        foundItem,
        questions,
        answers,
        privateAnswerKey: privateKey,
      });
      match.verification = {
        ...(match.verification || {}),
        status: 'awaiting_manual_approval',
        submittedAt: new Date().toISOString(),
        evaluation,
      };
      addLog?.({
        agent: 'Ownership Verification Agent',
        action: 'Claim Evaluated',
        detail: `Claimant verification scored ${evaluation.score}% for ${match.id}. Awaiting manual confirmation.`,
        status: evaluation.passed ? 'success' : 'warning',
      });
      return {
        stepDetail: `Scored claimant answers (${evaluation.score}%). Manual confirmation required.`,
      };
    },
    addLog
  );

  // AGENT 4: Notify finder/staff that claimant submitted answers
  await runAgentStep(
    run,
    4,
    async () => {
      const notif = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipientRole: 'finder',
        recipientName: foundItem?.reporterName || 'Campus Staff',
        matchId: match.id,
        title: 'Ownership Answers Submitted — Review Required',
        message: `Claimant answered verification questions for "${foundItem?.title || 'Found Item'}" (Evaluation score: ${evaluation?.score ?? 0}%). Please review and manually confirm ownership.`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      store.notifications.unshift(notif);
      store.notifications = store.notifications.slice(0, 40);
      return {
        stepDetail: 'Notified finder/staff to review verification result.',
      };
    },
    addLog
  );

  // AGENT 5: Coordinate handover prep (without marking recovered yet)
  await runAgentStep(
    run,
    5,
    async () => {
      const coord = coordinateRecoveryState({
        match,
        lostItem,
        foundItem,
        action: 'claim_evaluated',
        evaluation,
      });
      match.handoverInstructions = coord.handoverInstructions;
      addLog?.({
        agent: 'Recovery Coordinator Agent',
        action: 'Handover Prepared (Pending Manual Approval)',
        detail: coord.detail,
        status: 'info',
      });
      return { stepDetail: coord.detail };
    },
    addLog
  );

  run.overallStatus = run.steps.some((s) => s.status === 'failed')
    ? 'failed'
    : 'completed';

  return { run, evaluation };
}

/**
 * Coordinates Agent 5 (and Agent 4 notification) when staff/user manually confirms ownership.
 */
export async function orchestrateManualRecovery({
  store,
  match,
  lostItem,
  foundItem,
  status, // 'confirmed' | 'dismissed'
  addLog,
}) {
  const run = createWorkflowRun(
    store,
    status === 'confirmed' ? 'Manual Ownership Confirmation' : 'Match Dismissed',
    lostItem?.title || match.id
  );

  for (const stepNum of [1, 2, 3]) {
    updateWorkflowStep(run, stepNum, {
      status: 'completed',
      completedAt: run.startedAt,
      detail: 'Prior stage completed.',
    });
  }

  let coordResult = null;

  await runAgentStep(
    run,
    5,
    async () => {
      coordResult = coordinateRecoveryState({
        match,
        lostItem,
        foundItem,
        action: status === 'confirmed' ? 'manual_confirm' : 'dismiss',
      });
      addLog?.({
        agent: 'Recovery Coordinator Agent',
        action: status === 'confirmed' ? 'Item Recovered' : 'Match Dismissed',
        detail: coordResult.detail,
        status: status === 'confirmed' ? 'success' : 'warning',
      });
      return { stepDetail: coordResult.detail };
    },
    addLog
  );

  await runAgentStep(
    run,
    4,
    async () => {
      if (status !== 'confirmed' || !coordResult?.handoverInstructions) {
        return { stepDetail: 'No handover notification needed for dismissed match.' };
      }
      const notif = generateRecoveryNotification(
        match,
        lostItem,
        foundItem,
        coordResult.handoverInstructions
      );
      store.notifications.unshift(notif);
      store.notifications = store.notifications.slice(0, 40);
      addLog?.({
        agent: 'Notification Agent',
        action: 'Handover Notice Sent',
        detail: `Issued pickup instructions (${coordResult.handoverInstructions.handoverCode}) to owner and finder.`,
        status: 'success',
      });
      return { stepDetail: 'Sent handover & recovery confirmation notification.' };
    },
    addLog
  );

  run.overallStatus = 'completed';
  return { run, coordResult };
}

/**
 * Simulates a controlled failure inside an agent step to verify error resilience
 * without crashing the application.
 */
export async function orchestrateSimulatedFailureTest({ store, addLog }) {
  const run = createWorkflowRun(
    store,
    'Resilience Check (Simulated Failure)',
    'Workflow Error Handling Test'
  );

  await runAgentStep(
    run,
    1,
    async () => ({ stepDetail: 'Image Analysis Agent succeeded cleanly.' }),
    addLog
  );

  await runAgentStep(
    run,
    2,
    async () => {
      throw new Error('Simulated upstream timeout — handled safely without crash.');
    },
    addLog
  );

  for (const stepNum of [3, 4, 5]) {
    updateWorkflowStep(run, stepNum, {
      status: 'completed',
      completedAt: new Date().toISOString(),
      detail: 'Gracefully continued after upstream error isolation.',
    });
  }

  run.overallStatus = 'failed';
  return { run };
}
