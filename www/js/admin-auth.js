(() => {
  const ADMIN_LOGIN = "Sanjar_Fayziy";
  const PASSWORD_HASH = "9a07d22da2d73cb77549ed918dc325a94858cc4f2299b8c4c0ada0023da396d9";
  const SESSION_KEY = "PARVOZ_FM_ADMIN_SESSION";

  if (sessionStorage.getItem(SESSION_KEY) === "active") {
    return;
  }

  document.body.innerHTML = `
    <div id="adminLogin" style="
      min-height:100vh;background:#101010;color:white;
      display:flex;align-items:center;justify-content:center;
      padding:20px;font-family:Arial,sans-serif">
      <form id="adminForm" style="
        width:100%;max-width:360px;background:#1b1b1b;
        padding:28px;border-radius:18px;border:1px solid #444">
        <h2 style="text-align:center;color:#ffed69">PARVOZ FM</h2>
        <p style="text-align:center">ADMIN PANELIGA KIRISH</p>
        <input id="adminLoginInput" placeholder="Login"
          autocomplete="username" required
          style="box-sizing:border-box;width:100%;padding:14px;
          margin:8px 0;background:#292929;color:white;
          border:1px solid #555;border-radius:9px">
        <input id="adminPasswordInput" type="password"
          placeholder="Parol" autocomplete="current-password"
          required style="box-sizing:border-box;width:100%;
          padding:14px;margin:8px 0;background:#292929;
          color:white;border:1px solid #555;border-radius:9px">
        <button type="submit" style="
          width:100%;padding:14px;margin-top:12px;
          background:#ffed69;color:#111;border:0;
          border-radius:9px;font-weight:bold">
          KIRISH
        </button>
        <p id="adminError" style="color:#ff6666;text-align:center"></p>
      </form>
    </div>
  `;

  document.getElementById("adminForm").addEventListener("submit", async e => {
    e.preventDefault();

    const login = document.getElementById("adminLoginInput").value.trim();
    const password = document.getElementById("adminPasswordInput").value;
    const error = document.getElementById("adminError");

    if (login !== ADMIN_LOGIN) {
      error.textContent = "Login yoki parol noto‘g‘ri.";
      return;
    }

const bytes = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, "0")).join("");

    if (hash !== PASSWORD_HASH) {
      error.textContent = "Login yoki parol noto‘g‘ri.";
      return;
    }

    sessionStorage.setItem(SESSION_KEY, "active");
    location.reload();
  });
})();
