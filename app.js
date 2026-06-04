const storageKey = "school-budget-dashboard-v2";

function makeBudget(name, amount, purpose, keywords) {
  return {
    id: crypto.randomUUID(),
    code: "",
    name,
    amount,
    purpose,
    keywords
  };
}

function makeSubproject(name, budgets = []) {
  return {
    id: crypto.randomUUID(),
    name,
    budgets
  };
}

function makeProject(name, subprojects = []) {
  return {
    id: crypto.randomUUID(),
    name,
    subprojects
  };
}

const defaultState = {
  projects: [
    makeProject("114學年度 AI 推動計畫", [
      makeSubproject("教師研習子計畫", [
        makeBudget("膳費", 15000, "會議餐盒、工作坊餐食", ["餐盒", "便當", "午餐", "膳費", "餐食"]),
        makeBudget("講師鐘點費", 24000, "外聘講師授課與研習分享", ["講師", "鐘點", "授課", "演講", "分享"]),
        makeBudget("印刷費", 8000, "教材、手冊、海報輸出", ["印刷", "講義", "海報", "教材", "輸出"])
      ]),
      makeSubproject("學生課程子計畫", [
        makeBudget("材料費", 12000, "實作材料與教具", ["材料", "耗材", "教具", "實作"]),
        makeBudget("設備維護費", 10000, "器材更新與維護", ["設備", "維護", "零件", "修繕"])
      ])
    ])
  ],
  expenses: [],
  view: {
    projectId: "",
    subprojectId: ""
  }
};

const els = {
  budgetForm: document.querySelector("#budget-form"),
  budgetImportForm: document.querySelector("#budget-import-form"),
  expenseForm: document.querySelector("#expense-form"),
  projectForm: document.querySelector("#project-form"),
  subprojectForm: document.querySelector("#subproject-form"),
  projectSelect: document.querySelector("#project-select"),
  subprojectSelect: document.querySelector("#subproject-select"),
  tabButtons: document.querySelectorAll(".tab-button"),
  tabPanels: document.querySelectorAll(".tab-panel"),
  budgetTableBody: document.querySelector("#budget-table-body"),
  expenseTableBody: document.querySelector("#expense-table-body"),
  summaryTableBody: document.querySelector("#summary-table-body"),
  summaryCards: document.querySelector("#summary-cards"),
  parseResult: document.querySelector("#parse-result"),
  executionRate: document.querySelector("#execution-rate"),
  executionBar: document.querySelector("#execution-bar"),
  executionRing: document.querySelector("#execution-ring"),
  statusChart: document.querySelector("#status-chart"),
  categoryChart: document.querySelector("#category-chart")
};

let state = loadState();
let pendingExpense = null;

ensureActiveSelection();
render();

els.tabButtons.forEach((button) => {
  button.addEventListener("click", () => switchTab(button.dataset.tab));
});

els.projectSelect.addEventListener("change", (event) => {
  state.view.projectId = event.target.value;
  state.view.subprojectId = currentProject()?.subprojects[0]?.id ?? "";
  pendingExpense = null;
  persist();
  render();
});

els.subprojectSelect.addEventListener("change", (event) => {
  state.view.subprojectId = event.target.value;
  pendingExpense = null;
  persist();
  render();
});

els.projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = formData.get("projectName").toString().trim();
  if (!name) {
    return;
  }

  const project = makeProject(name, [makeSubproject("主子計畫", [])]);
  state.projects.push(project);
  state.view.projectId = project.id;
  state.view.subprojectId = project.subprojects[0].id;
  persist();
  event.currentTarget.reset();
  render();
});

els.subprojectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = formData.get("subprojectName").toString().trim();
  const project = currentProject();
  if (!name || !project) {
    return;
  }

  const subproject = makeSubproject(name, []);
  project.subprojects.push(subproject);
  state.view.subprojectId = subproject.id;
  persist();
  event.currentTarget.reset();
  render();
});

els.budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const subproject = currentSubproject();
  if (!subproject) {
    return;
  }

  const formData = new FormData(event.currentTarget);
  subproject.budgets.push({
    id: crypto.randomUUID(),
    code: formData.get("code").toString().trim(),
    name: formData.get("name").toString().trim(),
    amount: Number(formData.get("amount")),
    purpose: formData.get("purpose").toString().trim(),
    keywords: splitKeywords(formData.get("keywords").toString())
  });

  persist();
  event.currentTarget.reset();
  render();
});

els.budgetImportForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const subproject = currentSubproject();
  if (!subproject) {
    return;
  }

  const rawText = new FormData(event.currentTarget).get("importText").toString().trim();
  const importedBudgets = parseBudgetImport(rawText);
  if (!importedBudgets.length) {
    return;
  }

  subproject.budgets.push(...importedBudgets);
  persist();
  event.currentTarget.reset();
  render();
});

els.expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const note = new FormData(event.currentTarget).get("note").toString().trim();
  const parsed = parseExpenseText(note, currentBudgets());
  pendingExpense = { note, parsed };
  renderParseResult(parsed, false, note);
});

document.addEventListener("click", (event) => {
  const action = event.target.dataset.action;
  const id = event.target.dataset.id;

  if (action === "delete-budget") {
    const subproject = currentSubproject();
    if (!subproject) {
      return;
    }
    subproject.budgets = subproject.budgets.filter((budget) => budget.id !== id);
    state.expenses = state.expenses.filter((expense) => expense.categoryId !== id);
    persist();
    render();
  }

  if (action === "delete-expense") {
    state.expenses = state.expenses.filter((expense) => expense.id !== id);
    persist();
    render();
  }

  if (action === "confirm-expense" && pendingExpense) {
    const { parsed } = pendingExpense;
    const sourceNote = document.querySelector("#parsed-note")?.value?.trim() || pendingExpense.note;
    const edited = collectParsedFormValue(parsed);
    const expense = {
      id: crypto.randomUUID(),
      projectId: state.view.projectId,
      subprojectId: state.view.subprojectId,
      projectName: currentProject()?.name || "",
      subprojectName: currentSubproject()?.name || "",
      date: edited.date,
      categoryId: edited.categoryId,
      categoryName: edited.categoryName,
      amount: edited.amount,
      summary: edited.summary,
      note: sourceNote
    };

    state.expenses.unshift(expense);
    persist();
    pendingExpense = null;
    els.expenseForm.reset();
    renderParseResult(edited, true);
    render();
  }

  if (action === "cancel-expense") {
    pendingExpense = null;
    clearParseResult();
  }

  if (action === "reparse-expense" && pendingExpense) {
    const revisedNote = document.querySelector("#parsed-note")?.value?.trim() || pendingExpense.note;
    const reparsed = parseExpenseText(revisedNote, currentBudgets());
    pendingExpense = { note: revisedNote, parsed: reparsed };
    renderParseResult(reparsed, false, revisedNote);
  }
});

function loadState() {
  const raw = localStorage.getItem(storageKey) || localStorage.getItem("school-budget-dashboard-v1");
  if (!raw) {
    return structuredClone(defaultState);
  }

  try {
    return migrateState(JSON.parse(raw));
  } catch {
    return structuredClone(defaultState);
  }
}

function migrateState(parsed) {
  if (Array.isArray(parsed.projects)) {
    return {
      projects: parsed.projects,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      view: parsed.view || { projectId: "", subprojectId: "" }
    };
  }

  const legacyBudgets = Array.isArray(parsed.budgets) ? parsed.budgets : structuredClone(defaultState.projects[0].subprojects[0].budgets);
  const project = makeProject("既有計畫", [makeSubproject("既有子計畫", legacyBudgets)]);
  const subprojectId = project.subprojects[0].id;
  const migratedExpenses = Array.isArray(parsed.expenses)
    ? parsed.expenses.map((expense) => ({
        ...expense,
        projectId: project.id,
        subprojectId,
        projectName: project.name,
        subprojectName: project.subprojects[0].name
      }))
    : [];

  return {
    projects: [project],
    expenses: migratedExpenses,
    view: { projectId: project.id, subprojectId }
  };
}

function persist() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function ensureActiveSelection() {
  if (!state.projects.length) {
    state.projects = structuredClone(defaultState.projects);
  }

  if (!state.view.projectId || !state.projects.some((project) => project.id === state.view.projectId)) {
    state.view.projectId = state.projects[0]?.id ?? "";
  }

  const project = currentProject();
  if (!project?.subprojects.length) {
    project?.subprojects.push(makeSubproject("主子計畫", []));
  }

  if (!state.view.subprojectId || !project?.subprojects.some((subproject) => subproject.id === state.view.subprojectId)) {
    state.view.subprojectId = project?.subprojects[0]?.id ?? "";
  }
}

function currentProject() {
  return state.projects.find((project) => project.id === state.view.projectId) ?? null;
}

function currentSubproject() {
  return currentProject()?.subprojects.find((subproject) => subproject.id === state.view.subprojectId) ?? null;
}

function currentBudgets() {
  return currentSubproject()?.budgets ?? [];
}

function currentExpenses() {
  return state.expenses.filter((expense) => expense.projectId === state.view.projectId && expense.subprojectId === state.view.subprojectId);
}

function splitKeywords(text) {
  return text.split(/[,\u3001，\s]+/).map((item) => item.trim()).filter(Boolean);
}

function parseBudgetImport(rawText) {
  const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) {
    return [];
  }

  return lines
    .map((line, index) => parseBudgetLine(line, index === 0))
    .filter(Boolean);
}

function parseBudgetLine(line, isFirstLine) {
  const delimiter = line.includes("\t") ? "\t" : ",";
  const cells = line.split(delimiter).map((cell) => cell.trim());
  if (cells.length < 3) {
    return null;
  }

  const [code, name, amountRaw, purpose = ""] = cells;
  if (isFirstLine && looksLikeBudgetHeader(cells)) {
    return null;
  }

  const amount = parseImportedAmount(amountRaw);
  if (!name || Number.isNaN(amount)) {
    return null;
  }

  return {
    id: crypto.randomUUID(),
    code,
    name,
    amount,
    purpose,
    keywords: splitKeywords(`${name} ${purpose}`)
  };
}

function looksLikeBudgetHeader(cells) {
  const header = cells.join("|");
  return /編號|科目|名稱|額度|用途/.test(header);
}

function parseImportedAmount(value) {
  const cleaned = value.replace(/[^\d.-]/g, "");
  return Number(cleaned);
}

function parseExpenseText(note, budgets) {
  const date = extractDate(note);
  const amount = extractAmount(note);
  const summary = buildSummary(note);
  const matchedBudget = matchBudget(note, budgets);

  return {
    date,
    amount,
    summary,
    categoryId: matchedBudget?.id ?? "",
    categoryName: matchedBudget?.name ?? "未分類",
    reason: matchedBudget?.reason ?? "未找到對應關鍵字，建議人工確認。"
  };
}

function extractDate(text) {
  const dateMatch = text.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!dateMatch) {
    return new Date().toISOString().slice(0, 10);
  }

  const [, year, month, day] = dateMatch;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function extractAmount(text) {
  const totalMatch = text.match(/(?:共計|總計|合計|金額|支出|共)(\d[\d,]*)元/);
  if (totalMatch) {
    return normalizeNumber(totalMatch[1]);
  }

  const quantityPriceMatch = text.match(/(\d+)\s*(?:份|個|位|張|本|堂|小時).{0,20}?每(?:份|個|位|張|本|堂)?\D{0,4}(\d[\d,]*)元/);
  if (quantityPriceMatch) {
    return Number(quantityPriceMatch[1]) * normalizeNumber(quantityPriceMatch[2]);
  }

  const reverseMatch = text.match(/每(?:份|個|位|張|本|堂)?\D{0,4}(\d[\d,]*)元.{0,20}?(\d+)\s*(?:份|個|位|張|本|堂|小時)/);
  if (reverseMatch) {
    return normalizeNumber(reverseMatch[1]) * Number(reverseMatch[2]);
  }

  const looseAmounts = [...text.matchAll(/(\d[\d,]*)元/g)].map((match) => normalizeNumber(match[1]));
  return looseAmounts.length ? Math.max(...looseAmounts) : 0;
}

function normalizeNumber(value) {
  return Number(value.replaceAll(",", ""));
}

function buildSummary(text) {
  return text.replace(/\d{4}年\d{1,2}月\d{1,2}日/g, "").replace(/[，。]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

function matchBudget(text, budgets) {
  const scored = budgets.map((budget) => {
    const hits = budget.keywords.filter((keyword) => keyword && text.includes(keyword));
    const nameHit = text.includes(budget.name);
    const score = hits.length * 2 + (nameHit ? 3 : 0);
    return {
      ...budget,
      score,
      reason: score > 0 ? `依關鍵字 ${hits.length ? hits.join("、") : budget.name} 判斷歸入 ${budget.name}。` : ""
    };
  }).sort((a, b) => b.score - a.score);

  return !scored.length || scored[0].score === 0 ? null : scored[0];
}

function render() {
  ensureActiveSelection();
  renderSelectors();
  renderBudgetTable();
  renderExpenseTable();
  renderSummary();
  if (!pendingExpense) {
    clearParseResult();
  }
}

function renderSelectors() {
  els.projectSelect.innerHTML = state.projects.map((project) => `
    <option value="${project.id}" ${project.id === state.view.projectId ? "selected" : ""}>${project.name}</option>
  `).join("");

  const project = currentProject();
  els.subprojectSelect.innerHTML = (project?.subprojects ?? []).map((subproject) => `
    <option value="${subproject.id}" ${subproject.id === state.view.subprojectId ? "selected" : ""}>${subproject.name}</option>
  `).join("");
}

function renderBudgetTable() {
  const budgets = currentBudgets();
  if (!budgets.length) {
    els.budgetTableBody.innerHTML = `<tr><td colspan="6" class="muted">這個子計畫尚未建立經費科目。</td></tr>`;
    return;
  }

  els.budgetTableBody.innerHTML = budgets.map((budget) => `
    <tr>
      <td>${budget.code || "<span class='muted'>未填</span>"}</td>
      <td><span class="tag">${budget.name}</span></td>
      <td>${formatCurrency(budget.amount)}</td>
      <td>${budget.purpose || "<span class='muted'>未填寫</span>"}</td>
      <td>${budget.keywords?.join("、") || "<span class='muted'>未設定</span>"}</td>
      <td><button class="ghost-button" data-action="delete-budget" data-id="${budget.id}">刪除</button></td>
    </tr>
  `).join("");
}

function renderExpenseTable() {
  const expenses = currentExpenses();
  if (!expenses.length) {
    els.expenseTableBody.innerHTML = `<tr><td colspan="6" class="muted">這個子計畫尚未有支出紀錄。</td></tr>`;
    return;
  }

  els.expenseTableBody.innerHTML = expenses.map((expense) => `
    <tr>
      <td>${expense.date}</td>
      <td>${expense.categoryName || "未分類"}</td>
      <td>${formatCurrency(expense.amount)}</td>
      <td>${expense.summary || "<span class='muted'>未產生摘要</span>"}</td>
      <td>${expense.note}</td>
      <td><button class="ghost-button" data-action="delete-expense" data-id="${expense.id}">刪除</button></td>
    </tr>
  `).join("");
}

function renderSummary() {
  const project = currentProject();
  const subproject = currentSubproject();
  const budgets = currentBudgets();
  const expenses = currentExpenses();

  const totalBudget = budgets.reduce((sum, budget) => sum + Number(budget.amount || 0), 0);
  const totalSpent = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const remaining = totalBudget - totalSpent;
  const utilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  els.summaryCards.innerHTML = [
    summaryCard("目前計畫", project?.name || "未選取"),
    summaryCard("目前子計畫", subproject?.name || "未選取"),
    summaryCard("總預算", formatCurrency(totalBudget)),
    summaryCard("已執行", formatCurrency(totalSpent)),
    summaryCard("剩餘經費", formatCurrency(remaining)),
    summaryCard("支出筆數", `${expenses.length} 筆`)
  ].join("");

  els.executionRate.textContent = `${utilization.toFixed(1)}%`;
  els.executionBar.style.width = `${Math.min(utilization, 100)}%`;
  renderExecutionRing(utilization);

  if (!budgets.length) {
    els.summaryTableBody.innerHTML = `<tr><td colspan="5" class="muted">先為這個子計畫建立經費科目。</td></tr>`;
    els.statusChart.innerHTML = `<p class="muted">建立科目後即可顯示狀態分布。</p>`;
    els.categoryChart.innerHTML = `<p class="muted">建立科目後即可顯示排行圖表。</p>`;
    return;
  }

  const budgetStats = budgets.map((budget) => {
    const spent = expenses.filter((expense) => expense.categoryId === budget.id).reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
    const remain = budget.amount - spent;
    const progress = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;
    return { ...budget, spent, remain, progress };
  });

  els.summaryTableBody.innerHTML = budgetStats.map((budget) => `
    <tr>
      <td>${budget.name}</td>
      <td>${formatCurrency(budget.amount)}</td>
      <td>${formatCurrency(budget.spent)}</td>
      <td class="${budget.remain < 0 ? "danger-text" : ""}">${formatCurrency(budget.remain)}</td>
      <td>
        <div class="mini-meter"><div class="mini-meter-fill" style="width:${Math.min(budget.progress, 100)}%"></div></div>
        <div class="muted">${budget.progress.toFixed(1)}%</div>
      </td>
    </tr>
  `).join("");

  renderStatusChart(budgetStats);
  renderCategoryChart(budgetStats);
}

function renderExecutionRing(utilization) {
  const clamped = Math.max(0, Math.min(utilization, 100));
  const circumference = 2 * Math.PI * 48;
  const offset = circumference * (1 - clamped / 100);
  els.executionRing.style.strokeDasharray = `${circumference}`;
  els.executionRing.style.strokeDashoffset = `${offset}`;
}

function renderStatusChart(budgetStats) {
  const groups = [
    { label: "正常", key: "ok", count: budgetStats.filter((item) => item.progress < 60).length },
    { label: "關注", key: "watch", count: budgetStats.filter((item) => item.progress >= 60 && item.progress <= 100).length },
    { label: "超支", key: "alert", count: budgetStats.filter((item) => item.progress > 100).length }
  ];
  const max = Math.max(...groups.map((group) => group.count), 1);

  els.statusChart.innerHTML = groups.map((group) => `
    <div class="status-item">
      <strong>${group.label}</strong>
      <div class="status-bar"><div class="status-fill ${group.key}" style="width:${(group.count / max) * 100}%"></div></div>
      <span>${group.count} 項</span>
    </div>
  `).join("");
}

function renderCategoryChart(budgetStats) {
  const ranked = [...budgetStats].sort((a, b) => b.progress - a.progress).slice(0, 8);
  els.categoryChart.innerHTML = ranked.map((item) => `
    <div class="category-item">
      <div class="category-head">
        <strong>${item.name}</strong>
        <span>${item.progress.toFixed(1)}% · ${formatCurrency(item.spent)} / ${formatCurrency(item.amount)}</span>
      </div>
      <div class="category-bar"><div class="category-fill" style="width:${Math.min(item.progress, 100)}%"></div></div>
    </div>
  `).join("");
}

function switchTab(tabName) {
  els.tabButtons.forEach((button) => button.classList.toggle("active", button.dataset.tab === tabName));
  els.tabPanels.forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tabName));
}

function collectParsedFormValue(fallback) {
  const date = document.querySelector("#parsed-date")?.value || fallback.date;
  const categoryId = document.querySelector("#parsed-category")?.value ?? fallback.categoryId;
  const matchedBudget = currentBudgets().find((budget) => budget.id === categoryId);
  const amountValue = document.querySelector("#parsed-amount")?.value;
  const summary = document.querySelector("#parsed-summary")?.value?.trim() || fallback.summary;

  return {
    date,
    categoryId,
    categoryName: matchedBudget?.name || "未分類",
    amount: Number(amountValue || fallback.amount || 0),
    summary,
    reason: matchedBudget ? `已由使用者確認，歸入 ${matchedBudget.name}。` : "已由使用者確認，暫時保留為未分類。"
  };
}

function renderParseResult(parsed, saved = false, sourceNote = pendingExpense?.note ?? "") {
  els.parseResult.classList.remove("empty");
  const budgetOptions = currentBudgets().map((budget) => `
    <option value="${budget.id}" ${budget.id === parsed.categoryId ? "selected" : ""}>${budget.name}</option>
  `).join("");

  els.parseResult.innerHTML = `
    <h3>${saved ? "已加入支出紀錄" : "解析結果"}</h3>
    ${saved ? "" : `
      <label class="parse-note-field">
        <span>原始敘述</span>
        <textarea id="parsed-note" rows="4" placeholder="可修改原始敘述後重新解析">${sourceNote}</textarea>
      </label>
    `}
    <div class="parse-list ${saved ? "" : "editable"}">
      <div class="parse-item">
        <span>日期</span>
        ${saved ? `<strong>${parsed.date}</strong>` : `<input id="parsed-date" type="date" value="${parsed.date}">`}
      </div>
      <div class="parse-item">
        <span>建議科目</span>
        ${saved ? `<strong>${parsed.categoryName}</strong>` : `<select id="parsed-category"><option value="">未分類</option>${budgetOptions}</select>`}
      </div>
      <div class="parse-item">
        <span>支出金額</span>
        ${saved ? `<strong>${formatCurrency(parsed.amount)}</strong>` : `<input id="parsed-amount" type="number" min="0" step="1" value="${parsed.amount}">`}
      </div>
      <div class="parse-item">
        <span>摘要</span>
        ${saved ? `<strong>${parsed.summary || "未產生摘要"}</strong>` : `<input id="parsed-summary" type="text" value="${parsed.summary || ""}" placeholder="可手動補充摘要">`}
      </div>
    </div>
    <p class="parse-meta">${parsed.reason}</p>
    ${saved ? "" : `
      <div class="parse-actions">
        <button class="ghost-button" data-action="reparse-expense">重新解析</button>
        <button data-action="confirm-expense">確認入帳</button>
        <button class="ghost-button" data-action="cancel-expense">取消</button>
      </div>
    `}
  `;
}

function clearParseResult() {
  els.parseResult.classList.add("empty");
  els.parseResult.innerHTML = "尚未解析支出內容。";
}

function summaryCard(label, value) {
  return `
    <div class="summary-box">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

function formatCurrency(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    return value;
  }
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0
  }).format(numeric);
}
