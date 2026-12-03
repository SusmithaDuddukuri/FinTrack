(() => {
  "use strict";

  const feature = {"title":"Duplicate Transaction Checker","description":"Find possible duplicate transactions using date, amount, and description.","kind":"duplicates"};
  const STORAGE = "fintrack_data_v1";
  const extraKey = "fintrack_feature_" + feature.kind + "_v1";

  const readData = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE) || "{}");
    } catch {
      return {};
    }
  };

  const readExtra = () => {
    try {
      return JSON.parse(localStorage.getItem(extraKey) || "{}");
    } catch {
      return {};
    }
  };

  const writeExtra = value =>
    localStorage.setItem(extraKey, JSON.stringify(value));

  const money = value =>
    "₹" + Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  const transactions = () => {
    const data = readData();
    return Array.isArray(data.transactions) ? data.transactions : [];
  };

  const escapeHtml = value =>
    String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[ch]);

  function csvCell(value) {
    const text = String(value ?? "");
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function panel() {
    if (document.getElementById("fintrack-feature-" + feature.kind)) return;

    const host = document.querySelector("#view-settings") || document.body;
    const card = document.createElement("section");
    card.id = "fintrack-feature-" + feature.kind;
    card.style.cssText =
      "margin:16px 0;padding:18px;border:1px solid var(--border-color,#ddd);" +
      "border-radius:12px;background:var(--card-bg,#fff);color:inherit";

    card.innerHTML = `
      <h3 style="margin:0 0 8px">${escapeHtml(feature.title)}</h3>
      <p style="margin:0 0 14px">${escapeHtml(feature.description)}</p>
      <div class="ft-controls"></div>
      <div class="ft-result" role="status" aria-live="polite"
        style="margin-top:12px;white-space:pre-wrap"></div>
    `;

    host.appendChild(card);
    const controls = card.querySelector(".ft-controls");
    const result = card.querySelector(".ft-result");

    const input = (placeholder, type = "text") => {
      const el = document.createElement("input");
      el.type = type;
      el.placeholder = placeholder;
      el.style.cssText =
        "padding:9px;margin:4px;max-width:220px;border:1px solid #aaa;border-radius:6px";
      controls.appendChild(el);
      return el;
    };

    const button = (label, callback) => {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = label;
      el.style.cssText =
        "padding:9px 13px;margin:4px;border:0;border-radius:6px;cursor:pointer";
      el.addEventListener("click", callback);
      controls.appendChild(el);
      return el;
    };

    const show = message => { result.textContent = message; };

    const run = () => {
      const txs = transactions();
      const data = readData();
      const extra = readExtra();
      const now = new Date();
      const month = now.toISOString().slice(0, 7);

      switch (feature.kind) {
        case "csv-export": {
          const rows = [
            ["Date", "Type", "Description", "Amount", "Category ID", "Account ID"],
            ...txs.map(t => [t.date, t.type, t.description, t.amount, t.categoryId, t.accountId])
          ];
          download("fintrack-transactions.csv",
            rows.map(row => row.map(csvCell).join(",")).join("\r\n"),
            "text/csv;charset=utf-8");
          show("CSV export created with " + txs.length + " transactions.");
          break;
        }

        case "csv-import": {
          const file = input("Choose a CSV file");
          file.type = "file";
          file.accept = ".csv,text/csv";
          button("Import CSV", async () => {
            const selected = file.files[0];
            if (!selected) return show("Choose a CSV file first.");
            const text = await selected.text();
            const lines = text.split(/\r?\n/).filter(Boolean);
            if (lines.length < 2) return show("The CSV has no transaction rows.");

            const parse = line => {
              const out = [];
              let value = "", quoted = false;
              for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"' && quoted && line[i + 1] === '"') {
                  value += '"'; i++;
                } else if (ch === '"') quoted = !quoted;
                else if (ch === "," && !quoted) {
                  out.push(value); value = "";
                } else value += ch;
              }
              out.push(value);
              return out;
            };

            const headers = parse(lines[0]).map(v => v.trim().toLowerCase());
            const index = key => headers.indexOf(key);
            const required = ["date", "type", "amount"];
            if (required.some(k => index(k) < 0))
              return show("CSV must include date, type, and amount columns.");

            const imported = [];
            for (const line of lines.slice(1)) {
              const row = parse(line);
              const amount = Number(row[index("amount")]);
              const date = row[index("date")];
              const type = String(row[index("type")]).toLowerCase();
              if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
                  !Number.isFinite(amount) || amount <= 0 ||
                  !["income", "expense"].includes(type)) continue;

              imported.push({
                id: "csv_" + Date.now().toString(36) + "_" + imported.length,
                date, type, amount,
                description: row[index("description")] || "Imported transaction",
                categoryId: row[index("category id")] || "",
                accountId: row[index("account id")] || "",
                createdAt: Date.now()
              });
            }

            if (!imported.length) return show("No valid transaction rows found.");
            const current = readData();
            current.transactions = [
              ...(Array.isArray(current.transactions) ? current.transactions : []),
              ...imported
            ];
            localStorage.setItem(STORAGE, JSON.stringify(current));
            show(imported.length + " transactions imported. Reloading the app.");
            setTimeout(() => location.reload(), 900);
          });
          break;
        }

        case "recurring": {
          const description = input("Transaction description");
          const amount = input("Amount", "number");
          const type = document.createElement("select");
          type.innerHTML = '<option value="expense">Expense</option><option value="income">Income</option>';
          controls.appendChild(type);
          button("Save recurring template", () => {
            const value = Number(amount.value);
            if (!description.value.trim() || value <= 0)
              return show("Enter a description and a valid amount.");
            const list = Array.isArray(extra.items) ? extra.items : [];
            list.push({ description: description.value.trim(), amount: value, type: type.value });
            writeExtra({ items: list });
            show("Recurring template saved. Templates: " + list.length);
          });
          button("Add saved templates", () => {
            const list = extra.items || [];
            if (!list.length) return show("No recurring templates saved.");
            const current = readData();
            current.transactions = Array.isArray(current.transactions) ? current.transactions : [];
            list.forEach((item, i) => current.transactions.push({
              id: "rec_" + Date.now() + "_" + i,
              date: new Date().toISOString().slice(0, 10),
              createdAt: Date.now(),
              description: item.description,
              amount: item.amount,
              type: item.type,
              categoryId: "",
              accountId: ""
            }));
            localStorage.setItem(STORAGE, JSON.stringify(current));
            show(list.length + " transactions added. Reloading.");
            setTimeout(() => location.reload(), 900);
          });
          break;
        }

        case "budgets": {
          const amount = input("Monthly budget amount", "number");
          const saved = Number(extra.amount || 0);
          const spent = txs.filter(t => t.type === "expense" && String(t.date || "").startsWith(month))
            .reduce((s, t) => s + Number(t.amount || 0), 0);
          button("Save budget", () => {
            if (Number(amount.value) <= 0) return show("Enter a budget greater than zero.");
            writeExtra({ amount: Number(amount.value) });
            show("Monthly budget saved.");
          });
          show("Current budget: " + money(saved) + "\nSpent this month: " + money(spent) +
            "\nRemaining: " + money(saved - spent));
          break;
        }

        case "goals": {
          const name = input("Goal name");
          const target = input("Target amount", "number");
          const saved = input("Amount already saved", "number");
          button("Save savings goal", () => {
            if (!name.value.trim() || Number(target.value) <= 0)
              return show("Enter a goal name and positive target.");
            const list = extra.items || [];
            list.push({ name: name.value.trim(), target: Number(target.value), saved: Math.max(0, Number(saved.value)) });
            writeExtra({ items: list });
            show("Savings goal saved.");
          });
          show((extra.items || []).map(g =>
            g.name + ": " + money(g.saved) + " / " + money(g.target) +
            " (" + Math.min(100, Math.round(g.saved / g.target * 100)) + "%)"
          ).join("\n") || "No savings goals saved yet.");
          break;
        }

        case "notes":
        case "tags": {
          const id = input("Transaction ID");
          const value = input(feature.kind === "notes" ? "Note" : "Tag");
          button("Save " + (feature.kind === "notes" ? "note" : "tag"), () => {
            const tx = txs.find(t => String(t.id) === id.value.trim());
            if (!tx) return show("Transaction ID not found. Find IDs in your stored transaction data.");
            const map = extra.items || {};
            map[tx.id] = value.value.trim();
            writeExtra({ items: map });
            show("Saved for transaction " + tx.id);
          });
          const entries = Object.entries(extra.items || {});
          show(entries.map(([key, val]) => key + ": " + val).join("\n") || "No saved entries yet.");
          break;
        }

        case "duplicates": {
          const groups = new Map();
          txs.forEach(t => {
            const key = [t.date, t.type, Number(t.amount), String(t.description || "").toLowerCase().trim()].join("|");
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(t);
          });
          const duplicates = [...groups.values()].filter(group => group.length > 1);
          show(duplicates.length
            ? duplicates.map(group => group.length + " matching entries: " +
              group.map(t => t.id).join(", ")).join("\n")
            : "No likely duplicate transactions found.");
          break;
        }

        case "date-range": {
          const from = input("Start date", "date");
          const to = input("End date", "date");
          button("Calculate range totals", () => {
            if (!from.value || !to.value || from.value > to.value)
              return show("Choose a valid start and end date.");
            const list = txs.filter(t => t.date >= from.value && t.date <= to.value);
            const income = list.filter(t => t.type === "income").reduce((s,t) => s + Number(t.amount), 0);
            const expense = list.filter(t => t.type === "expense").reduce((s,t) => s + Number(t.amount), 0);
            show("Transactions: " + list.length + "\nIncome: " + money(income) +
              "\nExpenses: " + money(expense) + "\nNet: " + money(income - expense));
          });
          break;
        }

        case "comparison": {
          const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);
          const totals = key => {
            const list = txs.filter(t => String(t.date || "").startsWith(key));
            return {
              income: list.filter(t => t.type === "income").reduce((s,t) => s + Number(t.amount), 0),
              expense: list.filter(t => t.type === "expense").reduce((s,t) => s + Number(t.amount), 0)
            };
          };
          const a = totals(month), b = totals(previous);
          show("This month (" + month + ")\nIncome: " + money(a.income) + "\nExpenses: " + money(a.expense) +
            "\n\nPrevious month (" + previous + ")\nIncome: " + money(b.income) +
            "\nExpenses: " + money(b.expense));
          break;
        }

        case "low-balance": {
          const accounts = Array.isArray(data.accounts) ? data.accounts : [];
          const threshold = input("Warning threshold", "number");
          button("Check account balances", () => {
            const limit = Math.max(0, Number(threshold.value || 0));
            const low = accounts.filter(a => Number(a.balance || 0) <= limit);
            show(low.length
              ? low.map(a => a.name + ": " + money(a.balance)).join("\n")
              : "No accounts are at or below " + money(limit));
          });
          break;
        }

        case "undo": {
          const deleted = readExtra().deleted;
          show(deleted
            ? "A deleted transaction is available to restore: " + deleted.description +
              " (" + money(deleted.amount) + ").\nThis tool can restore only deletions captured by this feature."
            : "No transaction deletion has been captured by this feature yet.");
          button("Restore last captured transaction", () => {
            const latest = readExtra().deleted;
            if (!latest) return show("Nothing to restore.");
            const current = readData();
            current.transactions = Array.isArray(current.transactions) ? current.transactions : [];
            if (!current.transactions.some(t => t.id === latest.id)) {
              current.transactions.push(latest);
              localStorage.setItem(STORAGE, JSON.stringify(current));
              writeExtra({});
              show("Transaction restored. Reloading.");
              setTimeout(() => location.reload(), 900);
            } else show("That transaction is already present.");
          });
          break;
        }

        case "print": {
          button("Print transaction report", () => {
            const rows = txs.map(t =>
              "<tr><td>" + escapeHtml(t.date) + "</td><td>" + escapeHtml(t.description) +
              "</td><td>" + escapeHtml(t.type) + "</td><td>" + money(t.amount) + "</td></tr>"
            ).join("");
            const win = window.open("", "_blank");
            if (!win) return show("Allow pop-ups to open the print report.");
            win.document.write("<!doctype html><title>FinTrack Report</title><h1>Transaction Report</h1>" +
              "<table border='1' cellspacing='0' cellpadding='7'><tr><th>Date</th><th>Description</th><th>Type</th><th>Amount</th></tr>" +
              rows + "</table>");
            win.document.close();
            win.print();
          });
          break;
        }

        case "insights": {
          const expenses = txs.filter(t => t.type === "expense");
          const total = expenses.reduce((s,t) => s + Number(t.amount), 0);
          const byCategory = {};
          expenses.forEach(t => {
            const key = t.categoryId || "Uncategorized";
            byCategory[key] = (byCategory[key] || 0) + Number(t.amount);
          });
          const top = Object.entries(byCategory).sort((a,b) => b[1] - a[1]).slice(0,5);
          show("Total expenses: " + money(total) +
            "\nAverage expense: " + money(expenses.length ? total / expenses.length : 0) +
            "\n\nTop category IDs:\n" + (top.map(([k,v]) => k + ": " + money(v)).join("\n") || "No expenses found."));
          break;
        }

        case "backup": {
          const last = extra.lastBackup;
          show("Last recorded backup: " + (last || "Not recorded") +
            "\n" + (last ? "Days since backup: " +
              Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : "Please export your JSON backup."));
          button("Record backup completed today", () => {
            writeExtra({ lastBackup: new Date().toISOString().slice(0,10) });
            show("Backup date recorded. Remember to use the app's JSON export to create an actual backup file.");
          });
          break;
        }

        case "shortcuts": {
          show("Keyboard shortcuts:\n/ = focus transaction search\nAlt + 1 = Dashboard\nAlt + 2 = Transactions\nAlt + 3 = Reports\nCtrl + P = Print this page");
          if (!window.__fintrackShortcutsInstalled) {
            window.__fintrackShortcutsInstalled = true;
            document.addEventListener("keydown", event => {
              if (event.key === "/" && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) {
                event.preventDefault();
                const search = document.querySelector("#txSearch");
                if (search) search.focus();
              }
              if (event.altKey && ["1","2","3"].includes(event.key)) {
                const name = ({ "1":"dashboard", "2":"transactions", "3":"reports" })[event.key];
                document.querySelector('[data-view="' + name + '"]')?.click();
              }
            });
          }
          break;
        }

        case "category-limits": {
          const category = input("Expense category ID");
          const amount = input("Monthly limit", "number");
          button("Save category limit", () => {
            if (!category.value.trim() || Number(amount.value) <= 0)
              return show("Enter a category ID and a positive limit.");
            const limits = extra.limits || {};
            limits[category.value.trim()] = Number(amount.value);
            writeExtra({ limits });
            show("Category limit saved.");
          });
          const limits = extra.limits || {};
          const lines = Object.entries(limits).map(([id, limit]) => {
            const spent = txs.filter(t => t.type === "expense" && t.categoryId === id &&
              String(t.date || "").startsWith(month)).reduce((s,t) => s + Number(t.amount), 0);
            return id + ": " + money(spent) + " / " + money(limit) +
              (spent > limit ? " — OVER LIMIT" : "");
          });
          show(lines.join("\n") || "No category limits configured.");
          break;
        }

        case "forecast": {
          const elapsed = Math.max(1, now.getDate());
          const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          const list = txs.filter(t => String(t.date || "").startsWith(month));
          const income = list.filter(t => t.type === "income").reduce((s,t) => s + Number(t.amount), 0);
          const expense = list.filter(t => t.type === "expense").reduce((s,t) => s + Number(t.amount), 0);
          const projectedExpense = expense / elapsed * days;
          show("Month-to-date income: " + money(income) +
            "\nMonth-to-date expenses: " + money(expense) +
            "\nProjected expenses: " + money(projectedExpense) +
            "\nEstimated net: " + money(income - projectedExpense) +
            "\n\nProjection assumes spending continues at the current daily average.");
          break;
        }

        case "audit": {
          const issues = [];
          txs.forEach((t, i) => {
            if (!t.date) issues.push("Transaction " + i + ": missing date");
            if (!Number.isFinite(Number(t.amount)) || Number(t.amount) <= 0)
              issues.push("Transaction " + i + ": invalid amount");
            if (!["income","expense"].includes(t.type))
              issues.push("Transaction " + i + ": invalid type");
            if (!t.accountId) issues.push("Transaction " + i + ": missing account");
          });
          show(issues.length
            ? issues.length + " possible data issue(s):\n" + issues.slice(0,50).join("\n")
            : "Audit passed. No missing dates, invalid amounts, invalid types, or missing accounts found.");
          break;
        }

        case "search": {
          const query = input("Search descriptions or IDs");
          button("Search transactions", () => {
            const q = query.value.toLowerCase().trim();
            if (!q) return show("Enter a search term.");
            const found = txs.filter(t =>
              [t.id, t.description, t.date, t.type, t.categoryId, t.accountId, t.amount]
                .some(v => String(v ?? "").toLowerCase().includes(q)));
            show(found.length
              ? found.map(t => t.date + " | " + t.description + " | " + money(t.amount) + " | ID: " + t.id).join("\n")
              : "No matching transactions.");
          });
          break;
        }
      }
    };

    run();
  }

  document.addEventListener("DOMContentLoaded", panel);
})();