(() => {
  const KEY = "ParvozFM_FreeGreetings";
  const USER_KEY = "ParvozFM_LocalUser";
  const DAILY_KEY = "ParvozFM_DailyGreeting";
  const MEDIA_DB = "ParvozFMGreetingsDB";
  const MEDIA_STORE = "media";

  const $ = id => document.getElementById(id);
  const form = $("freeGreetingForm");
  if (!form) return;

  let userId = localStorage.getItem(USER_KEY);
  if (!userId) {
    userId = "user-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random());
    localStorage.setItem(USER_KEY, userId);
  }

  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
    catch { return []; }
  };
  const write = items => localStorage.setItem(KEY, JSON.stringify(items));
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(MEDIA_DB, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("greetings"))
          db.createObjectStore("greetings", {keyPath:"id",autoIncrement:true});
        if (!db.objectStoreNames.contains(MEDIA_STORE))
          db.createObjectStore(MEDIA_STORE, {keyPath:"id",autoIncrement:true});
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getMedia() {
    const db = await openMediaDB();
    return new Promise((resolve,reject) => {
      const req = db.transaction(MEDIA_STORE,"readonly").objectStore(MEDIA_STORE).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function makeCard(item, showLike) {
    const card = document.createElement("article");
    card.className = "greeting-card";
    const who = item.anonymous ? "Anonim" : "PARVOZ FM tinglovchisi";
    card.innerHTML =
      `<h3>${esc(item.recipient || "Samimiy tabrik")}</h3>
       <div class="greeting-info">${who} · ${esc(item.date || "")}</div>
       <div class="greeting-text">${esc(item.text)}</div>`;
    if (showLike) {
      const liked = (item.likes || []).includes(userId);
      const btn = document.createElement("button");
      btn.className = "btn heart";
      btn.textContent = `${liked ? "❤️" : "🤍"} ${(item.likes || []).length}`;
      btn.addEventListener("click", () => {
        const all = read();
        const target = all.find(x => x.id === item.id);
        if (!target) return;
        target.likes = target.likes || [];
        if (target.likes.includes(userId)) {
          target.likes = target.likes.filter(x => x !== userId);
        } else {
          target.likes.push(userId);
        }
        write(all);
        renderAll();
      });
      card.append(btn);
    }
    return card;
  }

  function renderMine() {
    const box = $("myGreetings");
    const mine = read().filter(x => x.userId === userId).sort((a,b) => b.createdAt-a.createdAt);
    box.replaceChildren();
    if (!mine.length) {
      box.textContent = "Hozircha tabriklaringiz yo‘q.";
      box.className = "empty";
      return;
    }
    box.className = "";
    mine.forEach(item => {
      const card = makeCard(item, false);
      const status = document.createElement("div");
      status.className = "status";
      status.textContent = ({
        pending:"⏳ Admin tekshiruvida",
        approved:"✓ Tasdiqlangan",
        published:"📢 E’lon qilingan"
      })[item.status] || item.status;
      card.append(status);
      const edit = document.createElement("button");
      edit.className = "btn";
      edit.textContent = "✏️ Matnni tuzatish";
      edit.addEventListener("click", () => {
        const value = prompt("Tabrik matnini tuzating:", item.text);
        if (value === null) return;
        const text = value.trim();
        if (!text || text.length > 300) {
          alert("Matn 1–300 belgi bo‘lishi kerak.");
          return;
        }
        const all = read();
        const target = all.find(x => x.id === item.id);
        if (!target) return;
        target.text = text;
        target.status = "pending";
        target.updatedAt = Date.now();
        write(all);
        renderAll();
      });
      card.append(edit);
      box.append(card);
    });
  }

  function renderNotifications() {
    const box = $("myNotifications");
    const mine = read().filter(x => x.userId === userId);
    const notices = [];
    mine.forEach(x => {
      if (x.status === "approved") notices.push("✓ Tabrikingiz tasdiqlandi: " + x.recipient);
      if (x.status === "published") notices.push("📢 Tabrikingiz e’lon qilindi: " + x.recipient);
    });
    try {
      const extra = JSON.parse(localStorage.getItem("ParvozFM_Notifications") || "[]");
      extra.filter(x => x.userId === userId).forEach(x => notices.push(x.text));
    } catch {}
    box.textContent = "";
    if (!notices.length) {
      box.textContent = "Hozircha bildirishnomalar yo‘q.";
      return;
    }
    notices.slice(-20).reverse().forEach(text => {
      const p = document.createElement("p");
      p.textContent = text;
      box.append(p);
    });
  }

  function renderDaily() {
    const box = $("dailyGreeting");
    const id = localStorage.getItem(DAILY_KEY);
    const item = read().find(x => x.id === id && x.status === "published");
    box.replaceChildren();
    if (!item) {
      box.textContent = "Kun tabrigi hali tanlanmagan.";
      box.className = "empty";
      return;
    }
    box.className = "";
    box.append(makeCard(item, true));
  }

  function periodStart(type) {
    const d = new Date();
    if (type === "month") return new Date(d.getFullYear(),d.getMonth(),1).getTime();
    d.setHours(0,0,0,0);
    const day = (d.getDay()+6)%7;
    d.setDate(d.getDate()-day);
    return d.getTime();
  }

  function renderRanking(type) {
    const box = $("greetingRanking");
    const start = periodStart(type);
    const items = read().filter(x => x.status === "published" && x.createdAt >= start);
    items.sort((a,b) => (b.likes||[]).length-(a.likes||[]).length);
    box.replaceChildren();
    if (!items.length) {
      box.textContent = "Hozircha reyting uchun tabriklar yo‘q.";
      return;
    }
    items.slice(0,10).forEach((item,i) => {
      const row = document.createElement("div");
      row.className = "rank-row";
      row.textContent = `${i+1}. ${item.anonymous ? "Anonim tabrik" : item.recipient} — ❤️ ${(item.likes||[]).length}`;
      box.append(row);
    });
  }

  async function renderArchive() {
    const box = $("greetingArchive");
    box.replaceChildren();
    const items = read().filter(x => x.status === "published").sort((a,b) => b.createdAt-a.createdAt);
    if (!items.length) {
      box.textContent = "Hozircha e’lon qilingan tabriklar yo‘q.";
      box.className = "empty";
      return;
    }
    box.className = "";
    items.forEach(item => box.append(makeCard(item,true)));
  }

  async function renderSpecial() {
    const box = $("specialGreetings");
    box.replaceChildren();
    try {
      const items = await getMedia();
      if (!items.length) {
        box.textContent = "Maxsus tabriklar tez orada joylanadi.";
        box.className = "empty";
        return;
      }
      box.className = "";
      items.sort((a,b) => b.createdAt-a.createdAt).forEach(item => {
        const card = document.createElement("div");
        card.className = "greeting-card";
        const title = document.createElement("h3");
        title.textContent = item.title;
        const label = document.createElement("div");
        label.className = "greeting-info";
        label.textContent = item.type === "video" ? "🎬 Maxsus video tabrik" : "🎧 Maxsus audio tabrik";
        const media = document.createElement(item.type === "video" ? "video" : "audio");
        media.controls = true;
        media.preload = "metadata";
        const url = URL.createObjectURL(item.file);
        media.src = url;
        media.addEventListener("loadeddata", () => URL.revokeObjectURL(url), {once:true});
        card.append(title,label,media);
        box.append(card);
      });
    } catch {
      box.textContent = "Maxsus tabriklarni yuklashda xatolik.";
    }
  }

  function renderAll() {
    renderMine();
    renderNotifications();
    renderDaily();
    renderRanking("week");
    renderArchive();
    renderSpecial();
  }

  $("freeGreetingText").addEventListener("input", e => {
    $("freeGreetingCounter").textContent = e.target.value.length + "/300";
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const text = $("freeGreetingText").value.trim();
    const recipient = $("freeGreetingRecipient").value.trim();
    const msg = $("freeGreetingMessage");
    if (!text || text.length > 300) {
      msg.textContent = "Tabrik 1–300 belgi oralig‘ida bo‘lishi kerak.";
      return;
    }
    const today = new Date().toLocaleDateString("sv-SE");
    const all = read();
    if (all.some(x => x.userId === userId && x.date === today)) {
      msg.textContent = "Bugun bepul tabrik yuborish imkoniyatidan foydalandingiz.";
      return;
    }
    all.push({
      id:"g-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now()),
      userId, recipient, text,
      anonymous:$("freeGreetingAnonymous").checked,
      status:"pending", date:today, createdAt:Date.now(), likes:[]
    });
    write(all);
    form.reset();
    $("freeGreetingCounter").textContent = "0/300";
    msg.textContent = "✅ Tabrik yuborildi. Admin tekshiruvidan so‘ng e’lon qilinadi.";
    renderAll();
  });

  $("weeklyTab").addEventListener("click", () => {
    $("weeklyTab").classList.add("primary");
    $("monthlyTab").classList.remove("primary");
    renderRanking("week");
  });
  $("monthlyTab").addEventListener("click", () => {
    $("monthlyTab").classList.add("primary");
    $("weeklyTab").classList.remove("primary");
    renderRanking("month");
  });

  window.addEventListener("storage", renderAll);
  renderAll();
})();
