// Hearth views: each returns the HTML for one page. All figures come from the
// month's generated transactions plus the household's own edits, held in state.
import { CATEGORIES, GOALS, BILLS, fmt, fmt0, fmtDate, monthSummary } from './data.js';
import { donut } from './charts.js';

const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

// --- shared bits -------------------------------------------------------------

function budgetBars(summary, limit) {
  const rows = CATEGORIES.map((c) => ({ c, spent: summary.byCategory[c.id] || 0 }))
    .sort((a, b) => b.spent - a.spent)
    .slice(0, limit ?? CATEGORIES.length);
  return rows.map(({ c, spent }) => {
    const p = pct(spent, c.budget);
    const cls = p > 100 ? 'over' : p > 85 ? 'warn' : '';
    const left = c.budget - spent;
    return `<div class="bar-row">
      <div class="cat">${esc(c.name)}<small>${p}% of budget</small></div>
      <div class="bar"><i class="${cls}" style="width:${Math.min(100, p)}%"></i></div>
      <div class="amt"><b>${fmt0(spent)}</b> / ${fmt0(c.budget)}<br><span class="${left < 0 ? 'neg' : 'pos'}">${left < 0 ? fmt0(left) + ' over' : fmt0(left) + ' left'}</span></div>
    </div>`;
  }).join('');
}

function txRow(t) {
  const cat = t.category === 'income' ? { name: 'Income', color: '#1d5c3f' }
    : t.category === 'savings' ? { name: 'Savings', color: '#c77f1a' }
    : catById[t.category] ?? { name: t.category, color: '#8a8175' };
  const sign = t.type === 'income' ? '+' : '−';
  const cls = t.type === 'income' ? 'pos' : t.type === 'savings' ? '' : 'neg';
  return `<tr>
    <td class="hide-phone">${fmtDate(t.date)}</td>
    <td><span class="payee">${esc(t.payee)}</span>${t.note ? `<br><span class="note">${esc(t.note)}</span>` : ''}</td>
    <td class="hide-phone"><span class="cat-dot" style="background:${cat.color}"></span>${esc(cat.name)}</td>
    <td class="num money ${cls}">${sign}${fmt(t.amount)}</td>
  </tr>`;
}

function txTable(txs, emptyText) {
  if (!txs.length) return `<p class="empty">${esc(emptyText)}</p>`;
  return `<table>
    <thead><tr><th class="hide-phone">Date</th><th>What</th><th class="hide-phone">Category</th><th class="num">Amount</th></tr></thead>
    <tbody>${txs.map(txRow).join('')}</tbody>
  </table>`;
}

// --- dashboard ---------------------------------------------------------------

export function dashboardView(ctx) {
  const { month, txs, summary, bills, goals, months } = ctx;
  const slices = CATEGORIES
    .map((c) => ({ name: c.name, color: c.color, value: Math.round((summary.byCategory[c.id] || 0) * 100) / 100 }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const top = slices.slice(0, 6);
  const legend = slices.map((s) => `<li><span class="sw" style="background:${s.color}"></span>${esc(s.name)}<span class="pct">${pct(s.value, summary.spent)}%</span><span class="amt">${fmt0(s.value)}</span></li>`).join('');
  const recent = [...txs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const upcoming = bills.filter((b) => !b.paid).slice(0, 3);
  const headline = {
    '2026-09': 'September came in under plan.',
    '2026-10': 'October stayed inside the plan.',
    '2026-11': 'November is on track.',
  }[month.key] ?? 'This month is on track.';
  const nextMonth = { '2026-09': 'Oct', '2026-10': 'Nov', '2026-11': 'Dec' }[month.key] ?? 'next month';
  const dueCount = bills.filter((b) => !b.paid).length;
  const paidBills = bills.filter((b) => b.paid);
  const paidTotal = paidBills.reduce((s, b) => s + b.amount, 0);
  const billsCard = upcoming.length
    ? `${upcoming.map((b) => `<div class="bill-row" style="grid-template-columns:1fr auto">
        <div><div class="name">${esc(b.name)}</div><div class="meta">Due ${esc(month.short)} ${b.day} · ${esc(b.note)}</div></div>
        <div class="money"><b>${fmt0(b.amount)}</b><br><span class="pill amber">due ${esc(month.short)} ${b.day}</span></div>
      </div>`).join('')}`
    : `<p class="sub" style="margin-bottom:10px">Every bill is paid — <strong>${fmt0(paidTotal)} across ${paidBills.length} bills</strong>. Nothing is late, nothing is missed.</p>` +
      paidBills.slice().sort((a, b) => b.amount - a.amount).slice(0, 3).map((b) => `<div class="bill-row" style="grid-template-columns:1fr auto">
        <div><div class="name">${esc(b.name)}</div><div class="meta">Due ${esc(month.short)} ${b.day} · ${esc(b.note)}</div></div>
        <div class="money"><b>${fmt0(b.amount)}</b><br><span class="pill green">paid ✓</span></div>
      </div>`).join('') +
      `<p style="margin:14px 0 0">Next up: <strong>Mortgage, ${nextMonth} 1 — $1,850</strong> (autopay).</p>`;
  const dueSoon = bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);
  const goalRows = goals.slice(0, 3).map((g) => {
    const p = pct(g.saved, g.target);
    return `<div class="bar-row">
      <div class="cat">${esc(g.name)}<small>${p}% funded</small></div>
      <div class="bar"><i style="width:${Math.min(100, p)}%"></i></div>
      <div class="amt"><b>${fmt0(g.saved)}</b> / ${fmt0(g.target)}</div>
    </div>`;
  }).join('');
  const trend = months.map((m) => {
    const max = Math.max(...months.map((x) => Math.max(x.summary.income, x.summary.spent)), 1);
    const ih = Math.round((m.summary.income / max) * 118);
    const oh = Math.round((m.summary.spent / max) * 118);
    return `<div class="trend-col">
      <div class="trend-bars"><i class="in" style="height:${ih}px" title="Income ${fmt0(m.summary.income)}"></i><i class="out" style="height:${oh}px" title="Spent ${fmt0(m.summary.spent)}"></i></div>
      <div class="m">${m.month.short}</div>
      <div class="v">in ${fmt0(m.summary.income)} · out ${fmt0(m.summary.spent)}</div>
    </div>`;
  }).join('');

  return `
  <div class="page-head">
    <div class="kicker">The Rivera household · ${esc(month.label)}</div>
    <h1>${headline}</h1>
    <p><strong>${fmt0(summary.left)} is still unspent</strong> after ${fmt0(summary.spent)} of spending and ${fmt0(summary.saved)} moved to savings, from ${fmt0(summary.income)} that came in. ${dueCount === 0 ? 'Every bill this month is paid.' : dueCount === 1 ? 'One bill is still due before the month ends.' : `${dueCount} bills are still due before the month ends.`}</p>
  </div>

  <div class="stats">
    <div class="stat"><div class="label">Money in</div><div class="value">${fmt0(summary.income)}</div><div class="note">Two salaries, paid on the 1st &amp; 15th</div></div>
    <div class="stat"><div class="label">Money out</div><div class="value">${fmt0(summary.spent)}</div><div class="note">${txs.filter((t) => t.type === 'expense').length} purchases &amp; bills</div></div>
    <div class="stat accent"><div class="label">Left to spend</div><div class="value">${fmt0(summary.left)}</div><div class="note">${pct(summary.left, summary.income)}% of income still free</div></div>
    <div class="stat"><div class="label">Moved to savings</div><div class="value">${fmt0(summary.saved)}</div><div class="note">${pct(summary.saved, summary.income)}% savings rate this month</div></div>
  </div>

  <div class="grid grid-main">
    <section class="card">
      <h2>Where the money went</h2>
      <p class="sub">Spending by category, <strong>${esc(month.label)}</strong>. Housing is the big fixed slice; groceries are the big flexible one.</p>
      <div class="split">
        <div class="donut-wrap">${donut(top, 'spent in ' + month.short, fmt0(summary.spent))}</div>
        <ul class="legend">${legend}</ul>
      </div>
    </section>

    <section class="card">
      <h2>${upcoming.length ? 'Bills still due' : 'Bills — all paid'}</h2>
      ${upcoming.length ? `<p class="sub"><strong>${fmt0(dueSoon)} due</strong> before ${esc(month.label)} ends.</p>` : ''}
      ${billsCard}
      <p style="margin:14px 0 0"><a href="#/bills">See all bills &rarr;</a></p>
    </section>
  </div>

  <div class="grid grid-main mt">
    <section class="card">
      <h2>Budgets at a glance</h2>
      <p class="sub">The five biggest categories against what the household planned to spend.</p>
      ${budgetBars(summary, 5)}
      <p style="margin:14px 0 0"><a href="#/budgets">Adjust a budget &rarr;</a></p>
    </section>

    <section class="card">
      <h2>Savings goals</h2>
      <p class="sub">What the household is setting aside for, and how close each one is.</p>
      ${goalRows}
      <p style="margin:14px 0 0"><a href="#/goals">Add to a goal &rarr;</a></p>
    </section>
  </div>

  <div class="grid grid-main mt">
    <section class="card">
      <h2>Recent spending</h2>
      <p class="sub">The latest money out, newest first.</p>
      ${txTable(recent, 'Nothing spent yet this month.')}
      <p style="margin:14px 0 0"><a href="#/transactions">All transactions &rarr;</a></p>
    </section>

    <section class="card">
      <h2>Three months, side by side</h2>
      <p class="sub">Income against spending, September to November. October ran hottest — Halloween, winter coats and a car service. November settled back down.</p>
      <div class="trend">${trend}</div>
      <div class="trend-key"><span class="k-in">Money in</span><span class="k-out">Money out</span></div>
    </section>
  </div>`;
}

// --- transactions ------------------------------------------------------------

export function transactionsView(ctx) {
  const { month, txs, summary, filter } = ctx;
  const catOptions = CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const seg = (key, label) => `<button type="button" data-type="${key}" class="${filter.type === key ? 'on' : ''}">${label}</button>`;
  return `
  <div class="page-head">
    <div class="kicker">Every dollar, in writing</div>
    <h1>Transactions</h1>
    <p>${txs.length} entries in ${esc(month.label)} — <strong>${fmt0(summary.income)} in</strong>, <strong>${fmt0(summary.spent)} out</strong>, <strong>${fmt0(summary.saved)} to savings</strong>. Add a purchase the moment it happens and the totals update everywhere.</p>
  </div>

  <section class="card">
    <h2>Add a transaction</h2>
    <p class="sub">It lands in this month's list and in every total on the site.</p>
    <form id="add-form" class="form-grid">
      <div class="field"><label for="f-date">Date</label><input id="f-date" type="date" value="${month.key}-26" min="${month.key}-01" max="${month.key}-${month.days}" required></div>
      <div class="field"><label for="f-payee">What was it?</label><input id="f-payee" type="text" placeholder="e.g. GreenMart" maxlength="60" required></div>
      <div class="field"><label for="f-cat">Category</label><select id="f-cat">${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="income">Income</option><option value="savings">Savings transfer</option></select></div>
      <div class="field"><label for="f-amount">Amount ($)</label><input id="f-amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
      <div><button class="btn" type="submit">Add it</button></div>
    </form>
    <p class="hint" id="add-hint">Tip: try adding a $24.50 GreenMart shop — watch Groceries move on the Budgets page.</p>
  </section>

  <section class="card mt">
    <div class="toolbar">
      <div class="seg" role="group" aria-label="Type">${seg('all', 'All')}${seg('expense', 'Spending')}${seg('income', 'Income')}${seg('savings', 'Savings')}</div>
      <div class="field"><label for="tx-filter-cat">Category</label><select id="tx-filter-cat"><option value="">All categories</option>${catOptions}<option value="income">Income</option><option value="savings">Savings</option></select></div>
      <div class="field grow"><label for="tx-search">Search</label><input id="tx-search" type="search" placeholder="Search a shop or a note…" value="${esc(filter.q)}"></div>
    </div>
    <p class="sub" id="tx-count"></p>
    <div id="tx-list"></div>
  </section>`;
}

// --- budgets -----------------------------------------------------------------

export function budgetsView(ctx) {
  const { month, summary, budgets } = ctx;
  const totalBudget = CATEGORIES.reduce((s, c) => s + budgets[c.id], 0);
  const totalSpent = summary.spent;
  const cards = CATEGORIES.map((c) => {
    const spent = summary.byCategory[c.id] || 0;
    const budget = budgets[c.id];
    const p = pct(spent, budget);
    const left = budget - spent;
    const cls = p > 100 ? 'over' : p > 85 ? 'warn' : '';
    const verdict = p > 100 ? `<span class="pill red">over by ${fmt0(-left)}</span>`
      : p > 85 ? `<span class="pill amber">nearly there</span>`
      : `<span class="pill green">${fmt0(left)} left</span>`;
    return `<div class="card">
      <div class="goal-head"><span class="name"><span class="cat-dot" style="background:${c.color}"></span>${esc(c.name)}</span><span class="amt"><b>${fmt0(spent)}</b> of ${fmt0(budget)}</span></div>
      <div class="bar" style="margin:12px 0 8px"><i class="${cls}" style="width:${Math.min(100, p)}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:14px;color:var(--ink-soft)">${p}% used · ${verdict}</span>
        <span class="add-funds"><input type="number" min="0" step="10" value="${budget}" data-budget="${c.id}" aria-label="Monthly budget for ${esc(c.name)}"><button class="btn ghost small" type="button" data-save-budget="${c.id}">Set budget</button></span>
      </div>
    </div>`;
  }).join('');
  return `
  <div class="page-head">
    <div class="kicker">Plan first, spend second</div>
    <h1>Budgets</h1>
    <p>The household plans <strong>${fmt0(totalBudget)} a month</strong> across ten categories and has spent <strong>${fmt0(totalSpent)}</strong> so far in ${esc(month.label)} — <strong>${fmt0(totalBudget - totalSpent)}</strong> still inside the plan. Change any number and the plan updates.</p>
  </div>
  <div class="callout"><p><b>How the Riveras set these:</b> fixed costs (housing, bills) first, then groceries and transport from the last three months' average, then a firm cap on the flexible stuff — dining out and entertainment. What is left over on the 1st goes straight to the emergency fund.</p></div>
  <div class="grid grid-2 mt">${cards}</div>`;
}

// --- bills -------------------------------------------------------------------

export function billsView(ctx) {
  const { month, bills } = ctx;
  const paid = bills.filter((b) => b.paid);
  const due = bills.filter((b) => !b.paid);
  const paidTotal = paid.reduce((s, b) => s + b.amount, 0);
  const dueTotal = due.reduce((s, b) => s + b.amount, 0);
  const rows = [...due, ...paid].map((b) => `<div class="bill-row">
    <div><div class="name">${esc(b.name)}</div><div class="meta">Due ${esc(month.short)} ${b.day} · ${esc(b.note)}</div></div>
    <div class="money"><b>${fmt0(b.amount)}</b></div>
    <div>${b.paid ? '<span class="pill green">paid</span>' : `<span class="pill amber">due ${esc(month.short)} ${b.day}</span>`}</div>
    <div><button class="btn ${b.paid ? 'ghost' : ''} small" type="button" data-bill="${b.id}">${b.paid ? 'Mark unpaid' : 'Mark paid'}</button></div>
  </div>`).join('');
  return `
  <div class="page-head">
    <div class="kicker">Nothing slips past</div>
    <h1>Bills</h1>
    <p>Every recurring bill in one place. <strong>${fmt0(paidTotal)} already paid</strong> in ${esc(month.label)}, <strong>${fmt0(dueTotal)} still due</strong> across ${bills.length} bills. Mark one paid and the dashboard counts it.</p>
  </div>
  <section class="card">
    <h2>${esc(month.label)} bills</h2>
    <p class="sub">Due soonest first. Autopay covers the mortgage, internet and phones; the rest are paid by hand before their day.</p>
    ${rows}
  </section>`;
}

// --- goals -------------------------------------------------------------------

export function goalsView(ctx) {
  const { goals } = ctx;
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const cards = goals.map((g) => {
    const p = pct(g.saved, g.target);
    const left = g.target - g.saved;
    return `<div class="card">
      <div class="goal-head"><span class="name">${esc(g.name)}</span><span class="amt"><b>${fmt0(g.saved)}</b> of ${fmt0(g.target)}</span></div>
      <p class="sub" style="margin:6px 0 0">${esc(g.note)}</p>
      <div class="bar" style="margin:12px 0 8px"><i style="width:${Math.min(100, p)}%"></i></div>
      <div class="goal-foot">
        <span class="left">${p}% there · ${fmt0(left)} to go</span>
        <span class="add-funds"><input type="number" min="1" step="10" placeholder="$" data-goal-amount="${g.id}" aria-label="Amount to add to ${esc(g.name)}"><button class="btn small" type="button" data-goal-add="${g.id}">Add funds</button></span>
      </div>
    </div>`;
  }).join('');
  return `
  <div class="page-head">
    <div class="kicker">Saving with a reason</div>
    <h1>Goals</h1>
    <p><strong>${fmt0(totalSaved)} saved</strong> toward <strong>${fmt0(totalTarget)}</strong> across four goals — ${pct(totalSaved, totalTarget)}% of the way there. Every payday moves money here automatically; top-ups land on top.</p>
  </div>
  <div class="grid grid-2">${cards}</div>
  <section class="card mt">
    <h2>Start a new goal</h2>
    <p class="sub">A goal with a number and a date beats a vague wish. This one joins the list above.</p>
    <form id="goal-form" class="form-grid" style="grid-template-columns:2fr 1fr 1fr">
      <div class="field"><label for="g-name">What are you saving for?</label><input id="g-name" type="text" placeholder="e.g. New washing machine" maxlength="60" required></div>
      <div class="field"><label for="g-target">Target ($)</label><input id="g-target" type="number" min="1" step="1" placeholder="1000" required></div>
      <div><button class="btn" type="submit">Create goal</button></div>
    </form>
  </section>`;
}

export { monthSummary };
