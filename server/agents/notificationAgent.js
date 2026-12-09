/**
 * AGENT 4: NOTIFICATION AGENT
 * Generates in-app notifications for both the owner (lost reporter)
 * and the finder (found reporter) without exposing private verification answers.
 */
export function generateMatchNotifications(match, lostItem, foundItem) {
  const timestamp = new Date().toISOString();
  const baseId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const ownerName = lostItem?.reporterName || 'Item Owner';
  const finderName = foundItem?.reporterName || 'Campus Finder';

  return [
    {
      id: `${baseId}-owner`,
      recipientRole: 'owner',
      recipientName: ownerName,
      matchId: match.id,
      title: `Potential Match Found (${match.confidence}%)`,
      message: `A found report ("${foundItem?.title || 'Found Item'}") matches your lost "${lostItem?.title || 'Item'}" at ${foundItem?.location || 'campus'}. Answer the private ownership questions in AI Matches to request handover.`,
      read: false,
      createdAt: timestamp,
    },
    {
      id: `${baseId}-finder`,
      recipientRole: 'finder',
      recipientName: finderName,
      matchId: match.id,
      title: `Potential Owner Identified (${match.confidence}%)`,
      message: `Your found report ("${foundItem?.title || 'Found Item'}") has been matched with lost report ${lostItem?.id || ''}. Ownership verification questions have been issued before handover.`,
      read: false,
      createdAt: timestamp,
    },
  ];
}

export function generateRecoveryNotification(match, lostItem, foundItem, handover) {
  const timestamp = new Date().toISOString();
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recipientRole: 'both',
    recipientName: `${lostItem?.reporterName || 'Owner'} & ${foundItem?.reporterName || 'Finder'}`,
    matchId: match.id,
    title: 'Ownership Confirmed — Handover Ready',
    message: `Match ${match.id} has been manually confirmed and marked recovered. Pickup at ${handover.pickupLocation} (Ref: ${handover.handoverCode}).`,
    read: false,
    createdAt: timestamp,
  };
}
