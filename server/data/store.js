const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

export const initialItems = [
  {
    id: 'RPT-L-101A4B',
    type: 'lost',
    title: 'Silver MacBook Air M2 (13-inch)',
    category: 'Electronics',
    color: 'Silver',
    brand: 'Apple',
    location: 'Main Library — 2nd Floor Quiet Zone',
    date: '2026-12-08',
    time: '16:15',
    description:
      'Left near the window study desks with a blue university sticker on the lid and a clear protective shell.',
    reporterName: 'Aarav Mehta',
    reporterEmail: 'aarav.m@campus.edu',
    imageUrl: '',
    status: 'open', // open | matched | recovered
    createdAt: hoursAgo(18),
  },
  {
    id: 'RPT-F-102C8D',
    type: 'found',
    title: 'Apple Laptop with Clear Case & Blue Sticker',
    category: 'Electronics',
    color: 'Silver',
    brand: 'Apple',
    location: 'Main Library — 2nd Floor Study Tables',
    date: '2026-12-08',
    time: '16:30',
    description:
      'Found unattended MacBook Air by the east window desks around 4:30 PM. Turned in to the library front desk.',
    reporterName: 'Priya Nair',
    reporterEmail: 'priya.n@campus.edu',
    imageUrl: '',
    status: 'matched',
    createdAt: hoursAgo(15),
  },
  {
    id: 'RPT-L-103E2F',
    type: 'lost',
    title: 'Navy Blue Hydro Flask (32 oz)',
    category: 'Bottles & Accessories',
    color: 'Blue',
    brand: 'Hydro Flask',
    location: 'Recreation Center — Basketball Court',
    date: '2026-12-08',
    time: '18:00',
    description:
      'Navy blue insulated water bottle with a small dent near the base and a Hackathon 2026 sticker.',
    reporterName: 'Jordan Lee',
    reporterEmail: 'jordan.l@campus.edu',
    imageUrl: '',
    status: 'open',
    createdAt: hoursAgo(12),
  },
  {
    id: 'RPT-F-104G7H',
    type: 'found',
    title: 'Blue Metal Water Bottle with Stickers',
    category: 'Bottles & Accessories',
    color: 'Blue',
    brand: 'Hydro Flask',
    location: 'Recreation Center — Gym Bleachers',
    date: '2026-12-08',
    time: '19:10',
    description:
      'Found a 32 oz navy blue insulated bottle after intramural practice. Has a tech event sticker.',
    reporterName: 'Samira Patel',
    reporterEmail: 'samira.p@campus.edu',
    imageUrl: '',
    status: 'matched',
    createdAt: hoursAgo(10),
  },
  {
    id: 'RPT-L-105J9K',
    type: 'lost',
    title: 'AirPods Pro (2nd Gen) in White Case',
    category: 'Electronics',
    color: 'White',
    brand: 'Apple',
    location: 'Science Building — Room 204',
    date: '2026-12-07',
    time: '11:45',
    description:
      'White charging case with a tiny black carabiner clip attached. Last seen after CS 201 lecture.',
    reporterName: 'Maya Chen',
    reporterEmail: 'maya.c@campus.edu',
    imageUrl: '',
    status: 'open',
    createdAt: hoursAgo(28),
  },
  {
    id: 'RPT-F-106M3N',
    type: 'found',
    title: 'Campus Student ID Card — Daniel Brooks',
    category: 'IDs & Cards',
    color: 'Blue',
    brand: '',
    location: 'Student Union — Cafeteria Counter',
    date: '2026-12-07',
    time: '12:50',
    description:
      'Found student ID card near the coffee station. Safe at the Student Union welcome desk.',
    reporterName: 'Union Staff',
    reporterEmail: 'lostfound@campus.edu',
    imageUrl: '',
    status: 'recovered',
    createdAt: hoursAgo(32),
  },
  {
    id: 'RPT-L-107P5Q',
    type: 'lost',
    title: 'Campus Student ID Card — Daniel Brooks',
    category: 'IDs & Cards',
    color: 'Blue',
    brand: '',
    location: 'Student Union — Food Court',
    date: '2026-12-07',
    time: '12:30',
    description:
      'Dropped my university ID card around lunchtime near the coffee counter.',
    reporterName: 'Daniel Brooks',
    reporterEmail: 'daniel.b@campus.edu',
    imageUrl: '',
    status: 'recovered',
    createdAt: hoursAgo(34),
  },
  {
    id: 'RPT-F-108R6S',
    type: 'found',
    title: 'Black Casio Scientific Calculator',
    category: 'Books & Stationery',
    color: 'Black',
    brand: 'Casio',
    location: 'Engineering Hall — Room 112',
    date: '2026-12-09',
    time: '09:15',
    description:
      'Casio fx-991EX calculator left on row 3 after the morning calculus quiz.',
    reporterName: 'Prof. R. Verma',
    reporterEmail: 'r.verma@campus.edu',
    imageUrl: '',
    status: 'open',
    createdAt: hoursAgo(3),
  },
];

export const initialMatches = [
  {
    id: 'match-201',
    lostItemId: 'RPT-L-101A4B',
    foundItemId: 'RPT-F-102C8D',
    confidence: 92,
    breakdown: {
      visualSimilarity: 90,
      descriptionSimilarity: 92,
      locationProximity: 95,
      timeProximity: 95,
    },
    matchingReasons: [
      'Same category (Electronics) & brand (Apple)',
      'Matching colour (Silver) with clear case & blue sticker',
      'Both reported at Main Library — 2nd Floor within 15 minutes',
    ],
    differencesOrUncertainty: [
      'Demo / Heuristic Match (seed data): click "Run AI Match" to re-evaluate with live Google Gemini API.',
      'Neither report includes an uploaded photo for pixel-level comparison.',
    ],
    reason:
      'Matched on Same category (Electronics) • Matching colour (Silver) • Main Library 2nd Floor • Clear case & blue sticker.',
    signals: [
      'Same category (Electronics)',
      'Matching colour (Silver)',
      'Nearby location (Main Library)',
      'Blue sticker & clear case mentioned in both',
    ],
    status: 'pending',
    recoveryStatus: 'awaiting_verification',
    verification: {
      status: 'pending_claim',
      source: 'seed',
      questions: [
        {
          id: 'q1',
          question:
            'What specific university sticker colour/design is on the laptop lid?',
        },
        {
          id: 'q2',
          question:
            'Which zone of the 2nd floor were you sitting in, and around what time did you leave it?',
        },
      ],
      evaluation: null,
    },
    handoverInstructions: null,
    createdAt: hoursAgo(14),
    isFallback: true,
    engine: 'heuristic-fallback',
    fallbackNotice:
      'Demo / Heuristic Match — seed comparison from report attributes (click "Run AI Match" for live Gemini scoring).',
  },
  {
    id: 'match-202',
    lostItemId: 'RPT-L-103E2F',
    foundItemId: 'RPT-F-104G7H',
    confidence: 88,
    breakdown: {
      visualSimilarity: 88,
      descriptionSimilarity: 84,
      locationProximity: 92,
      timeProximity: 88,
    },
    matchingReasons: [
      'Same category (Bottles & Accessories) & brand (Hydro Flask)',
      'Matching navy blue colour and 32 oz size',
      'Both reported at Recreation Center ~1 hour apart',
    ],
    differencesOrUncertainty: [
      'Demo / Heuristic Match (seed data): click "Run AI Match" to re-evaluate with live Google Gemini API.',
      'Lost report mentions a dent near the base not mentioned in the found report.',
    ],
    reason:
      'Matched on Same category (Bottles & Accessories) • Matching colour (Blue) • Nearby location (Recreation Center).',
    signals: [
      'Same category (Bottles & Accessories)',
      'Matching colour (Blue)',
      'Nearby location (Recreation Center)',
      '32 oz insulated bottle with sticker',
    ],
    status: 'pending',
    recoveryStatus: 'awaiting_verification',
    verification: {
      status: 'pending_claim',
      source: 'seed',
      questions: [
        {
          id: 'q1',
          question:
            'Describe any dent, scratch, or unique mark on the bottle not mentioned in the found listing.',
        },
        {
          id: 'q2',
          question:
            'What event or year is printed on the sticker attached to the bottle?',
        },
      ],
      evaluation: null,
    },
    handoverInstructions: null,
    createdAt: hoursAgo(9),
    isFallback: true,
    engine: 'heuristic-fallback',
    fallbackNotice:
      'Demo / Heuristic Match — seed comparison from report attributes (click "Run AI Match" for live Gemini scoring).',
  },
  {
    id: 'match-203',
    lostItemId: 'RPT-L-107P5Q',
    foundItemId: 'RPT-F-106M3N',
    confidence: 98,
    breakdown: {
      visualSimilarity: 95,
      descriptionSimilarity: 100,
      locationProximity: 98,
      timeProximity: 98,
    },
    matchingReasons: [
      'Same category (IDs & Cards)',
      'Exact student name match (Daniel Brooks)',
      'Student Union Food Court / Cafeteria Counter within 20 minutes',
    ],
    differencesOrUncertainty: [
      'Verified and returned to owner at Student Union welcome desk.',
    ],
    reason:
      'Exact student ID card name and Student Union location match. Item handed back to owner.',
    signals: [
      'Same category (IDs & Cards)',
      'Exact owner name match',
      'Nearby location (Student Union)',
    ],
    status: 'confirmed',
    recoveryStatus: 'recovered',
    verification: {
      status: 'confirmed',
      source: 'seed',
      questions: [],
      evaluation: {
        score: 100,
        passed: true,
        summary: 'Student photo ID matched owner at Student Union desk.',
      },
    },
    handoverInstructions: {
      status: 'Confirmed — Handover Completed',
      pickupLocation: 'Student Union — Welcome Desk',
      hours: 'Mon–Fri, 8:30 AM – 6:00 PM',
      steps: ['Verified Campus Photo ID and signed campus recovery log.'],
      handoverCode: 'HND-CH203',
    },
    createdAt: hoursAgo(30),
    isFallback: true,
    engine: 'heuristic-fallback',
    fallbackNotice: 'Confirmed recovery record from campus seed data.',
  },
];

export const initialAgentLogs = [
  {
    id: 'log-301',
    agent: 'Intake Agent',
    action: 'Item Indexed',
    detail: 'Indexed found report "Black Casio Scientific Calculator" at Engineering Hall.',
    status: 'info',
    timestamp: hoursAgo(3),
  },
  {
    id: 'log-302',
    agent: 'MatchFinder Agent',
    action: 'Match Detected',
    detail: '89% match between "Navy Blue Hydro Flask (32 oz)" and "Blue Metal Water Bottle with Stickers".',
    status: 'success',
    timestamp: hoursAgo(9),
  },
  {
    id: 'log-303',
    agent: 'MatchFinder Agent',
    action: 'Match Detected',
    detail: '94% match between "Silver MacBook Air M2 (13-inch)" and "Apple Laptop with Clear Case & Blue Sticker".',
    status: 'success',
    timestamp: hoursAgo(14),
  },
  {
    id: 'log-304',
    agent: 'Recovery Coordinator',
    action: 'Item Recovered',
    detail: 'Confirmed return of "Campus Student ID Card — Daniel Brooks" at Student Union.',
    status: 'success',
    timestamp: hoursAgo(30),
  },
];

export const initialNotifications = [
  {
    id: 'notif-seed-1',
    recipientRole: 'owner',
    recipientName: 'Aarav Mehta',
    matchId: 'match-201',
    title: 'Potential Match Found (92%)',
    message:
      'A found report ("Apple Laptop with Clear Case & Blue Sticker") matches your lost "Silver MacBook Air M2 (13-inch)". Answer the ownership questions in AI Matches.',
    read: false,
    createdAt: hoursAgo(14),
  },
  {
    id: 'notif-seed-2',
    recipientRole: 'finder',
    recipientName: 'Priya Nair',
    matchId: 'match-201',
    title: 'Potential Owner Identified (92%)',
    message:
      'Your found report at Main Library has a potential owner match. Private ownership verification is pending before handover.',
    read: false,
    createdAt: hoursAgo(14),
  },
];

export const initialWorkflows = [
  {
    id: 'wf-seed-1',
    trigger: 'New Found Report',
    subjectTitle: 'Apple Laptop with Clear Case & Blue Sticker',
    overallStatus: 'completed',
    startedAt: hoursAgo(14),
    updatedAt: hoursAgo(14),
    steps: [
      {
        stepNumber: 1,
        agentId: 'image-analysis',
        agentName: 'Agent 1: Image Analysis Agent',
        responsibility: 'Extract category, colour, brand & distinctive visual features',
        status: 'completed',
        detail: 'Extracted Electronics (Silver, Apple) from report.',
        startedAt: hoursAgo(14),
        completedAt: hoursAgo(14),
        error: null,
      },
      {
        stepNumber: 2,
        agentId: 'matching',
        agentName: 'Agent 2: Matching Agent',
        responsibility: 'Compare lost & found reports using 40/30/20/10 weighted scoring',
        status: 'completed',
        detail: 'Identified match-201 (92% confidence) with RPT-L-101A4B.',
        startedAt: hoursAgo(14),
        completedAt: hoursAgo(14),
        error: null,
      },
      {
        stepNumber: 3,
        agentId: 'ownership-verification',
        agentName: 'Agent 3: Ownership Verification Agent',
        responsibility: 'Generate private ownership questions & evaluate claimant answers',
        status: 'completed',
        detail: 'Generated 2 private ownership verification questions.',
        startedAt: hoursAgo(14),
        completedAt: hoursAgo(14),
        error: null,
      },
      {
        stepNumber: 4,
        agentId: 'notification',
        agentName: 'Agent 4: Notification Agent',
        responsibility: 'Notify item owner & finder about potential matches',
        status: 'completed',
        detail: 'Issued in-app match alerts to owner and finder.',
        startedAt: hoursAgo(14),
        completedAt: hoursAgo(14),
        error: null,
      },
      {
        stepNumber: 5,
        agentId: 'recovery-coordinator',
        agentName: 'Agent 5: Recovery Coordinator Agent',
        responsibility: 'Coordinate handover instructions & confirm recovery manually',
        status: 'completed',
        detail: 'Queued as awaiting verification (manual approval required).',
        startedAt: hoursAgo(14),
        completedAt: hoursAgo(14),
        error: null,
      },
    ],
  },
];

// Strictly server-side private answer keys — NEVER returned in API responses
export const initialPrivateSecrets = {
  'match-201': [
    { id: 'q1', expected: 'blue university sticker on the lid clear shell' },
    { id: 'q2', expected: '2nd floor quiet zone window desks 4:15 pm' },
  ],
  'match-202': [
    { id: 'q1', expected: 'small dent near the base navy blue 32 oz' },
    { id: 'q2', expected: 'Hackathon 2026 sticker' },
  ],
};

// Mutable runtime store for the Express backend
export const store = {
  items: structuredClone(initialItems),
  matches: structuredClone(initialMatches),
  agentLogs: structuredClone(initialAgentLogs),
  notifications: structuredClone(initialNotifications),
  workflows: structuredClone(initialWorkflows),
  privateVerificationSecrets: structuredClone(initialPrivateSecrets),
};

export function addAgentLog(entry) {
  const newLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.agentLogs.unshift(newLog);
  if (store.agentLogs.length > 50) {
    store.agentLogs = store.agentLogs.slice(0, 50);
  }
  return newLog;
}

export function resetStore() {
  store.items = structuredClone(initialItems);
  store.matches = structuredClone(initialMatches);
  store.agentLogs = structuredClone(initialAgentLogs);
  store.notifications = structuredClone(initialNotifications);
  store.workflows = structuredClone(initialWorkflows);
  store.privateVerificationSecrets = structuredClone(initialPrivateSecrets);
  return store;
}
