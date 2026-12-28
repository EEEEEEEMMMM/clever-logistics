const menuButton = document.querySelector("#menuButton");
const menuSheet = document.querySelector("#menuSheet");
const closeMenu = document.querySelector("#closeMenu");
const themeToggle = document.querySelector("#themeToggle");
const progressBar = document.querySelector("#scrollProgress");
const dockLinks = Array.from(document.querySelectorAll(".dock a"));

// Порядок = порядок секций на странице сверху вниз.
// Значение — какая кнопка дока подсвечивается для этой секции.
const sectionToDock = [
  ["problem", "#solution"],
  ["solution", "#solution"],
  ["process", "#solution"],
  ["pricing", "#pricing"],
  ["faq", "#pricing"],
  ["contacts", "#contacts"],
];
const watchedIds = sectionToDock.map(([id]) => id);
const dockTargetById = new Map(sectionToDock);

/* ---------- Мобильный док ---------- */

function setActiveDock(hash) {
  dockLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === hash);
  });
}

// Тап по кнопке подсвечивает её сразу и держит подсветку,
// пока не закончится плавная прокрутка.
let dockLocked = false;
let dockLockTimer = null;

dockLinks.forEach((link) => {
  link.addEventListener("click", () => {
    setActiveDock(link.getAttribute("href") || "#top");
    dockLocked = true;
    window.clearTimeout(dockLockTimer);
    dockLockTimer = window.setTimeout(() => {
      dockLocked = false;
    }, 700);
  });
});

// Активная секция определяется через IntersectionObserver.
// Важно: никаких чтений offsetTop в обработчике scroll — именно они
// заставляли браузер пересчитывать layout на каждом кадре анимации
// и давали рывки на телефоне.
if ("IntersectionObserver" in window) {
  const visible = new Set();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });

      if (dockLocked) return;

      const current = watchedIds.filter((id) => visible.has(id)).pop();
      setActiveDock(current ? dockTargetById.get(current) : "#top");
    },
    { rootMargin: "-80px 0px -55% 0px", threshold: 0 },
  );

  watchedIds.forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

/* ---------- Плавающее меню ---------- */

function setMenu(open) {
  if (!menuSheet) return;
  menuSheet.classList.toggle("is-open", open);
  menuSheet.setAttribute("aria-hidden", String(!open));
  menuButton?.setAttribute("aria-expanded", String(open));
}

menuButton?.addEventListener("click", () => {
  setMenu(!menuSheet.classList.contains("is-open"));
});

closeMenu?.addEventListener("click", () => setMenu(false));

menuSheet?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});

// Клик мимо шторки закрывает её.
document.addEventListener("click", (event) => {
  if (!menuSheet?.classList.contains("is-open")) return;
  if (menuSheet.contains(event.target) || menuButton?.contains(event.target)) return;
  setMenu(false);
});

/* ---------- Тема ---------- */

const savedTheme = (() => {
  try {
    return localStorage.getItem("cl-theme");
  } catch {
    return null;
  }
})();

if (savedTheme === "light") document.body.classList.add("light");

themeToggle?.addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", isLight ? "#F1FFFD" : "#0F172A");
  try {
    localStorage.setItem("cl-theme", isLight ? "light" : "dark");
  } catch {
    /* приватный режим — просто не запоминаем */
  }
});

/* ---------- Прогресс прокрутки + появление кнопки меню ---------- */

// Высота документа кэшируется, чтобы не читать layout на каждом кадре.
let scrollRange = 1;

function measure() {
  scrollRange = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight,
  );
}

let ticking = false;

function onFrame() {
  const y = window.scrollY;
  if (progressBar) {
    progressBar.style.transform = `scaleX(${Math.min(y / scrollRange, 1)})`;
  }
  document.body.classList.toggle("menu-ready", y > 400);
  ticking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onFrame);
  },
  { passive: true },
);

window.addEventListener("resize", measure, { passive: true });

if ("ResizeObserver" in window) {
  new ResizeObserver(measure).observe(document.body);
}

measure();
onFrame();
