import { ANIME_PROMPTS } from "./prompts.js";

const CATEGORIES = [
  "All",
  "Classic & Retro",
  "Cyberpunk & Sci-Fi",
  "Dark Fantasy & Mythic",
  "Slice-of-Life & Aesthetic",
  "Artistic & Experimental",
  "Sports & Pop Culture",
  "Favorites"
];
const FAVORITES_KEY = "nanoanime-favorites";
const grid = document.querySelector("#card-grid");
const searchInput = document.querySelector("#style-search");
const categoryList = document.querySelector("#category-list");
const resultCount = document.querySelector("#result-count");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#detail-dialog");
const toast = document.querySelector("#toast");
const favorites = loadFavorites();
let activeCategory = "All";
let activePrompt = null;
let toastTimer;

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved.filter(Number.isInteger) : []);
  } catch (error) {
    console.warn("Could not read saved favorites.", error);
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  } catch (error) {
    console.warn("Could not save favorites.", error);
    showToast("Favorites could not be saved on this device.");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function artSvg(prompt) {
  const palettes = [
    ["#36224d", "#e987c0", "#8ce0df"], ["#192d50", "#79e2ea", "#fc85b5"],
    ["#41243b", "#f0a365", "#d18bff"], ["#253c3c", "#88d6aa", "#f6ca83"],
    ["#402a59", "#a99aff", "#f6a8ce"], ["#523248", "#f3a5b9", "#ffc976"]
  ];
  const [base, glow, accent] = palettes[(prompt.id - 1) % palettes.length];
  const title = escapeHtml(prompt.title);
  const label = escapeHtml(String(prompt.id).padStart(2, "0"));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 370"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="#15131e"/></linearGradient><radialGradient id="halo"><stop stop-color="${glow}" stop-opacity=".85"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><linearGradient id="hair" x2="1" y2="1"><stop stop-color="${accent}"/><stop offset="1" stop-color="${glow}"/></linearGradient></defs><rect width="600" height="370" fill="url(#bg)"/><circle cx="430" cy="122" r="164" fill="url(#halo)" opacity=".8"/><path d="M0 278 122 209l74 42 100-89 95 92 75-58 134 72v102H0Z" fill="#14121e" opacity=".6"/><path d="M64 50h110M425 60h90M370 260h160" stroke="${accent}" stroke-opacity=".28"/><circle cx="473" cy="68" r="2" fill="#fff"/><circle cx="106" cy="131" r="2" fill="${glow}"/><circle cx="525" cy="185" r="3" fill="${accent}"/><path d="M240 370c5-67 29-97 61-97s56 30 61 97" fill="${base}" stroke="${accent}" stroke-opacity=".65" stroke-width="3"/><path d="M271 306c11 19 50 20 62 0l-7-28h-49Z" fill="#eab1a9"/><ellipse cx="301" cy="218" rx="73" ry="88" fill="#f3c4b8"/><path d="M226 218c-7-69 27-118 84-117 58 2 82 44 66 111-15-20-26-44-31-68-22 26-61 43-116 46l-3 28Z" fill="url(#hair)" stroke="${accent}" stroke-width="3"/><path d="M261 221q12-11 24 0m32 0q12-11 24 0" fill="none" stroke="#573c52" stroke-width="4" stroke-linecap="round"/><path d="M287 257q14 10 28 0" fill="none" stroke="#ae637c" stroke-width="2" stroke-linecap="round"/><path d="m251 201-14-14m112 7 15-15" stroke="${accent}" stroke-width="5" stroke-linecap="round"/><text x="26" y="329" fill="#fff" fill-opacity=".92" font-family="system-ui,sans-serif" font-size="21" font-weight="650">${title}</text><text x="27" y="352" fill="${glow}" font-family="system-ui,sans-serif" font-size="10" letter-spacing="3">NANOANIME STUDIO · ${label}</text><text x="520" y="47" fill="${accent}" font-family="serif" font-size="25">✦</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function imageMarkup(prompt, className = "") {
  const path = escapeHtml(prompt.image);
  const fallback = artSvg(prompt);
  return `<img class="${className}" src="${path}" alt="${escapeHtml(prompt.title)} anime style preview" data-fallback="${fallback}">`;
}

function getVisiblePrompts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  return ANIME_PROMPTS.filter((prompt) => {
    const matchesCategory = activeCategory === "All"
      || (activeCategory === "Favorites" ? favorites.has(prompt.id) : prompt.category === activeCategory);
    const searchable = `${prompt.title} ${prompt.category} ${prompt.tags.join(" ")} ${prompt.prompt}`.toLocaleLowerCase();
    return matchesCategory && (!query || searchable.includes(query));
  });
}

function renderCategories() {
  const categories = CATEGORIES.map((category) => {
    const count = category === "All" ? ANIME_PROMPTS.length
      : category === "Favorites" ? favorites.size
        : ANIME_PROMPTS.filter((prompt) => prompt.category === category).length;
    return `<button class="category-pill" type="button" data-category="${escapeHtml(category)}" aria-pressed="${activeCategory === category}">${escapeHtml(category)}<span class="pill-count">${count}</span></button>`;
  }).join("");
  categoryList.innerHTML = categories;
}

function renderCards() {
  const visible = getVisiblePrompts();
  resultCount.textContent = `${visible.length} ${visible.length === 1 ? "style" : "styles"}`;
  emptyState.hidden = visible.length > 0;
  grid.hidden = visible.length === 0;
  grid.innerHTML = visible.map((prompt) => `
    <article class="style-card">
      <button class="card-art" type="button" data-action="details" data-id="${prompt.id}" aria-label="Preview ${escapeHtml(prompt.title)}">
        ${imageMarkup(prompt)}
        <span class="card-number">STYLE ${String(prompt.id).padStart(2, "0")}</span>
      </button>
      <div class="card-actions">
        <button class="icon-button favorite-button" type="button" data-action="favorite" data-id="${prompt.id}" aria-label="${favorites.has(prompt.id) ? "Remove from" : "Add to"} favorites" aria-pressed="${favorites.has(prompt.id)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"></path></svg>
        </button>
      </div>
      <div class="card-body">
        <p class="card-category">${escapeHtml(prompt.category)}</p>
        <h3 class="card-title">${escapeHtml(prompt.title)}</h3>
        <div class="tag-list">${prompt.tags.slice(0, 3).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
        <div class="card-bottom">
          <a class="primary-button card-copy" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" data-action="copy-open" data-id="${prompt.id}">Copy Prompt &amp; Open Gemini <span aria-hidden="true">↗</span></a>
          <button class="copy-only" type="button" data-action="copy" data-id="${prompt.id}" aria-label="Copy ${escapeHtml(prompt.title)} prompt only">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"></path></svg>
          </button>
        </div>
      </div>
    </article>`).join("");
  grid.querySelectorAll("img[data-fallback]").forEach((image) => {
    image.addEventListener("error", () => {
      if (image.dataset.fallback && image.src !== image.dataset.fallback) {
        image.src = image.dataset.fallback;
        image.removeAttribute("data-fallback");
      }
    }, { once: true });
  });
}

function render() {
  renderCategories();
  renderCards();
}

function showToast(message = "Prompt copied! Paste in Gemini (Ctrl+V) and optionally attach your photo.") {
  toast.lastElementChild.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4200);
}

async function copyPrompt(prompt) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(prompt.prompt);
      return true;
    }
  } catch (error) {
    console.warn("Clipboard API unavailable; trying the local fallback.", error);
  }
  const textarea = document.createElement("textarea");
  textarea.value = prompt.prompt;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } finally {
    textarea.remove();
  }
  if (!copied) throw new Error("The browser denied clipboard access. Select and copy the prompt from its details instead.");
  return true;
}

function handleCopy(prompt) {
  copyPrompt(prompt).then(() => {
    showToast();
  }).catch((error) => {
    console.error("Could not copy prompt.", error);
    showToast("Copy failed. Open the style details and copy the prompt manually.");
  });
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  saveFavorites();
  render();
}

function openDetails(prompt) {
  activePrompt = prompt;
  document.querySelector("#modal-art").innerHTML = imageMarkup(prompt);
  const image = document.querySelector("#modal-art img");
  image.addEventListener("error", () => {
    if (image.dataset.fallback) {
      image.src = image.dataset.fallback;
      image.removeAttribute("data-fallback");
    }
  }, { once: true });
  document.querySelector("#modal-title").textContent = prompt.title;
  document.querySelector("#modal-category").textContent = prompt.category;
  document.querySelector("#modal-number").textContent = `STYLE ${String(prompt.id).padStart(2, "0")}`;
  document.querySelector("#modal-tags").innerHTML = prompt.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
  document.querySelector("#modal-prompt").textContent = prompt.prompt;
  dialog.showModal();
}

categoryList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  render();
});
searchInput.addEventListener("input", renderCards);
grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const prompt = ANIME_PROMPTS.find((item) => item.id === Number(button.dataset.id));
  if (!prompt) return;
  if (button.dataset.action === "details") openDetails(prompt);
  if (button.dataset.action === "favorite") toggleFavorite(prompt.id);
  if (button.dataset.action === "copy") handleCopy(prompt);
  if (button.dataset.action === "copy-open") handleCopy(prompt);
});
document.querySelector("#clear-filters").addEventListener("click", () => {
  activeCategory = "All";
  searchInput.value = "";
  render();
});
document.querySelector("#modal-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
document.querySelector("#modal-copy").addEventListener("click", () => {
  if (activePrompt) handleCopy(activePrompt);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

function updateNetworkStatus() {
  const badge = document.querySelector("#network-status");
  const label = badge.lastElementChild;
  const online = navigator.onLine;
  label.textContent = online ? "Offline Ready" : "Offline Mode";
  badge.classList.toggle("is-offline", !online);
}
window.addEventListener("online", updateNetworkStatus);
window.addEventListener("offline", updateNetworkStatus);
updateNetworkStatus();
render();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Service worker registration failed.", error);
      showToast("Offline installation is unavailable in this browser context.");
    });
  });
}
