const DONAT_KEY = "parvoz_fm_donations";

function getDonations() {
  try {
    return JSON.parse(localStorage.getItem(DONAT_KEY)) || [];
  } catch {
    return [];
  }
}

function formatSum(value) {
  return Number(value).toLocaleString("uz-UZ") + " so‘m";
}

function renderDonations() {
  const donations = getDonations();
  const total = donations.reduce((sum, item) => sum + Number(item.amount), 0);

  const totalElement = document.getElementById("donatTotal");
  const countElement = document.getElementById("donatCount");
  const listElement = document.getElementById("donatList");

  if (totalElement) totalElement.textContent = formatSum(total);
  if (countElement) countElement.textContent = donations.length + " ta tasdiqlangan donat";

  if (!listElement) return;

  if (!donations.length) {
    listElement.innerHTML = `
      <div class="empty">
        <div class="empty-icon">💜</div>
        Hozircha donatlar kiritilmagan.
      </div>`;
    return;
  }

  const ranking = [...donations].sort((a, b) => b.amount - a.amount);

  listElement.innerHTML = ranking.map((item, index) => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 4px;border-bottom:1px solid #ffffff12">
      <div style="display:flex;align-items:center;gap:11px;min-width:0">
        <span style="color:#38bdf8;font-weight:bold">${index + 1}.</span>
        <span style="overflow-wrap:anywhere">${escapeText(item.name)}</span>
      </div>
      <strong style="color:#c084fc;white-space:nowrap">${formatSum(item.amount)}</strong>
    </div>
  `).join("");
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

renderDonations();
