(() => {
  const DB_NAME = "ParvozFMNonstopDB";
  const STORE = "programs";
  const ACTIVE_KEY = "PARVOZ_NONSTOP_ACTIVE";
  const CURRENT_KEY = "PARVOZ_NONSTOP_CURRENT";

  const playBtn = document.getElementById("playBtn");
  const playerStatus = document.getElementById("playerStatus");
  const visualizer = document.querySelector(".visualizer");
  const connection = document.querySelector(".connection");

  if (!playBtn || !playerStatus) return;

  let audio = null;
  let audioUrl = null;
  let playing = false;

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function getProgram(id) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(id);

      request.onsuccess = () => {
        resolve(request.result);
        db.close();
      };

      request.onerror = () => {
        reject(request.error);
        db.close();
      };
    });
  }

  function resetPlayer(message) {
    if (audio) {
      audio.pause();
      audio = null;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      audioUrl = null;
    }

    playing = false;
    playBtn.textContent = "▶";
    playerStatus.textContent = message;
    visualizer?.classList.remove("active");
  }

  async function playProgram() {
    const active = localStorage.getItem(ACTIVE_KEY) === "true";
    const id = localStorage.getItem(CURRENT_KEY);

    if (!active || !id) {
      playerStatus.textContent = "HOZIRCHA EFIR MAVJUD EMAS";
      return;
    }

    try {
      const program = await getProgram(id);

      if (!program || !program.audio) {
        playerStatus.textContent = "AUDIO TOPILMADI";
        return;
      }

      resetPlayer("");

      audioUrl = URL.createObjectURL(program.audio);
      audio = new Audio(audioUrl);

      audio.addEventListener("ended", () => {
        resetPlayer("DASTUR YAKUNLANDI");
        localStorage.setItem(ACTIVE_KEY, "false");
        localStorage.removeItem(CURRENT_KEY);
      });

      audio.addEventListener("error", () => {
        resetPlayer("AUDIO IJROSIDA XATOLIK");
      });

      await audio.play();

      playing = true;
      playBtn.textContent = "Ⅱ";
      playerStatus.textContent = "● EFIRDA — " + program.title;
      visualizer?.classList.add("active");

      if (connection) {
        connection.textContent = "● PARVOZ NONSTOP";
      }
    } catch (error) {
      console.error(error);
      resetPlayer("AUDIO NI OCHIB BO‘LMADI");
    }
  }

  document.addEventListener("click", async event => {
    if (event.target !== playBtn && !playBtn.contains(event.target)) return;

    event.stopImmediatePropagation();

    if (playing && audio) {
      audio.pause();
      playing = false;
      playBtn.textContent = "▶";
      playerStatus.textContent = "EFIR PAUZA HOLATIDA";
      visualizer?.classList.remove("active");
      return;
    }

    if (audio && !audio.ended) {
      try {
        await audio.play();
        playing = true;
        playBtn.textContent = "Ⅱ";
        playerStatus.textContent = "PARVOZ NONSTOP";
        visualizer?.classList.add("active");
        return;
      } catch (error) {
        resetPlayer("QAYTA IJRO ETISH IMKONI BO‘LMADI");
        return;
      }
    }

    await playProgram();
  }, true);

  window.addEventListener("storage", event => {
    if (event.key === ACTIVE_KEY && event.newValue !== "true") {
      resetPlayer("EFIR TO‘XTATILDI");
    }
  });
})();
