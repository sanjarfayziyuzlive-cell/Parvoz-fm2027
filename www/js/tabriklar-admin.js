(() => {
  const DB_NAME = "ParvozFMGreetingsDB";
  const STORE = "greetings";
  const form = document.getElementById("greetingForm");
  const list = document.getElementById("savedGreetings");
  const message = document.getElementById("adminMessage");
  const dateInput = document.getElementById("date");

  dateInput.value = new Date().toISOString().slice(0, 10);

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function getAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveGreeting(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).add(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteGreeting(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function safeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  async function renderList() {
    const items = await getAll();
    list.replaceChildren();

    if (!items.length) {
      list.textContent = "Hozircha tabriklar qo‘shilmagan.";
      return;
    }

    items.sort((a, b) => b.id - a.id);

    for (const item of items) {
      const card = document.createElement("div");
      card.className = "saved-item";

      const title = document.createElement("strong");
      title.textContent = item.title;

      const info = document.createElement("small");
      info.textContent = `Kimdan: ${item.sender} · Kimga: ${item.recipient} · Sana: ${item.date}`;

      const audio = document.createElement("audio");
      audio.controls = true;
      audio.preload = "none";
      const url = URL.createObjectURL(item.audio);
      audio.src = url;
      audio.addEventListener("loadeddata", () => URL.revokeObjectURL(url), { once: true });

      const del = document.createElement("button");
      del.className = "delete-btn";
      del.textContent = "O‘chirish";
      del.addEventListener("click", async () => {
        if (!confirm("Ushbu tabrikni o‘chirmoqchimisiz?")) return;
        await deleteGreeting(item.id);
        await renderList();
      });

      card.append(title, info, audio, del);
      list.append(card);
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const file = document.getElementById("audio").files[0];

    if (!file || !file.type.startsWith("audio/")) {
      message.textContent = "Iltimos, audio fayl tanlang.";
      return;
    }

    message.textContent = "Saqlanmoqda...";

    try {
      await saveGreeting({
        title: document.getElementById("title").value.trim(),
        sender: document.getElementById("sender").value.trim(),
        recipient: document.getElementById("recipient").value.trim(),
        category: document.getElementById("category").value,
        date: dateInput.value,
        audio: file,
        createdAt: Date.now()
      });

      form.reset();
      dateInput.value = new Date().toISOString().slice(0, 10);
      message.textContent = "✅ Tabrik qurilma xotirasiga saqlandi!";
      await renderList();
    } catch (error) {
      message.textContent = "Saqlashda xatolik. Qurilmada bo‘sh joy borligini tekshiring.";
    }
  });

  renderList().catch(() => {
    list.textContent = "Xotirani ochib bo‘lmadi. Brauzeringiz IndexedDB ni qo‘llashini tekshiring.";
  });
})();
