/**
 * AGENT 5: RECOVERY COORDINATOR AGENT
 * Coordinates verification results, updates recovery status, provides handover
 * instructions, and marks items as recovered ONLY after explicit manual confirmation.
 */
export function coordinateRecoveryState({
  match,
  lostItem,
  foundItem,
  action, // 'match_created' | 'claim_evaluated' | 'manual_confirm' | 'dismiss'
  evaluation = null,
}) {
  if (action === 'match_created') {
    match.recoveryStatus = 'awaiting_verification';
    return {
      recoveryStatus: 'awaiting_verification',
      handoverInstructions: null,
      recovered: false,
      detail: 'Awaiting claimant ownership verification and manual confirmation.',
    };
  }

  if (action === 'claim_evaluated') {
    match.recoveryStatus = 'awaiting_manual_approval';
    // CRITICAL: Never auto-mark as recovered based on AI confidence or AI evaluation score
    return {
      recoveryStatus: 'awaiting_manual_approval',
      handoverInstructions: {
        status: 'Pending Manual Confirmation',
        pickupLocation:
          foundItem?.location?.toLowerCase().includes('library')
            ? 'Main Library — Front Help Desk'
            : 'Student Union — Campus Lost & Found Desk (Room 104)',
        hours: 'Mon–Fri, 8:30 AM – 6:00 PM',
        steps: [
          'Staff or finder reviews the AI ownership evaluation and confirms identity.',
          `Bring your Campus Student ID and reference Lost ID (${lostItem?.id}) / Found ID (${foundItem?.id}).`,
          'Click "Confirm Ownership & Mark Recovered" once verified in person or by staff.',
        ],
        handoverCode: `HND-${match.id.slice(-5).toUpperCase()}`,
      },
      recovered: false,
      detail: `Evaluation score ${evaluation?.score ?? 0}%. Held for manual ownership confirmation (never auto-recovered).`,
    };
  }

  if (action === 'manual_confirm') {
    match.status = 'confirmed';
    match.recoveryStatus = 'recovered';
    if (lostItem) lostItem.status = 'recovered';
    if (foundItem) foundItem.status = 'recovered';

    const handoverInstructions = {
      status: 'Confirmed — Ready for Handover / Recovered',
      pickupLocation:
        foundItem?.location?.toLowerCase().includes('library')
          ? 'Main Library — Front Help Desk'
          : 'Student Union — Campus Lost & Found Desk (Room 104)',
      hours: 'Mon–Fri, 8:30 AM – 6:00 PM',
      steps: [
        `Present your Campus Photo ID to desk staff or ${foundItem?.reporterName || 'the finder'}.`,
        `Quote Handover Code HND-${match.id.slice(-5).toUpperCase()} and Report IDs ${lostItem?.id} / ${foundItem?.id}.`,
        'Sign the campus recovery log upon receiving the item.',
      ],
      handoverCode: `HND-${match.id.slice(-5).toUpperCase()}`,
      confirmedAt: new Date().toISOString(),
    };

    match.handoverInstructions = handoverInstructions;

    return {
      recoveryStatus: 'recovered',
      handoverInstructions,
      recovered: true,
      detail: `Manually confirmed ownership. Handover instructions issued (${handoverInstructions.pickupLocation}).`,
    };
  }

  if (action === 'dismiss') {
    match.status = 'dismissed';
    match.recoveryStatus = 'dismissed';
    return {
      recoveryStatus: 'dismissed',
      handoverInstructions: null,
      recovered: false,
      detail: 'Match dismissed; items remain active for future scans.',
    };
  }

  return {
    recoveryStatus: match.recoveryStatus || 'awaiting_verification',
    handoverInstructions: match.handoverInstructions || null,
    recovered: false,
    detail: 'No state change.',
  };
}
