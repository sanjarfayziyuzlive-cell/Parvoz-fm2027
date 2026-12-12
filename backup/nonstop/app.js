const menuBtn = document.getElementById("menuBtn");
const closeMenu = document.getElementById("closeMenu");
const sideMenu = document.getElementById("sideMenu");
const playBtn = document.getElementById("playBtn");
const playerStatus = document.getElementById("playerStatus");
const visualizer = document.querySelector(".visualizer");

let isPlaying = false;

menuBtn.addEventListener("click", () => {
  sideMenu.classList.add("open");
});

closeMenu.addEventListener("click", () => {
  sideMenu.classList.remove("open");
});

document.querySelectorAll(".side-menu a").forEach(link => {
  link.addEventListener("click", () => {
    sideMenu.classList.remove("open");
  });
});

playBtn.addEventListener("click", () => {
  isPlaying = !isPlaying;

  if (isPlaying) {
    playBtn.textContent = "Ⅱ";
    playerStatus.textContent = "PARVOZ FM PLEYERI ISHLAMOQDA";
    visualizer.classList.add("active");
  } else {
    playBtn.textContent = "▶";
    playerStatus.textContent = "TINGLASH UCHUN BOSING";
    visualizer.classList.remove("active");
  }
});
