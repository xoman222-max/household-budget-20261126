// Hearth data: the Rivera household's real figures for September–November 2026.
// Transactions are generated deterministically from fixed templates, so every
// month renders the same figures on every load. Amounts are US dollars.

export const HOUSEHOLD = {
  name: 'The Rivera household',
  members: 'Maya & Daniel, with Sofia (9) and Leo (6)',
  currency: 'USD',
};

export const MONTHS = [
  { key: '2026-09', label: 'September 2026', short: 'Sep', days: 30 },
  { key: '2026-10', label: 'October 2026', short: 'Oct', days: 31 },
  { key: '2026-11', label: 'November 2026', short: 'Nov', days: 30 },
];

// Categories: colour, monthly budget, and whether it is a need or a want.
export const CATEGORIES = [
  { id: 'housing',   name: 'Housing',        color: '#1d5c3f', budget: 2050 },
  { id: 'groceries', name: 'Groceries',      color: '#2f7d4f', budget: 1250 },
  { id: 'dining',    name: 'Dining out',     color: '#c77f1a', budget: 380 },
  { id: 'transport', name: 'Transport',      color: '#2f5d8a', budget: 410 },
  { id: 'utilities', name: 'Utilities',      color: '#6b7f59', budget: 380 },
  { id: 'kids',      name: 'Kids & school',  color: '#8a5a9e', budget: 460 },
  { id: 'health',    name: 'Health',         color: '#b3382c', budget: 260 },
  { id: 'fun',       name: 'Entertainment',  color: '#d95d6a', budget: 220 },
  { id: 'clothing',  name: 'Clothing',       color: '#7a6a53', budget: 220 },
  { id: 'home',      name: 'Household',      color: '#4a7a8c', budget: 240 },
];

export const INCOME_SOURCES = [
  { id: 'maya',   name: 'Maya — salary (City Library)', amount: 4600, day: 1 },
  { id: 'daniel', name: 'Daniel — salary (Northside Clinic)', amount: 3250, day: 15 },
];

// Recurring monthly bills. `day` is the due day; `variable` bills take their
// amount from the month's generated transactions instead of this fixed figure.
export const BILLS = [
  { id: 'mortgage', name: 'Mortgage — First Community Bank', day: 1,  amount: 1850, category: 'housing', note: 'Autopay · fixed rate 5.1%' },
  { id: 'electric', name: 'Electric — City Power',           day: 12, amount: 138,  category: 'utilities', note: 'Varies with the season', variable: true },
  { id: 'internet', name: 'Internet — Fiber 500',           day: 8,  amount: 79,   category: 'utilities', note: 'Autopay' },
  { id: 'water',    name: 'Water & sewer',                  day: 15, amount: 64,   category: 'utilities', note: 'Quarterly meter read' },
  { id: 'phone',    name: 'Phones — two lines',              day: 20, amount: 112,  category: 'utilities', note: 'Autopay · unlimited' },
  { id: 'insurance',name: 'Car insurance — two cars',        day: 18, amount: 148,  category: 'transport', note: 'Paid monthly' },
  { id: 'gym',      name: 'Gym — Riverside Fitness',         day: 5,  amount: 58,   category: 'health', note: 'Family plan' },
  { id: 'stream',   name: 'Streaming — movies & music',      day: 10, amount: 34,   category: 'fun', note: 'Two services, one bundle' },
  { id: 'school',   name: 'After-school club — Sofia & Leo', day: 3,  amount: 240,  category: 'kids', note: 'Term-time only' },
  { id: 'piano',    name: 'Piano lessons — Sofia',           day: 22, amount: 120,  category: 'kids', note: 'Four lessons a month' },
];

// Savings goals. `saved` is the balance at the start of November 2026;
// November's own transfers are added by the generator.
export const GOALS = [
  { id: 'emergency', name: 'Emergency fund', target: 12000, saved: 8450, note: 'Six months of essentials — the one that comes first.' },
  { id: 'vacation',  name: 'Family trip — Oregon coast', target: 3500, saved: 2150, note: 'Next summer: a week by the sea, no flights needed.' },
  { id: 'car',       name: 'Replace the old sedan', target: 18000, saved: 6800, note: 'The 2013 Civic is on its last legs. Target: spring 2027.' },
  { id: 'renovation',name: 'Kitchen refresh', target: 9000, saved: 1200, note: 'New counters and a dishwasher that actually drains.' },
];

// --- deterministic generator -------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n) => Math.round(n * 100) / 100;

// Variable spending templates: [payee, category, base, spread, timesPerMonth, daySpread]
const SPENDING = [
  ['GreenMart', 'groceries', 96, 42, 8, null],
  ['Corner Market', 'groceries', 38, 18, 4, null],
  ['Farmers market', 'groceries', 34, 12, 2, null],
  ['Costco run', 'groceries', 148, 40, 1, null],
  ['Taqueria Luna', 'dining', 46, 18, 3, null],
  ['Pizza Friday', 'dining', 32, 8, 2, null],
  ['Noodle House', 'dining', 54, 16, 2, null],
  ['Coffee & bagels', 'dining', 14, 6, 4, null],
  ['Shell — fuel', 'transport', 52, 14, 3, null],
  ['Metro transit', 'transport', 68, 0, 1, 5],
  ['Parking downtown', 'transport', 12, 6, 3, null],
  ['City Power', 'utilities', 132, 26, 1, 12],
  ['Pharmacy', 'health', 28, 22, 2, null],
  ['Dr. Patel — checkup', 'health', 45, 0, 1, 19],
  ['Cinema night', 'fun', 38, 10, 2, null],
  ['Bookshop', 'fun', 22, 12, 2, null],
  ['Streaming top-up', 'fun', 16, 0, 1, 10],
  ['Target — clothes', 'clothing', 64, 30, 1, null],
  ['Kids shoes', 'clothing', 48, 16, 1, null],
  ['Hardware store', 'home', 42, 28, 2, null],
  ['Cleaning supplies', 'home', 26, 10, 1, null],
  ['School lunch top-up', 'kids', 60, 0, 1, 2],
  ['Art supplies — Leo', 'kids', 18, 8, 1, null],
  ['Library fines & books', 'kids', 12, 6, 1, null],
];

const ONE_OFFS = {
  '2026-09': [
    ['Bike repair — Leo', 'transport', 86, 14, 'New tire and brakes'],
    ['Dentist — Daniel', 'health', 120, 21, 'Six-month cleaning'],
  ],
  '2026-10': [
    ['Halloween costumes', 'kids', 74, 9, 'A fox and a robot'],
    ['Winter coats — both kids', 'clothing', 132, 17, 'Grew out of last year\u2019s'],
    ['Car service — Civic', 'transport', 210, 24, 'Oil, filters, brakes checked'],
  ],
  '2026-11': [
    ['Thanksgiving groceries', 'groceries', 118, 21, 'The big shop before Thursday'],
    ['Flu shots — family', 'health', 60, 7, 'At the clinic, no wait'],
    ['New winter boots — Sofia', 'clothing', 72, 15, 'Snow is coming'],
  ],
};

// Monthly transfers into savings goals: [goalId, amount, day]
const GOAL_TRANSFERS = {
  '2026-09': [['emergency', 400, 2], ['vacation', 200, 2], ['car', 350, 16]],
  '2026-10': [['emergency', 400, 2], ['vacation', 200, 2], ['car', 350, 16], ['renovation', 150, 16]],
  '2026-11': [['emergency', 400, 2], ['vacation', 200, 2], ['car', 350, 16], ['renovation', 150, 16]],
};

export function buildMonth(key) {
  const month = MONTHS.find((m) => m.key === key) ?? MONTHS[2];
  const seedBase = Number(key.replace('-', ''));
  const rand = mulberry32(seedBase * 7919 + 13);
  const txs = [];
  let n = 0;
  const id = () => `${key}-${String(++n).padStart(3, '0')}`;

  // Income
  for (const src of INCOME_SOURCES) {
    txs.push({ id: id(), date: `${key}-${String(src.day).padStart(2, '0')}`, payee: src.name, category: 'income', amount: src.amount, type: 'income', note: 'Direct deposit' });
  }
  // Fixed bills as expenses (mortgage, internet, water, phone, insurance, gym, stream, school, piano)
  for (const b of BILLS) {
    if (b.variable) continue;
    txs.push({ id: id(), date: `${key}-${String(b.day).padStart(2, '0')}`, payee: b.name, category: b.category, amount: b.amount, type: 'expense', note: b.note });
  }
  // Variable spending
  for (const [payee, cat, base, spread, times, fixedDay] of SPENDING) {
    for (let i = 0; i < times; i++) {
      const day = fixedDay ?? 1 + Math.floor(rand() * month.days);
      const amount = round2(base + (rand() * 2 - 1) * spread);
      txs.push({ id: id(), date: `${key}-${String(day).padStart(2, '0')}`, payee, category: cat, amount, type: 'expense', note: '' });
    }
  }
  // One-offs
  for (const [payee, cat, amount, day, note] of ONE_OFFS[key] ?? []) {
    txs.push({ id: id(), date: `${key}-${String(day).padStart(2, '0')}`, payee, category: cat, amount, type: 'expense', note });
  }
  // Savings transfers (counted as money set aside, not spending)
  for (const [goalId, amount, day] of GOAL_TRANSFERS[key] ?? []) {
    const goal = GOALS.find((g) => g.id === goalId);
    txs.push({ id: id(), date: `${key}-${String(day).padStart(2, '0')}`, payee: `Transfer — ${goal.name}`, category: 'savings', amount, type: 'savings', note: 'Automatic transfer on payday' });
  }

  txs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.payee.localeCompare(b.payee)));
  return { month, transactions: txs };
}

export function monthSummary(transactions) {
  const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const spent = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const saved = transactions.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0);
  const byCategory = {};
  for (const c of CATEGORIES) byCategory[c.id] = 0;
  for (const t of transactions) {
    if (t.type === 'expense' && byCategory[t.category] !== undefined) byCategory[t.category] += t.amount;
  }
  return { income: round2(income), spent: round2(spent), saved: round2(saved), left: round2(income - spent - saved), byCategory };
}

export const fmt = (n) =>
  (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmt0 = (n) =>
  (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

export const fmtDate = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1]} ${d}`;
};
