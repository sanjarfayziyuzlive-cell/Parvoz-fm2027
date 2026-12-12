(() => {
  const KEY = "ParvozFM_FreeGreetings";
  const DAILY_KEY = "ParvozFM_DailyGreeting";
  const DB_NAME = "ParvozFMGreetingsDB";
  const STORE = "media";
  const $ = id => document.getElementById(id);

  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
    catch { return []; }
  };
  const write = items => localStorage.setItem(KEY,JSON.stringify(items));

  function openDB() {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open(DB_NAME,2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("greetings"))
          db.createObjectStore("greetings",{keyPath:"id",autoIncrement:true});
        if (!db.objectStoreNames.contains(STORE))
          db.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getMedia() {
    const db = await openDB();
    return new Promise((resolve,reject) => {
      const req = db.transaction(STORE,"readonly").objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function addMedia(item) {
    const db = await openDB();
    return new Promise((resolve,reject) => {
      const tx = db.transaction(STORE,"readwrite");
      tx.objectStore(STORE).add(item);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteMedia(id) {
    const db = await openDB();
    return new Promise((resolve,reject) => {
      const tx = db.transaction(STORE,"readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  function btn(label,fn,kind="") {
    const b = document.createElement("button");
    b.className = "btn " + kind;
    b.textContent = label;
    b.addEventListener("click",fn);
    return b;
  }

  function renderFree() {
    const box = $("freeAdminGreetings");
    const items = read().sort((a,b) => b.createdAt-a.createdAt);
    box.replaceChildren();
    if (!items.length) {
      box.textContent = "Hozircha bepul tabriklar kelmagan.";
      return;
    }
    items.forEach(item => {
      const card = document.createElement("div");
      card.className = "item";
      const title = document.createElement("strong");
      title.textContent = "Kimga: " + (item.recipient || "Ko‘rsatilmagan");
      const info = document.createElement("div");
      info.className = "small";
      info.textContent = `Yuboruvchi ID: ${item.userId} · ${item.anonymous ? "Anonim" : "Ochiq"} · ${item.date} · Holati: ${item.status}`;
      const text = document.createElement("p");
      text.textContent = item.text;
      card.append(title,info,text);

      card.append(btn("✏️ Tahrirlash",() => {
        const value = prompt("Tabrik matnini tahrirlang:",item.text);
        if (value === null) return;
        const v = value.trim();
        if (!v || v.length > 300) return alert("Matn 1–300 belgi bo‘lishi kerak.");
        const all = read(), target = all.find(x => x.id === item.id);
        if (target) { target.text=v; target.status="pending"; write(all); renderAll(); }
      }));

      if (item.status === "pending") {
        card.append(btn("✓ Tasdiqlash",() => updateStatus(item.id,"approved"),"primary"));
      }
      if (item.status === "approved") {
        card.append(btn("📢 E’lon qilish",() => updateStatus(item.id,"published"),"primary"));
      }
      if (item.status === "published") {
        card.append(btn("⏸ Nashrdan olish",() => updateStatus(item.id,"approved")));
      }
      card.append(btn("🗑 O‘chirish",() => {
        if (!confirm("Tabrikni o‘chirishni tasdiqlaysizmi?")) return;
        write(read().filter(x => x.id !== item.id));
        renderAll();
      },"danger"));
      box.append(card);
    });
  }

  function updateStatus(id,status) {
    const all=read(), item=all.find(x=>x.id===id);
    if (!item) return;
    item.status=status;
    item.updatedAt=Date.now();
    write(all);
    renderAll();
  }

  function renderDailySelect() {
    const select=$("dailySelect");
    const current=localStorage.getItem(DAILY_KEY)||"";
    select.replaceChildren();
    const first=document.createElement("option");
    first.value=""; first.textContent="Tabrik tanlang";
    select.append(first);
    read().filter(x=>x.status==="published").forEach(item=>{
      const option=document.createElement("option");
      option.value=item.id;
      option.textContent=(item.recipient||"Tabrik")+" — "+item.text.slice(0,45);
      select.append(option);
    });
    select.value=current;
  }

  function periodStart(type) {
    const d=new Date();
    if(type==="month") return new Date(d.getFullYear(),d.getMonth(),1).getTime();
    d.setHours(0,0,0,0);
    d.setDate(d.getDate()-((d.getDay()+6)%7));
    return d.getTime();
  }

  function renderRanking() {
    const box=$("adminRanking");
    box.replaceChildren();
    ["Haftalik","Oylik"].forEach((label,index)=>{
      const heading=document.createElement("h3");
      heading.textContent=label;
      box.append(heading);
      const start=periodStart(index===0?"week":"month");
      const items=read().filter(x=>x.status==="published"&&x.createdAt>=start);
      items.sort((a,b)=>(b.likes||[]).length-(a.likes||[]).length);
      if(!items.length) {
        const p=document.createElement("p"); p.className="small"; p.textContent="Hozircha natija yo‘q."; box.append(p);
      }
      items.slice(0,5).forEach((item,i)=>{
        const p=document.createElement("p");
        p.className="small";
        p.textContent=`${i+1}. ${item.anonymous?"Anonim":item.recipient} — ❤️ ${(item.likes||[]).length}`;
        box.append(p);
      });
    });
  }

  async function renderMedia() {
    const box=$("specialAdminList");
    box.replaceChildren();
    try {
      const items=await getMedia();
      if(!items.length) { box.textContent="Hozircha maxsus tabriklar yo‘q."; return; }
      items.sort((a,b)=>b.createdAt-a.createdAt).forEach(item=>{
        const card=document.createElement("div");
        card.className="item";
        const title=document.createElement("strong"); title.textContent=item.title;
        const info=document.createElement("div"); info.className="small";
        info.textContent=item.type==="video"?"Video tabrik":"Audio tabrik";
        const media=document.createElement(item.type==="video"?"video":"audio");
        media.controls=true; media.preload="metadata";
        const url=URL.createObjectURL(item.file); media.src=url;
        media.addEventListener("loadeddata",()=>URL.revokeObjectURL(url),{once:true});
        card.append(title,info,media,btn("🗑 O‘chirish",async()=>{
          if(!confirm("Maxsus tabrikni o‘chirasizmi?")) return;
          await deleteMedia(item.id); renderMedia();
        },"danger"));
        box.append(card);
      });
    } catch { box.textContent="Media xotirasini ochib bo‘lmadi."; }
  }

  $("specialForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const title=$("specialTitle").value.trim();
    const type=$("specialType").value;
    const file=$("specialFile").files[0];
    const msg=$("specialMessage");
    if(!file) { msg.textContent="Fayl tanlang."; return; }
    if(type==="audio"&&!file.type.startsWith("audio/")) { msg.textContent="Audio fayl tanlang."; return; }
    if(type==="video"&&!file.type.startsWith("video/")) { msg.textContent="Video fayl tanlang."; return; }
    msg.textContent="Saqlanmoqda...";
    try {
      await addMedia({title,type,file,createdAt:Date.now()});
      e.target.reset();
      msg.textContent="✅ Maxsus tabrik saqlandi.";
      renderMedia();
    } catch {
      msg.textContent="Saqlashda xatolik. Xotira joyini tekshiring.";
    }
  });

  $("setDaily").addEventListener("click",()=>{
    const id=$("dailySelect").value;
    if(!id) { $("dailyAdminMessage").textContent="Avval tabrik tanlang."; return; }
    localStorage.setItem(DAILY_KEY,id);
    $("dailyAdminMessage").textContent="✅ Kun tabrigi belgilandi.";
  });

  $("announceWinner").addEventListener("click",()=>{
    const start=periodStart("week");
    const items=read().filter(x=>x.status==="published"&&x.createdAt>=start);
    items.sort((a,b)=>(b.likes||[]).length-(a.likes||[]).length);
    if(!items.length) { $("winnerMessage").textContent="Hozircha haftalik g‘olib yo‘q."; return; }
    const winner=items[0];
    if(!winner.likes || !winner.likes.length) {
      $("winnerMessage").textContent="Hozircha ovoz berilmagan.";
      return;
    }
    const notices=JSON.parse(localStorage.getItem("ParvozFM_Notifications")||"[]");
    notices.push({userId:winner.userId,text:"🏆 Haftalik tabriklar reytingida g‘olib bo‘ldingiz!",createdAt:Date.now()});
    localStorage.setItem("ParvozFM_Notifications",JSON.stringify(notices));
    $("winnerMessage").textContent="🏆 Haftalik g‘olib bildirishnomasi yaratildi.";
  });

  function renderAll() {
    renderFree();
    renderDailySelect();
    renderRanking();
    renderMedia();
  }

  window.addEventListener("storage",renderAll);
  renderAll();
})();
