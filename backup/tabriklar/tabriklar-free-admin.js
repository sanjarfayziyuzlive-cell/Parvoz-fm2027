(() => {
  const KEY = "ParvozFM_FreeGreetings";
  const list = document.getElementById("freeAdminGreetings");
  if (!list) return;

  function getItems() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveItems(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
  }

  function button(label, action) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText =
      "margin:6px 6px 0 0;padding:9px 12px;border:1px solid #55436f;border-radius:9px;background:#241a35;color:white";
    b.addEventListener("click", action);
    return b;
  }

  function render() {
    const items = getItems();
    list.replaceChildren();

    if (!items.length) {
      list.textContent = "Hozircha bepul tabriklar kelmagan.";
      return;
    }

    items.sort((a, b) => b.createdAt - a.createdAt);

    items.forEach(item => {
      const card = document.createElement("div");
      card.className = "saved-item";

      const title = document.createElement("strong");
      title.textContent = item.recipient
        ? "Kimga: " + item.recipient
        : "Bepul tabrik";

      const text = document.createElement("p");
      text.textContent = item.text;
      text.style.cssText = "white-space:pre-wrap;color:#e4dcef";

      const info = document.createElement("small");
      const statuses = {
        pending: "Kutilmoqda",
        approved: "Tasdiqlangan",
        published: "E’lon qilingan"
      };
      info.textContent =
        "Holati: " + (statuses[item.status] || item.status) +
        " · " + item.date +
        " · " + (item.anonymous ? "Anonim" : "Ochiq");

      card.append(title, info, text);

      card.append(button("✏️ Tahrirlash", () => {
        const updated = prompt("Tabrik matnini tahrirlang:", item.text);
        if (updated === null) return;
        const value = updated.trim();
        if (!value || value.length > 300) {
          alert("Matn 1–300 belgi oralig‘ida bo‘lishi kerak.");
          return;
        }
        const all = getItems();
        const target = all.find(x => x.id === item.id);
        if (target) {
          target.text = value;
          target.status = "pending";
          saveItems(all);
          render();
        }
      }));

      if (item.status === "pending") {
        card.append(button("✓ Tasdiqlash", () => updateStatus(item.id, "approved")));
      }

      if (item.status === "approved") {
        card.append(button("📢 E’lon qilish", () => updateStatus(item.id, "published")));
      }

      list.append(card);
    });
  }

  function updateStatus(id, status) {
    const items = getItems();
    const item = items.find(x => x.id === id);
    if (!item) return;
    item.status = status;
    item.updatedAt = Date.now();
    saveItems(items);
    render();
  }

  window.addEventListener("storage", render);
  render();
})();
