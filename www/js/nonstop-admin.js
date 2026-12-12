(() => {
  const DB_NAME = "ParvozFMNonstopDB";
  const STORE = "programs";
  const ACTIVE_KEY = "PARVOZ_NONSTOP_ACTIVE";
  const CURRENT_KEY = "PARVOZ_NONSTOP_CURRENT";

  let db;
  let currentAudio = null;
  let currentUrl = null;

  const $ = id => document.getElementById(id);

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);

      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE)) {
          database.createObjectStore(STORE, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function saveRecord(record) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(record);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  function getPrograms() {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function getProgram(id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function deleteProgram(id) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  function makeId() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  async function renderPrograms() {
    const programs = await getPrograms();
    const list = $("programList");
    list.replaceChildren();

    if (!programs.length) {
      const empty = document.createElement("small");
      empty.textContent = "Hozircha dasturlar yo‘q.";
      list.append(empty);
      return;
    }

    programs.sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time)
    );

    const activeId = localStorage.getItem(CURRENT_KEY);

    programs.forEach(program => {
      const card = document.createElement("div");
      card.className = "program";

      const title = document.createElement("h3");
      title.textContent = program.title;

      const description = document.createElement("p");
      description.textContent = program.description || "Tavsif kiritilmagan";

      const schedule = document.createElement("p");
      schedule.textContent = "Efir vaqti: " + program.date + " | " + program.time;

      const actions = document.createElement("div");
      actions.className = "actions";

      const start = document.createElement("button");
      start.className = "start";
      start.textContent = "EFIRGA UZATISH";
      start.addEventListener("click", () => startBroadcast(program.id));

      const remove = document.createElement("button");
      remove.className = "stop";
      remove.textContent = "O‘CHIRISH";
      remove.addEventListener("click", () => removeProgram(program.id));

      actions.append(start, remove);
      card.append(title, description, schedule, actions);

      if (program.id === activeId) {
        const active = document.createElement("p");
        active.className = "status";
        active.textContent = "● TANLANGAN DASTUR";
        card.append(active);
      }

      list.append(card);
    });
  }

  async function updateStatus() {
    const active = localStorage.getItem(ACTIVE_KEY) === "true";
    const id = localStorage.getItem(CURRENT_KEY);
    const status = $("broadcastStatus");
    const current = $("currentProgram");

    if (!active || !id) {
      status.textContent = "● EFIR TO‘XTATILGAN";
      status.style.color = "#ff7777";
      current.textContent = "Hozir efirda dastur yo‘q.";
      return;
    }

    const program = await getProgram(id);

    if (!program) {
      stopBroadcast();
      return;
    }

    status.textContent = "● EFIRDA";
    status.style.color = "#20d477";
    current.textContent = program.title;
  }

  async function startBroadcast(id) {
    try {
      const program = await getProgram(id);
      if (!program) return alert("Dastur topilmadi.");

      localStorage.setItem(CURRENT_KEY, id);
      localStorage.setItem(ACTIVE_KEY, "true");

      await updateStatus();
      await renderPrograms();

      alert("Dastur efirga tayyorlandi. Bosh sahifaga o‘tib, pleyerni bosing.");
    } catch (error) {
      alert("Efirni boshlashda xatolik yuz berdi.");
    }
  }

  function stopBroadcast() {
    localStorage.setItem(ACTIVE_KEY, "false");
    localStorage.removeItem(CURRENT_KEY);

    updateStatus();
    renderPrograms();
  }

  async function removeProgram(id) {
    if (!confirm("Bu dasturni o‘chirmoqchimisiz?")) return;

    if (localStorage.getItem(CURRENT_KEY) === id) {
      stopBroadcast();
    }

    await deleteProgram(id);
    await renderPrograms();
  }

  $("saveProgram").addEventListener("click", async () => {
    const title = $("programTitle").value.trim();
    const description = $("programDescription").value.trim();
    const date = $("programDate").value;
    const time = $("programTime").value;
    const file = $("programAudio").files[0];

    if (!title || !date || !time || !file) {
      alert("Nom, sana, vaqt va MP3 faylni kiriting.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".mp3")) {
      alert("Faqat MP3 fayl yuklang.");
      return;
    }

    const record = {
      id: makeId(),
      title,
      description,
      date,
      time,
      audio: file,
      createdAt: new Date().toISOString()
    };

    try {
      await saveRecord(record);

      $("programTitle").value = "";
      $("programDescription").value = "";
      $("programDate").value = "";
      $("programTime").value = "";
      $("programAudio").value = "";

      await renderPrograms();
      alert("Dastur muvaffaqiyatli saqlandi.");
    } catch (error) {
      alert("Saqlashda xatolik. Telefon xotirasini tekshiring.");
    }
  });

  $("startBroadcast").addEventListener("click", async () => {
    const id = localStorage.getItem(CURRENT_KEY);
    if (!id) {
      alert("Avval ro‘yxatdan dasturni tanlang.");
      return;
    }
    await startBroadcast(id);
  });

  $("stopBroadcast").addEventListener("click", stopBroadcast);

  async function init() {
    db = await openDB();
    await renderPrograms();
    await updateStatus();
  }

  init().catch(error => {
    console.error(error);
    alert("NONSTOP xotirasini ochishda xatolik yuz berdi.");
  });
})();
