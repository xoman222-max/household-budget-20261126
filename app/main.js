// Hearth: state, routing and every control on the site.
// Data lives in data.js; the household's own edits are kept in memory and,
// where the browser allows it, in localStorage under one key.
import {
  MONTHS, CATEGORIES, GOALS, BILLS,
  buildMonth, monthSummary, fmt, fmt0, fmtDate,
} from './data.js';
import { dashboardView, transactionsView, budgetsView, billsView, goalsView } from './views.js';

const TODAY = { month: '2026-11', day: 26 }; // the household's "today"
const LS_KEY = 'hearth-rivera-v1';

const state = {
  monthKey: '2026-11',
  extraTxs: {},        // monthKey -> [tx]
  paidOverrides: {},   // `${monthKey}:${billId}` -> boolean
  budgetOverrides: {}, // categoryId -> number
  goalExtra: {},       // goalId -> added dollars
  customGoals: [],     // {id, name, target, saved}
  filter: { type: 'all', cat: '', q: '' },
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    Object.assign(state, {
      extraTxs: s.extraTxs ?? {},
      paidOverrides: s.paidOverrides ?? {},
      budgetOverrides: s.budgetOverrides ?? {},
      goalExtra: s.goalExtra ?? {},
      customGoals: s.customGoals ?? [],
    });
  } catch { /* private mode or blocked storage: in-memory only */ }
}
function save() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      extraTxs: state.extraTxs,
      paidOverrides: state.paidOverrides,
      budgetOverrides: state.budgetOverrides,
      goalExtra: state.goalExtra,
      customGoals: state.customGoals,
    }));
  } catch { /* ignore */ }
}
loadSaved();

// --- derived month data ------------------------------------------------------

function monthData(key) {
  const base = buildMonth(key);
  const extra = state.extraTxs[key] ?? [];
  const txs = [...base.transactions, ...extra].sort((a, b) =>
    (a.date < b.date ? -1 : a.date > b.date ? 1 : a.payee.localeCompare(b.payee)));
  return { month: base.month, txs, summary: monthSummary(txs) };
}

function allMonths() {
  return MONTHS.map((m) => {
    const d = monthData(m.key);
    return { month: d.month, summary: d.summary };
  });
}

function billStates(key) {
  const { txs } = monthData(key);
  const electric = txs.find((t) => t.payee === 'City Power' && t.type === 'expense');
  return BILLS.map((b) => {
    const override = state.paidOverrides[`${key}:${b.id}`];
    // A bill counts as paid once its due day has passed in a month that is over,
    // or in the current month once its due day has passed.
    const paid = override ?? (key < TODAY.month ? true : key === TODAY.month ? b.day <= TODAY.day : false);
    const amount = b.variable && electric ? electric.amount : b.amount;
    return { ...b, amount, paid };
  }).sort((a, b) => (a.paid === b.paid ? a.day - b.day : a.paid ? 1 : -1));
}

function goalStates(key) {
  const { txs } = monthData(key);
  const goals = GOALS.map((g) => {
    const thisMonth = txs
      .filter((t) => t.type === 'savings' && t.payee === `Transfer — ${g.name}`)
      .reduce((s, t) => s + t.amount, 0);
    // `saved` is the balance at the start of November; earlier months show less.
    const back = key === '2026-09' ? 2100 : key === '2026-10' ? 1050 : 0;
    return { ...g, saved: g.saved - back + thisMonth + (state.goalExtra[g.id] ?? 0) };
  });
  for (const g of state.customGoals) goals.push({ ...g, saved: g.saved + (state.goalExtra[g.id] ?? 0) });
  return goals;
}

function budgets() {
  const out = {};
  for (const c of CATEGORIES) out[c.id] = state.budgetOverrides[c.id] ?? c.budget;
  return out;
}

// --- routing -----------------------------------------------------------------

const viewEl = document.getElementById('view');
const monthLabel = document.getElementById('month-label');
const prevBtn = document.getElementById('month-prev');
const nextBtn = document.getElementById('month-next');

function route() {
  const hash = location.hash.replace(/^#\/?/, '') || '';
  const name = ['transactions', 'budgets', 'bills', 'goals'].includes(hash) ? hash : 'dashboard';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === name);
  });
  const data = monthData(state.monthKey);
  const ctx = {
    ...data,
    bills: billStates(state.monthKey),
    goals: goalStates(state.monthKey),
    budgets: budgets(),
    months: allMonths(),
    filter: state.filter,
  };
  viewEl.innerHTML =
    name === 'transactions' ? transactionsView(ctx)
    : name === 'budgets' ? budgetsView(ctx)
    : name === 'bills' ? billsView(ctx)
    : name === 'goals' ? goalsView(ctx)
    : dashboardView(ctx);
  if (name === 'transactions') renderTxList();
  updateMonthSwitch();
  window.scrollTo(0, 0);
}

function updateMonthSwitch() {
  const idx = MONTHS.findIndex((m) => m.key === state.monthKey);
  monthLabel.textContent = MONTHS[idx].label;
  prevBtn.disabled = idx <= 0;
  nextBtn.disabled = idx >= MONTHS.length - 1;
}

function setMonth(delta) {
  const idx = MONTHS.findIndex((m) => m.key === state.monthKey);
  const next = MONTHS[idx + delta];
  if (next) { state.monthKey = next.key; route(); }
}

// --- transactions list + filters ---------------------------------------------

function filteredTxs() {
  const { txs } = monthData(state.monthKey);
  const { type, cat, q } = state.filter;
  const needle = q.trim().toLowerCase();
  return txs.filter((t) => {
    if (type !== 'all' && t.type !== type) return false;
    if (cat && t.category !== cat) return false;
    if (needle && !(t.payee.toLowerCase().includes(needle) || (t.note || '').toLowerCase().includes(needle))) return false;
    return true;
  }).sort((a, b) => (a.date < b.date ? 1 : -1));
}

function renderTxList() {
  const list = document.getElementById('tx-list');
  const count = document.getElementById('tx-count');
  if (!list) return;
  const txs = filteredTxs();
  const total = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  count.innerHTML = txs.length
    ? `<strong>${txs.length} matching</strong> · ${fmt0(total)} of spending in this view`
    : 'No transactions match — loosen a filter.';
  if (!txs.length) { list.innerHTML = '<p class="empty">Nothing matches those filters yet.</p>'; return; }
  const rows = txs.map((t) => {
    const cat = t.category === 'income' ? { name: 'Income', color: '#1d5c3f' }
      : t.category === 'savings' ? { name: 'Savings', color: '#c77f1a' }
      : (CATEGORIES.find((c) => c.id === t.category) ?? { name: t.category, color: '#8a8175' });
    const sign = t.type === 'income' ? '+' : '−';
    const cls = t.type === 'income' ? 'pos' : t.type === 'savings' ? '' : 'neg';
    return `<tr><td class="hide-phone">${fmtDate(t.date)}</td>
      <td><span class="payee">${t.payee}</span>${t.note ? `<br><span class="note">${t.note}</span>` : ''}</td>
      <td class="hide-phone"><span class="cat-dot" style="background:${cat.color}"></span>${cat.name}</td>
      <td class="num money ${cls}">${sign}${fmt(t.amount)}</td></tr>`;
  }).join('');
  list.innerHTML = `<table><thead><tr><th class="hide-phone">Date</th><th>What</th><th class="hide-phone">Category</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>`;
}

// --- events (delegated, so re-renders keep working) --------------------------

document.addEventListener('click', (e) => {
  const segBtn = e.target.closest('.seg button');
  if (segBtn) { state.filter.type = segBtn.dataset.type; route(); return; }
  const billBtn = e.target.closest('[data-bill]');
  if (billBtn) {
    const key = `${state.monthKey}:${billBtn.dataset.bill}`;
    const current = billStates(state.monthKey).find((b) => b.id === billBtn.dataset.bill);
    state.paidOverrides[key] = !(current?.paid ?? false);
    save(); route(); return;
  }
  const saveBudget = e.target.closest('[data-save-budget]');
  if (saveBudget) {
    const cat = saveBudget.dataset.saveBudget;
    const input = document.querySelector(`[data-budget="${cat}"]`);
    const value = Math.max(0, Math.round(Number(input?.value) || 0));
    if (value > 0) { state.budgetOverrides[cat] = value; save(); route(); }
    return;
  }
  const addGoal = e.target.closest('[data-goal-add]');
  if (addGoal) {
    const id = addGoal.dataset.goalAdd;
    const input = document.querySelector(`[data-goal-amount="${id}"]`);
    const value = Math.round(Number(input?.value) || 0);
    if (value > 0) { state.goalExtra[id] = (state.goalExtra[id] ?? 0) + value; save(); route(); }
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'tx-filter-cat') { state.filter.cat = e.target.value; renderTxList(); }
  if (e.target.id === 'tx-search') { state.filter.q = e.target.value; renderTxList(); }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'add-form') {
    e.preventDefault();
    const date = document.getElementById('f-date').value;
    const payee = document.getElementById('f-payee').value.trim();
    const cat = document.getElementById('f-cat').value;
    const amount = Math.round(Number(document.getElementById('f-amount').value) * 100) / 100;
    if (!date || !payee || !(amount > 0)) return;
    const type = cat === 'income' ? 'income' : cat === 'savings' ? 'savings' : 'expense';
    const list = state.extraTxs[state.monthKey] ?? (state.extraTxs[state.monthKey] = []);
    list.push({ id: `user-${Date.now()}`, date, payee, category: cat, amount, type, note: 'Added by hand' });
    save();
    e.target.reset();
    document.getElementById('f-date').value = `${state.monthKey}-26`;
    route();
    document.getElementById('add-hint').textContent = `Added — ${payee} (${fmt(amount)}) is now in ${MONTHS.find((m) => m.key === state.monthKey).label}.`;
  }
  if (e.target.id === 'goal-form') {
    e.preventDefault();
    const name = document.getElementById('g-name').value.trim();
    const target = Math.round(Number(document.getElementById('g-target').value) || 0);
    if (!name || !(target > 0)) return;
    state.customGoals.push({ id: `custom-${Date.now()}`, name, target, saved: 0, note: 'Started today — first deposit still to come.' });
    save(); route();
  }
});

prevBtn.addEventListener('click', () => setMonth(-1));
nextBtn.addEventListener('click', () => setMonth(1));
window.addEventListener('hashchange', route);
route();
