const STORAGE_KEY = "codomax_expense_tracker_v1";

const DEFAULT_ENTRIES = [
  { id: "seed-1", title: "Monthly Allowance", amount: 5000, type: "income", category: "Other", date: "2026-12-22" },
  { id: "seed-2", title: "Notebook & pens", amount: 180, type: "expense", category: "Study", date: "2026-12-22" }
];

let state = {
  entries: loadEntries(),
  typeFilter: "All",
  categoryFilter: "All"
};

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_ENTRIES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_ENTRIES];
  } catch {
    return [...DEFAULT_ENTRIES];
  }
}

function saveEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
  } catch {
    // Ignore storage quota errors
  }
}

function formatINR(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function setError(msg) {
  const el = document.getElementById("form-error");
  if (!el) return;
  el.textContent = msg;
  el.hidden = !msg;
}

function addEntry({ title, amount, type, category, date }) {
  const cleanTitle = (title || "").trim();
  const numAmount = Number(amount);

  if (cleanTitle.length < 2) {
    setError("Enter a title with at least 2 characters.");
    return false;
  }
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    setError("Enter a valid amount greater than 0.");
    return false;
  }

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    amount: numAmount,
    type: type === "income" ? "income" : "expense",
    category: category || "Other",
    date: date || new Date().toISOString().slice(0, 10)
  };

  state.entries.unshift(entry);
  saveEntries();
  setError("");
  render();
  return true;
}

function deleteEntry(id) {
  state.entries = state.entries.filter((e) => e.id !== id);
  saveEntries();
  render();
}

function computeTotals(entries) {
  let income = 0;
  let expense = 0;
  for (const item of entries) {
    if (item.type === "income") income += item.amount;
    else expense += item.amount;
  }
  return { income, expense, balance: income - expense };
}

function renderSummary() {
  const totals = computeTotals(state.entries);
  document.getElementById("balance-value").textContent = formatINR(totals.balance);
  document.getElementById("income-value").textContent = formatINR(totals.income);
  document.getElementById("expense-value").textContent = formatINR(totals.expense);
}

function renderList() {
  const list = document.getElementById("tx-list");
  const filtered = state.entries.filter((item) => {
    const typeOk = state.typeFilter === "All" || item.type === state.typeFilter;
    const catOk = state.categoryFilter === "All" || item.category === state.categoryFilter;
    return typeOk && catOk;
  });

  list.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "tx-item";
    empty.textContent = "No matching entries.";
    list.appendChild(empty);
    return;
  }

  for (const item of filtered) {
    const li = document.createElement("li");
    li.className = "tx-item";

    const left = document.createElement("div");
    const title = document.createElement("div");
    title.textContent = item.title;
    const meta = document.createElement("div");
    meta.className = "tx-meta";
    meta.textContent = `${item.category} • ${item.date}`;
    left.append(title, meta);

    const right = document.createElement("div");
    right.className = "tx-right";

    const amt = document.createElement("strong");
    amt.className = item.type === "income" ? "income" : "expense";
    amt.textContent = `${item.type === "income" ? "+" : "-"}${formatINR(item.amount)}`;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete-btn";
    del.textContent = "Delete";
    del.addEventListener("click", () => deleteEntry(item.id));

    right.append(amt, del);
    li.append(left, right);
    list.appendChild(li);
  }
}

function render() {
  renderSummary();
  renderList();
}

document.addEventListener("DOMContentLoaded", () => {
  const dateInput = document.getElementById("date-input");
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  document.getElementById("expense-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = addEntry({
      title: form.title.value,
      amount: form.amount.value,
      type: form.type.value,
      category: form.category.value,
      date: form.date.value
    });
    if (ok) {
      form.title.value = "";
      form.amount.value = "";
    }
  });

  document.querySelectorAll(".chip[data-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.typeFilter = chip.dataset.filter;
      document.querySelectorAll(".chip[data-filter]").forEach((c) => {
        c.classList.toggle("is-active", c === chip);
      });
      renderList();
    });
  });

  document.getElementById("category-filter").addEventListener("change", (e) => {
    state.categoryFilter = e.target.value;
    renderList();
  });

  render();
});
