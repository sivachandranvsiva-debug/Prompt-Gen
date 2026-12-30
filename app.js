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
const GEMINI_APP_URL = "https://gemini.google.com/app";
const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const IMAGE_MODEL = "gemini-nano-banana-3";
const grid = document.querySelector("#card-grid");
const searchInput = document.querySelector("#style-search");
const categoryList = document.querySelector("#category-list");
const resultCount = document.querySelector("#result-count");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#detail-dialog");
const toast = document.querySelector("#toast");
const apiToggle = document.querySelector("#modal-api-toggle");
const apiPanel = document.querySelector("#api-generation-panel");
const apiKeyInput = document.querySelector("#gemini-api-key");
const apiGenerateButton = document.querySelector("#api-generate");
const apiStatus = document.querySelector("#api-status");
const apiResult = document.querySelector("#api-result");
const generatedImage = document.querySelector("#generated-image");
const generatedImageDownload = document.querySelector("#download-generated-image");
const favorites = loadFavorites();
let activeCategory = "All";
let activePrompt = null;
let toastTimer;
let apiGenerationController = null;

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

const STYLE_PREVIEWS = {
  1: `<defs><linearGradient id="sky" y2="1"><stop stop-color="#55365e"/><stop offset=".55" stop-color="#e77e68"/><stop offset="1" stop-color="#ffc46f"/></linearGradient><pattern id="scan" width="4" height="5" patternUnits="userSpaceOnUse"><path d="M0 4.5h4" stroke="#291b35" stroke-opacity=".3"/></pattern></defs><rect width="600" height="370" fill="url(#sky)"/><circle cx="440" cy="112" r="64" fill="#ffd58d"/><path d="m0 255 125-88 85 72 106-114 105 112 74-57 105 63v127H0Z" fill="#493856" stroke="#171727" stroke-width="8"/><path d="M0 290 130 225l115 76 110-80 95 50 85-54 65 34v119H0Z" fill="#252637" stroke="#171727" stroke-width="8"/><path d="M230 370q6-75 72-75t72 75" fill="#d95956" stroke="#171727" stroke-width="8"/><path d="M274 303h58l-5-42h-48Z" fill="#edb28a" stroke="#171727" stroke-width="5"/><path d="M255 249q-8-73 47-80 64-7 73 64l-16 32-98 1Z" fill="#e9b38e" stroke="#171727" stroke-width="7"/><path d="M252 245q-8-66 37-81l-17 42 39-48 8 38 40-28q33 28 16 80l-18-32-14-36q-35 33-88 37Z" fill="#252637" stroke="#171727" stroke-width="7"/><path d="M272 248q12-9 23 0m28 0q12-9 23 0" fill="none" stroke="#302239" stroke-width="5"/><path d="M0 0h600v370H0Z" fill="url(#scan)"/><path d="M4 0v370M596 0v370" stroke="#5bf2e9" stroke-opacity=".14" stroke-width="3"/>`,
  2: `<defs><linearGradient id="night" y2="1"><stop stop-color="#080c21"/><stop offset="1" stop-color="#19102d"/></linearGradient><linearGradient id="neon"><stop stop-color="#ff47cc"/><stop offset="1" stop-color="#54f6ff"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="600" height="370" fill="url(#night)"/><circle cx="300" cy="192" r="113" fill="#ff35c6" opacity=".14" filter="url(#glow)"/><path d="M0 244h600" stroke="url(#neon)" stroke-width="3" filter="url(#glow)"/><path d="m0 244 600 0M40 370 292 244m60 126L308 244M190 370l90-126m190 126L324 244M0 280h600M0 321h600M0 358h600" fill="none" stroke="#54ecff" stroke-opacity=".6" stroke-width="2"/><path d="M0 177h55v67H0m75-98h63v98H75m81-53h46v53h-46m235-94h69v94h-69m91-122h68v122h-68m88 22h52v-72h-52" fill="#101426" stroke="#ff4bcf" stroke-width="3"/><path d="M70 244v-84m34 84v-41m334 41v-95m33 95v-51" stroke="#59f5ff" stroke-width="3" filter="url(#glow)"/><path d="M260 370q10-70 40-70t40 70" fill="#131528" stroke="#ff4bcf" stroke-width="4"/><path d="M269 282q-6-44 31-48 41-4 44 44l-9 22-57 1Z" fill="#d6b7cd" stroke="#14142a" stroke-width="5"/><path d="M263 276q-4-43 31-48l-8 22 28-25q32 10 34 48l-14-13-10-24q-20 21-55 28Z" fill="#17152d"/><path d="m467 58 38 0m-19-19v38" stroke="#fff" stroke-width="2" opacity=".85" filter="url(#glow)"/><circle cx="486" cy="58" r="17" fill="none" stroke="#ff4bcf" opacity=".8"/>`,
  3: `<defs><linearGradient id="pastel" y2="1"><stop stop-color="#f8bfdc"/><stop offset="1" stop-color="#b9a6e8"/></linearGradient><radialGradient id="dream"><stop stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="9"/></filter></defs><rect width="600" height="370" fill="url(#pastel)"/><circle cx="300" cy="172" r="169" fill="url(#dream)"/><g fill="#fff3fb" opacity=".78"><path d="M90 73v34m-17-17h34m-29-12 24 24m0-24-24 24"/><path d="M494 111v42m-21-21h42m-36-15 30 30m0-30-30 30"/><path d="M142 219v25m-13-12h26m-22-9 18 18m0-18-18 18"/></g><g fill="#ffebf5" opacity=".85"><path d="M197 85q-30 15-12 42 26-10 12-42m4 43q22-23 42-7-10 26-42 7"/><path d="M432 208q-28 15-11 38 24-9 11-38m4 39q19-22 37-7-9 24-37 7"/><path d="M82 187q-22 12-9 31 19-7 9-31m3 32q16-17 29-5-7 18-29 5"/></g><ellipse cx="303" cy="210" rx="112" ry="130" fill="#fff" opacity=".2" filter="url(#soft)"/><path d="M196 370q10-116 106-116t107 116" fill="#9379bd"/><path d="M260 292q43 38 86 0l-7-40h-70Z" fill="#f3c6d6"/><ellipse cx="303" cy="187" rx="76" ry="94" fill="#ffe0d9"/><path d="M227 187q-8-90 77-96 82 1 77 99l-20-23-18-41q-31 31-104 42l-3 40Z" fill="#483a68"/><path d="M260 192q14-18 29 0m27 0q15-18 29 0" fill="none" stroke="#684d81" stroke-width="6" stroke-linecap="round"/><path d="M279 231q23 20 47 0" fill="none" stroke="#dc799f" stroke-width="3" stroke-linecap="round"/>`,
  4: `<rect width="600" height="370" fill="#ddd9cb"/><path d="M0 30 600 230M0 105 600 305M40 0 0 41m134-41L0 134m272-134L0 272m430-272L50 370m510-370L180 370m420-210L380 370" stroke="#171923" stroke-width="5"/><path d="m0 0 183 0-183 184Zm600 0v154L446 0Z" fill="#ee413e"/><path d="m0 276 171-171 81 82L95 344Zm600 94H390l210-211Z" fill="#2561a7"/><path d="m212 0 70 0-64 75-36-22Zm188 370h-65l65-74 39 36Z" fill="#ffd34e"/><path d="m218 142 54-57 37 32 36-36 37 41-20 109-68 53-65-57Z" fill="#bac4c6" stroke="#11131b" stroke-width="11" stroke-linejoin="round"/><path d="m236 159 43-42 26 25 36-34 25 31-14 80-47 34-48-41Z" fill="#f1f0df" stroke="#11131b" stroke-width="7" stroke-linejoin="round"/><path d="m269 176 28-7 19 13 30-10-8 27-32 10-34-10Z" fill="#e83d3f" stroke="#11131b" stroke-width="6"/><path d="m294 229 32 0m-50 34-18 29m115-27 21 24" stroke="#11131b" stroke-width="8"/><path d="m414 50 45-18m-33 42 59-9M88 225l65-22M80 252l43-10" stroke="#f4b52e" stroke-width="8"/>`,
  5: `<defs><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.7" fill="#111"/></pattern><pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><path d="M0 0v8" stroke="#222" stroke-width="2"/></pattern><radialGradient id="tone"><stop stop-color="#fff"/><stop offset=".48" stop-color="#ddd"/><stop offset="1" stop-color="#777"/></radialGradient></defs><rect width="600" height="370" fill="#f5f4ef"/><circle cx="300" cy="180" r="166" fill="url(#tone)"/><circle cx="300" cy="180" r="166" fill="url(#dots)" opacity=".55"/><path d="M0 0h237L55 370H0Zm600 44L418 370h-94L505 0h95Z" fill="#101010"/><path d="M0 269 111 0h38L39 370H0Zm519 0L600 102v61l-87 207h-37Z" fill="url(#hatch)" opacity=".9"/><path d="M202 370q9-102 99-102t98 102" fill="#222"/><path d="M264 286q37 28 76 0l-7-38h-62Z" fill="#d6d6d3"/><ellipse cx="303" cy="188" rx="73" ry="93" fill="#eee" stroke="#111" stroke-width="6"/><path d="M230 185q-6-85 73-91 74 5 74 92l-25-31-18-36q-31 34-98 41l-3 35Z" fill="#161616"/><path d="M250 183q18-20 35 0m34 0q17-20 35 0" fill="none" stroke="#111" stroke-width="7"/><path d="M279 229q24 18 49-2" fill="none" stroke="#333" stroke-width="3"/><path d="M251 211l14 7m80-7-14 7m-74 10 11 5m72-5-11 5" stroke="#111" stroke-width="2"/>`,
  6: `<defs><linearGradient id="holo" x2="1" y2="1"><stop stop-color="#ff94d1"/><stop offset=".32" stop-color="#8ef4ec"/><stop offset=".65" stop-color="#b1a0ff"/><stop offset="1" stop-color="#ffe780"/></linearGradient><radialGradient id="shine"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><filter id="bloom"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="600" height="370" fill="#382a58"/><circle cx="300" cy="183" r="160" fill="url(#holo)" opacity=".17"/><path d="M54 282C180 84 411 342 545 94M32 127c160 226 353-83 534 153" fill="none" stroke="url(#holo)" stroke-width="20" stroke-linecap="round" opacity=".45"/><path d="M54 282C180 84 411 342 545 94M32 127c160 226 353-83 534 153" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"/><path d="m118 67 11 27 28 2-22 17 7 28-24-16-24 16 7-28-22-17 28-2Zm366 129 8 19 21 2-16 13 5 20-18-11-18 11 5-20-16-13 21-2Z" fill="#fff2a5" stroke="#fff" stroke-width="2" filter="url(#bloom)"/><path d="M196 370q11-95 107-95t102 95" fill="url(#holo)" stroke="#ffb5e5" stroke-width="4"/><path d="M270 304q32 32 67 0l-7-42h-54Z" fill="#ffc7df"/><ellipse cx="303" cy="202" rx="72" ry="88" fill="#ffdfd5"/><path d="M230 205q-8-86 73-90 73 3 73 92l-24-25-10-43q-35 31-104 39l-2 35Z" fill="url(#holo)" stroke="#fff" stroke-width="4"/><path d="M257 203q15-15 29 0m33 0q15-15 29 0" fill="none" stroke="#744d9a" stroke-width="5"/><circle cx="252" cy="111" r="28" fill="url(#shine)"/><circle cx="395" cy="260" r="16" fill="url(#shine)"/><path d="M110 245c20-29 55-22 56 1 2 25-35 42-35 42s-39-21-34-43c2-13 8-18 13 0Z" fill="#ff83bf" stroke="#fff" stroke-width="2" opacity=".85"/>`,
  7: `<defs><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="12" result="noise"/><feColorMatrix in="noise" type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .12"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter><filter id="wash"><feGaussianBlur stdDeviation="17"/></filter></defs><rect width="600" height="370" fill="#eee1c5"/><rect width="600" height="370" fill="#f1e7d2" filter="url(#paper)"/><g filter="url(#wash)" opacity=".55"><path d="M-20 72q130-83 246 23t-10 69Q68 124-20 181Z" fill="#c68f73"/><path d="M369-16q134 66 242 28v152q-99-33-158-8t-84-50Z" fill="#9eaa7a"/><path d="M53 324q136-114 236-28t-22 115H0Z" fill="#d29a83"/></g><path d="M0 264q88-65 164-12 47-48 111-5 72-74 142-18 90-52 183 11v130H0Z" fill="#9da47c" opacity=".8"/><path d="M0 306q106-62 183-11 90-53 164-1 116-54 253 6v70H0Z" fill="#bd9879" opacity=".7"/><path d="M206 370q12-91 99-91t97 91" fill="#7e8d70" stroke="#756b59" stroke-width="3" opacity=".9"/><path d="M270 302q32 28 66 0l-7-38h-52Z" fill="#d3a18a"/><ellipse cx="303" cy="202" rx="72" ry="87" fill="#f0cbb2" stroke="#807365" stroke-width="2"/><path d="M231 203q-5-82 74-89 73 5 73 91l-25-23-13-39q-32 31-103 40l-2 29Z" fill="#716a58"/><path d="M257 205q15-13 28 0m36 0q14-13 28 0" fill="none" stroke="#61534f" stroke-width="4" stroke-linecap="round"/><path d="M281 233q21 14 43 0" fill="none" stroke="#bc827a" stroke-width="3" stroke-linecap="round"/><path d="M103 236q36-88 75-89m245 26q34 11 53 53" fill="none" stroke="#637d58" stroke-width="5" opacity=".7"/>`,
  8: `<defs><radialGradient id="fire"><stop stop-color="#fff987"/><stop offset=".38" stop-color="#ff9d24"/><stop offset="1" stop-color="#e8321c" stop-opacity="0"/></radialGradient></defs><rect width="600" height="370" fill="#211324"/><circle cx="300" cy="190" r="228" fill="url(#fire)"/><path d="m300 17 35 83 63-70-17 99 97-38-62 80 103 11-94 39 84 67-108-22 24 99-71-75-45 86-9-103-85 62 44-96-104 8 88-56-70-75 99 25Z" fill="#ff851f" stroke="#ffdf69" stroke-width="6"/><path d="m300 65 30 65 49-49-12 73 71-28-46 60 76 8-70 30 62 49-80-17 17 73-51-55-33 64-7-77-64 45 32-70-76 6 65-42-51-55 73 18Z" fill="#ffe04f"/><path d="M0 15 213 157m-193-91 186 121M7 162l179 41M600 28 389 158m201-83L402 184m196 24-185 13M104 0l119 123M516 0 385 131" stroke="#fff3b1" stroke-width="5" opacity=".7"/><path d="M228 370q9-81 73-81t74 81" fill="#2c1c31" stroke="#101016" stroke-width="8"/><path d="M273 303q31 23 61 0l-8-39h-47Z" fill="#e6a079"/><path d="M230 218q-6-68 73-77 72 5 73 77l-20 42-101-1Z" fill="#efb392" stroke="#17111e" stroke-width="7"/><path d="M225 218q-4-68 55-77l-11 35 50-42 6 33 40-13q23 33 10 78l-22-27-14-35q-41 30-108 36l-2 33Z" fill="#17111e"/><path d="M253 221q17-17 32 0m34 0q17-17 32 0" fill="none" stroke="#342033" stroke-width="6"/>`,
  9: `<defs><pattern id="pixels" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0h24v24H0z" fill="none" stroke="#111b35" stroke-width="1"/></pattern></defs><rect width="600" height="370" fill="#172c53" shape-rendering="crispEdges"/><path d="M0 72h72V48h72V24h96v24h48V24h96v24h72v24h72v24h72v24H0Z" fill="#344e7d" shape-rendering="crispEdges"/><path d="M0 264h72v-24h48v24h72v-48h72v24h48v-48h72v48h48v-24h72v48h96v106H0Z" fill="#10203d" shape-rendering="crispEdges"/><path d="M48 288h24v-24h24v24h24v24H96v24H72v-24H48Zm432-96h24v-24h24v24h24v24h-24v24h-24v-24h-24Z" fill="#f7cf65" shape-rendering="crispEdges"/><path d="M216 370v-48h24v-24h24v-24h72v24h24v24h24v48" fill="#6ba6c4" shape-rendering="crispEdges"/><path d="M240 278v-48h24v-48h24v-24h48v24h24v48h24v48h-24v24h-96v-24Z" fill="#efb68a" shape-rendering="crispEdges"/><path d="M240 230v-48h24v-24h24v-24h72v24h24v48h-24v-24h-24v-24h-24v24h-48v24h-24v24Z" fill="#263659" shape-rendering="crispEdges"/><path d="M264 230h24v24h-24Zm72 0h24v24h-24Zm-48 48h48v12h-48Z" fill="#17243d" shape-rendering="crispEdges"/><path d="M0 0h600v370H0Z" fill="url(#pixels)" shape-rendering="crispEdges"/><path d="M68 120h24v24H68Zm434 7h24v24h-24ZM168 43h24v24h-24Z" fill="#e6eef7" shape-rendering="crispEdges"/>`,
  10: `<defs><radialGradient id="nebula"><stop stop-color="#457e78"/><stop offset=".52" stop-color="#25425b"/><stop offset="1" stop-color="#111525"/></radialGradient><pattern id="crt" width="3" height="5" patternUnits="userSpaceOnUse"><path d="M0 4h3" stroke="#071018" stroke-opacity=".36"/></pattern><linearGradient id="visor" x2="0" y2="1"><stop stop-color="#9ad0bd"/><stop offset=".48" stop-color="#466f72"/><stop offset="1" stop-color="#d49b58"/></linearGradient></defs><rect width="600" height="370" fill="url(#nebula)"/><g fill="#f5dda0"><circle cx="78" cy="58" r="2"/><circle cx="143" cy="112" r="1.5"/><circle cx="501" cy="68" r="2"/><circle cx="450" cy="156" r="1.5"/><circle cx="88" cy="206" r="1.5"/><circle cx="531" cy="265" r="2"/><circle cx="168" cy="302" r="1"/></g><path d="M52 170q91-99 172 0t165 0q75-93 158-22v75q-80-49-158 18t-164-1q-85-59-173 3Z" fill="#bf8360" opacity=".22"/><circle cx="479" cy="112" r="39" fill="none" stroke="#d7a55e" stroke-width="2" opacity=".75"/><circle cx="479" cy="112" r="29" fill="#d7a55e" opacity=".12"/><path d="M216 370q5-86 84-86t85 86" fill="#536f6d" stroke="#172029" stroke-width="8"/><path d="m263 276 8-43q-22-24-15-72 7-58 45-65 42 6 48 65 5 44-18 73l8 42-32 18Z" fill="#a2aaa0" stroke="#18212b" stroke-width="8" stroke-linejoin="round"/><path d="M258 171q5-55 45-59 40 4 46 59l-14 34h-62Z" fill="url(#visor)" stroke="#18212b" stroke-width="6"/><path d="M267 158q35-23 73 0" fill="none" stroke="#e7c37e" stroke-width="5" opacity=".8"/><path d="m270 236 30 12 35-12m-47 47 15 23 17-23" fill="none" stroke="#d5a25e" stroke-width="4"/><path d="M0 0h600v370H0Z" fill="url(#crt)"/>`
};
const PREVIEW_ASSETS = {};

const EXTENDED_PREVIEW_STYLES = {
  11: { colors: ["#111629", "#38E5E8", "#F348B8"], scene: "city", hero: "hood", finish: "rain" },
  12: { colors: ["#243A4A", "#C9F5F0", "#64798D"], scene: "tech", hero: "android", finish: "chrome" },
  13: { colors: ["#17172F", "#7DE8FF", "#F05ACD"], scene: "glitch", hero: "hologram", finish: "glitch" },
  14: { colors: ["#102238", "#E0C69A", "#547D9B"], scene: "cockpit", hero: "pilot", finish: "stars" },
  15: { colors: ["#071F38", "#62F2D2", "#2B74A2"], scene: "nebula", hero: "oracle", finish: "glow" },
  16: { colors: ["#20243A", "#F3C56A", "#59C5C9"], scene: "street", hero: "streetwear", finish: "rain" },
  17: { colors: ["#3A164F", "#FF54B8", "#24163D"], scene: "synth", hero: "rider", finish: "scan" },
  18: { colors: ["#182F3A", "#8FE8D1", "#D57A55"], scene: "shrine", hero: "guardian", finish: "glow" },
  19: { colors: ["#282246", "#FF78D4", "#54C8F5"], scene: "stage", hero: "idol", finish: "glitch" },
  20: { colors: ["#111A36", "#F7D18A", "#687DC2"], scene: "orbit", hero: "captain", finish: "stars" },
  21: { colors: ["#171B39", "#B6A9E8", "#8E334D"], scene: "moon", hero: "oni", finish: "mist" },
  22: { colors: ["#291A2B", "#D18B73", "#672D48"], scene: "gothic", hero: "sorcerer", finish: "grain" },
  23: { colors: ["#1B2A45", "#FFD276", "#76BFE1"], scene: "foxfire", hero: "kitsune", finish: "glow" },
  24: { colors: ["#39251F", "#F1A45D", "#53606D"], scene: "dragon", hero: "knight", finish: "embers" },
  25: { colors: ["#20372D", "#B8D581", "#708B5D"], scene: "forest", hero: "familiar", finish: "paper" },
  26: { colors: ["#2C192E", "#DF9B73", "#6F2345"], scene: "ballroom", hero: "vampire", finish: "grain" },
  27: { colors: ["#243251", "#F3D28B", "#A9C6D9"], scene: "wings", hero: "valkyrie", finish: "glow" },
  28: { colors: ["#102A43", "#65D7DB", "#263F76"], scene: "ocean", hero: "oracle", finish: "mist" },
  29: { colors: ["#392D25", "#E9B75F", "#66533F"], scene: "ruins", hero: "hunter", finish: "grain" },
  30: { colors: ["#492E1D", "#F3C55C", "#211B2C"], scene: "eclipse", hero: "myth", finish: "embers" },
  31: { colors: ["#687B8B", "#D4C7BC", "#334552"], scene: "window", hero: "daydreamer", finish: "rain" },
  32: { colors: ["#F2B762", "#FFF0B4", "#658A5C"], scene: "bicycle", hero: "cyclist", finish: "grain" },
  33: { colors: ["#694C3E", "#E6B876", "#302D37"], scene: "cafe", hero: "barista", finish: "sketch" },
  34: { colors: ["#ECAFC6", "#FFF0D7", "#895D83"], scene: "blossom", hero: "romantic", finish: "petals" },
  35: { colors: ["#554461", "#E9B9A5", "#29283C"], scene: "bedroom", hero: "dreamer", finish: "film" },
  36: { colors: ["#657A8D", "#E9D3A5", "#334553"], scene: "train", hero: "passenger", finish: "motion" },
  37: { colors: ["#473D48", "#D6A27D", "#20212A"], scene: "film", hero: "actor", finish: "film" },
  38: { colors: ["#B4CBE3", "#F8D8E5", "#817BAE"], scene: "clouds", hero: "picnicker", finish: "soft" },
  39: { colors: ["#332A42", "#FFB968", "#D66B65"], scene: "market", hero: "traveler", finish: "glow" },
  40: { colors: ["#42624B", "#B5C98B", "#D8B68B"], scene: "garden", hero: "botanist", finish: "paper" },
  41: { colors: ["#E6E0D3", "#252525", "#76736D"], scene: "ink", hero: "minimal", finish: "ink" },
  42: { colors: ["#362B60", "#91E9EB", "#E6A7D3"], scene: "prism", hero: "prism", finish: "glass" },
  43: { colors: ["#B7554D", "#F1C86D", "#334D71"], scene: "collage", hero: "collage", finish: "paper" },
  44: { colors: ["#748F9B", "#D9C9A1", "#645E7D"], scene: "floating", hero: "gardener", finish: "soft" },
  45: { colors: ["#6E8D76", "#F2C879", "#B97570"], scene: "impression", hero: "painter", finish: "brush" },
  46: { colors: ["#F2D44D", "#E34B4B", "#294F98"], scene: "pop", hero: "graphic", finish: "halftone" },
  47: { colors: ["#2F4D6A", "#D89C75", "#795B7B"], scene: "exposure", hero: "double", finish: "grain" },
  48: { colors: ["#244964", "#E8B94F", "#8D4E78"], scene: "glass", hero: "ornate", finish: "glass" },
  49: { colors: ["#DDD9D0", "#383838", "#98938C"], scene: "charcoal", hero: "study", finish: "charcoal" },
  50: { colors: ["#152F56", "#75D6C8", "#AA74B6"], scene: "aurora", hero: "ink", finish: "ink" },
  51: { colors: ["#173C4C", "#F2CB61", "#D85B46"], scene: "stadium", hero: "striker", finish: "stadium" },
  52: { colors: ["#374E62", "#F1A94D", "#D95D54"], scene: "skate", hero: "skater", finish: "motion" },
  53: { colors: ["#182C55", "#55E1E9", "#F05BB4"], scene: "court", hero: "basketball", finish: "glow" },
  54: { colors: ["#33374B", "#F5CB65", "#E94C3D"], scene: "race", hero: "racer", finish: "motion" },
  55: { colors: ["#231E43", "#A995FF", "#54D7E5"], scene: "esports", hero: "gamer", finish: "glitch" },
  56: { colors: ["#342547", "#F5BD72", "#E778A9"], scene: "dance", hero: "dancer", finish: "glow" },
  57: { colors: ["#142B52", "#F3CF59", "#E97986"], scene: "arcade", hero: "pixel", finish: "pixel" },
  58: { colors: ["#3A2057", "#FF9ED8", "#7DE8E1"], scene: "concert", hero: "singer", finish: "glow" },
  59: { colors: ["#34464D", "#EAB96A", "#61A9B6"], scene: "parkour", hero: "runner", finish: "motion" },
  60: { colors: ["#233D57", "#E9D7A7", "#C65B62"], scene: "fencing", hero: "fencer", finish: "ink" }
};

const PREVIEW_SCENES = {
  city: `<path d="M0 263h68v-91h52v91h39V127h72v136h36V93h77v170h39V151h72v112h43V112h71v258H0Z" fill="$S"/><path d="M85 188h12m40 34h12m69-67h12m52 54h12m67-83h12m61 103h12m58-60h12" stroke="$A" stroke-width="5"/>`,
  tech: `<circle cx="300" cy="174" r="140" fill="none" stroke="$A" stroke-opacity=".35" stroke-width="2"/><path d="M55 80h85v45h45m360-22h-76v60h-48M0 294h113v-51h56m431-38h-92v46h-62" fill="none" stroke="$A" stroke-width="3"/><circle cx="300" cy="174" r="88" fill="$H" opacity=".16"/>`,
  glitch: `<path d="M0 78h187v22H0m262 39h338v25H262M0 246h219v18H0m328 38h272v25H328" fill="$A" opacity=".6"/><path d="M66 31h57v22H66m330 86h90v20h-90M129 302h101v21H129" fill="$H" opacity=".7"/>`,
  cockpit: `<path d="M27 280Q46 56 300 30q254 26 273 250M82 282Q103 101 300 79q197 22 218 203" fill="none" stroke="$A" stroke-width="4"/><path d="M0 285h600M300 37v74M69 163l81 24m300-24-81 24" stroke="$H" stroke-opacity=".65" stroke-width="3"/>`,
  nebula: `<circle cx="115" cy="116" r="74" fill="$A" opacity=".17"/><circle cx="480" cy="180" r="112" fill="$H" opacity=".19"/><path d="M0 200q110-94 208 0t199 0q91-90 193 0v92q-102-76-193 0t-199 0Q105 213 0 292Z" fill="$A" opacity=".22"/>`,
  street: `<path d="M0 222h60v-91h68v91h48V81h73v141h31V117h66v105h37V59h82v163h43v-98h92v246H0Z" fill="$S"/><path d="M55 230h482M0 318h600" stroke="$A" stroke-opacity=".48" stroke-width="3"/>`,
  synth: `<circle cx="300" cy="152" r="92" fill="$A" opacity=".75"/><path d="M0 207h600M0 231h600M0 258h600M0 291h600M0 334h600M300 207 18 370m282-163L127 370m173-163-62 163m62-163 62 163m-62-163 173 163m-173-163 282 163" fill="none" stroke="$H" stroke-width="3"/>`,
  shrine: `<path d="M70 128h460m-36 0v20H106v-20m-10 20v132m398-132v132M59 280h482M124 105h352l-45-32H169Z" fill="none" stroke="$A" stroke-width="10" stroke-linejoin="round"/><path d="M165 192v74m270-74v74" stroke="$H" stroke-width="5"/>`,
  stage: `<path d="M87 0 278 261M513 0 322 261M175 0l124 245M425 0 301 245" fill="$A" opacity=".2"/><circle cx="86" cy="31" r="15" fill="$A"/><circle cx="514" cy="31" r="15" fill="$H"/><path d="M0 290h600v80H0Z" fill="$S"/><path d="M75 299h450" stroke="$A" stroke-width="4"/>`,
  orbit: `<circle cx="460" cy="125" r="68" fill="$A" opacity=".72"/><ellipse cx="460" cy="125" rx="125" ry="33" fill="none" stroke="$H" stroke-width="4" transform="rotate(-24 460 125)"/><path d="m65 98 72 22-72 23 18-23Zm335 116 44 14-44 15 11-15Z" fill="$A"/>`,
  moon: `<circle cx="460" cy="104" r="76" fill="$A"/><circle cx="490" cy="82" r="72" fill="$S"/><path d="M0 260q133-62 266 0t334 0v110H0Z" fill="$S"/><path d="M0 280q132-46 266 0t334 0" fill="none" stroke="$H" stroke-opacity=".55" stroke-width="3"/>`,
  gothic: `<path d="M34 270V133q34-104 68 0v137m50 0V94q45-127 90 0v176m166 0V94q45-127 90 0v176m51 0V133q34-104 68 0v137" fill="$S" stroke="$A" stroke-width="4"/><path d="M85 130v-76m163 45V31m179 45V31m87 68V54" stroke="$H" stroke-width="4"/>`,
  foxfire: `<path d="M78 262q-45-73 21-105 55-26 68 44-37-29-58 3-18 28 8 58m293 0q45-73-21-105-55-26-68 44 37-29 58 3 18 28-8 58" fill="none" stroke="$A" stroke-width="13" stroke-linecap="round"/><circle cx="97" cy="129" r="12" fill="$H"/><circle cx="493" cy="129" r="12" fill="$H"/>`,
  dragon: `<path d="M0 223q98-103 191 0t204 0q100-104 205 0v147H0Z" fill="$S"/><path d="m360 170 88-76 21 67 83-24-67 88 92 34-118 8-58 69-14-95Z" fill="$A" opacity=".72"/><path d="m390 206 20 18m37-39 18 18m-5 50 21 13" stroke="$H" stroke-width="5"/>`,
  forest: `<path d="m34 270 65-147 66 147m-29 0 73-188 74 188m62 0 68-166 69 166m-20 0 73-142 72 142" fill="$S" stroke="$A" stroke-width="5" stroke-linejoin="round"/><circle cx="150" cy="115" r="5" fill="$H"/><circle cx="405" cy="98" r="6" fill="$H"/>`,
  ballroom: `<path d="M0 0h94v370H0m506-370h94v370h-94" fill="$S"/><path d="M35 0q30 82 0 164t0 206m530-370q-30 82 0 164t0 206" fill="none" stroke="$A" stroke-width="8"/><path d="M256 42v41m-44 0h88m-68 0 24 31 24-31" fill="none" stroke="$H" stroke-width="4"/>`,
  wings: `<path d="M287 231Q73 83 63 192q22 96 205 105-158-57-126-84 47-10 145 38m26-20Q527 83 537 192q-22 96-205 105 158-57 126-84-47-10-145 38" fill="$A" opacity=".62" stroke="$H" stroke-width="3"/>`,
  ocean: `<path d="M0 236q55-52 110 0t110 0q55-52 110 0t110 0q55-52 110 0t110 0v134H0Z" fill="$S"/><path d="M0 278q55-52 110 0t110 0q55-52 110 0t110 0q55-52 110 0t110 0" fill="none" stroke="$A" stroke-width="6"/><circle cx="92" cy="125" r="7" fill="$H"/><circle cx="518" cy="171" r="5" fill="$H"/>`,
  ruins: `<path d="M64 286V153q0-98 77-98t77 98v133m164 0V153q0-98 77-98t77 98v133M34 287h532M90 164h103m214 0h103" fill="none" stroke="$A" stroke-width="14"/><path d="M0 309h600v61H0Z" fill="$S"/>`,
  eclipse: `<circle cx="430" cy="123" r="89" fill="$A"/><circle cx="464" cy="103" r="83" fill="$S"/><path d="M430 15v-15m0 246v-20m-122-103h-40m324 0h-40m-208-86-27-27m228 228-27-27m-174 0-27 27m228-228-27 27" stroke="$H" stroke-width="5"/>`,
  window: `<path d="M50 38h500v294H50Zm250 0v294M50 183h500" fill="none" stroke="$A" stroke-width="9"/><path d="m115 62-24 75m85-75-24 75m348-75-24 75m-52-75-24 75M170 220l-24 75m363-75-24 75" stroke="$H" stroke-opacity=".7" stroke-width="4"/>`,
  bicycle: `<circle cx="450" cy="104" r="58" fill="$A"/><path d="M0 267q137-93 278 0t322 0v103H0Z" fill="$S"/><circle cx="195" cy="281" r="57" fill="none" stroke="$H" stroke-width="5"/><circle cx="388" cy="281" r="57" fill="none" stroke="$H" stroke-width="5"/><path d="m195 281 75-90 45 90h-120l57-66 136 66" fill="none" stroke="$A" stroke-width="6"/>`,
  cafe: `<path d="M48 51h504v195H48Z" fill="$S" stroke="$A" stroke-width="6"/><path d="M299 52v193M49 148h502" stroke="$H" stroke-width="4"/><path d="M217 286h125l-13 51h-99Z" fill="$A"/><path d="M342 299h24q18 0 10 20-8 20-34 13" fill="none" stroke="$A" stroke-width="7"/><path d="M245 277q-20-26 0-42m37 42q-20-26 0-42" fill="none" stroke="$H" stroke-width="4"/>`,
  blossom: `<path d="M45 77q132 80 239 22t271 36M226 112q-47-49-86-43m205 26q34-59 81-54" fill="none" stroke="$S" stroke-width="13" stroke-linecap="round"/><g fill="$A"><circle cx="116" cy="67" r="12"/><circle cx="132" cy="90" r="12"/><circle cx="98" cy="94" r="12"/><circle cx="420" cy="83" r="12"/><circle cx="438" cy="105" r="12"/><circle cx="400" cy="107" r="12"/></g><path d="M82 140q-22 18 0 34 22-16 0-34m386 9q-22 18 0 34 22-16 0-34" fill="$H"/>`,
  bedroom: `<path d="M52 256h496v92H52Zm35-18v-96q0-30 35-30h78q34 0 34 30v96m31-100h161v100" fill="$S" stroke="$A" stroke-width="5"/><path d="M130 112V54m-31 0h62m-46 0 15-26 15 26" stroke="$H" stroke-width="5"/><circle cx="435" cy="75" r="4" fill="$H"/><circle cx="476" cy="100" r="3" fill="$H"/>`,
  train: `<path d="M44 47h512v210H44Z" fill="$S" stroke="$A" stroke-width="8"/><path d="M300 48v209m-255-96h511" stroke="$H" stroke-width="4"/><path d="M0 306h600m-560 23h520m-468 22h416" stroke="$A" stroke-width="5"/><path d="m56 74 75 0m-96 35 113 0m337-34 72 0m-96 36 110 0" stroke="$H" stroke-width="3"/>`,
  film: `<circle cx="300" cy="178" r="124" fill="none" stroke="$A" stroke-width="3" stroke-dasharray="14 9"/><path d="M0 287h600M0 303h600m0-270H0" stroke="$H" stroke-opacity=".3" stroke-width="3"/><circle cx="470" cy="89" r="34" fill="$A" opacity=".38"/><path d="M51 71h83m-83 19h55m363 162h72" stroke="$A" stroke-width="4"/>`,
  clouds: `<path d="M34 238q0-50 52-50 8-66 73-45 47-58 96 0 56-17 63 40 57-40 96 5 71-45 111 27 55 5 51 49H34Z" fill="$A" opacity=".7"/><path d="M0 299q90-30 180 0t180 0q120-34 240 0v71H0Z" fill="$S"/><circle cx="105" cy="81" r="36" fill="$H" opacity=".7"/>`,
  market: `<path d="M65 70h78v132H65m190-132h78v132h-78m190-132h78v132h-78" fill="$S" stroke="$A" stroke-width="5"/><path d="M53 82h102m138 0h102m138 0h102" stroke="$H" stroke-width="6"/><path d="M104 202v75m179-75v75m179-75v75" stroke="$A" stroke-width="4"/><circle cx="104" cy="135" r="20" fill="$A" opacity=".4"/><circle cx="283" cy="135" r="20" fill="$A" opacity=".4"/><circle cx="462" cy="135" r="20" fill="$A" opacity=".4"/>`,
  garden: `<path d="M65 370q15-113 0-212m0 121q-70-56-46-93 49 9 46 93m0 30q72-65 91-25-10 53-91 56m360 30q-15-113 0-212m0 121q70-56 46-93-49 9-46 93m0 30q-72-65-91-25 10 53 91 56" fill="none" stroke="$A" stroke-width="8" stroke-linecap="round"/><circle cx="300" cy="98" r="42" fill="$H" opacity=".4"/>`,
  ink: `<path d="M0 69q117 21 204 0t198 0q89 25 198 0M48 302q92-30 173 0t176 0q93-28 171 0" fill="none" stroke="$A" stroke-width="13" stroke-linecap="round"/><path d="M60 100q42 28 0 70m470-91q-38 38 0 83" fill="none" stroke="$S" stroke-width="23" opacity=".72"/>`,
  prism: `<path d="m0 53 152-53 54 169-118 66Zm600 14L449 0l-51 176 121 63ZM162 370l125-222 125 222Z" fill="$A" opacity=".32" stroke="$H" stroke-width="4"/><path d="m45 82 134 87m376-91-139 94m-131 38 30 118" stroke="$H" stroke-opacity=".8" stroke-width="3"/>`,
  collage: `<path d="M0 49 199 0l44 137-181 37Zm376-49 224 54-41 139-202-55ZM33 238l195-50 55 182H0Zm305-46 222 32 40 146H291Z" fill="$A" opacity=".67"/><path d="M0 205h600M270 0l54 370" stroke="$H" stroke-width="5" opacity=".7"/>`,
  floating: `<path d="M57 192q40-53 84-10 33-47 71-2 38-41 77 7v43H57Zm244-67q44-57 89-11 38-48 83-3 39-41 72 5v40H301Z" fill="$S"/><path d="M98 248v55m120-55v55m145-68v67m132-67v67" stroke="$A" stroke-width="4" stroke-dasharray="8 8"/><circle cx="463" cy="66" r="28" fill="$H" opacity=".55"/>`,
  impression: `<g fill="$A" opacity=".68"><circle cx="78" cy="93" r="28"/><circle cx="133" cy="71" r="18"/><circle cx="482" cy="90" r="30"/><circle cx="525" cy="132" r="16"/><circle cx="96" cy="299" r="22"/><circle cx="492" cy="303" r="25"/></g><path d="M0 208q96-60 188 0t208 0q102-53 204 0" fill="none" stroke="$H" stroke-width="18" stroke-linecap="round" opacity=".52"/>`,
  pop: `<circle cx="83" cy="88" r="78" fill="$A"/><path d="m478 28 96 96-96 96-96-96Z" fill="$H"/><path d="M0 245h197v125H0m403-125h197v125H403Z" fill="$S"/><path d="M245 0h102v82H245Z" fill="$A" opacity=".75"/>`,
  exposure: `<circle cx="456" cy="126" r="76" fill="$A" opacity=".52"/><path d="M0 275q125-104 250 0t350 0v95H0Z" fill="$S" opacity=".83"/><path d="M55 240q105-74 210 0t280 0" fill="none" stroke="$H" stroke-width="4"/><circle cx="100" cy="85" r="3" fill="$H"/><circle cx="520" cy="55" r="4" fill="$H"/>`,
  glass: `<path d="M0 0h600v370H0Z" fill="none" stroke="$A" stroke-width="7"/><path d="M0 0 300 185 0 370m600-370L300 185l300 185M0 185h600M300 0v370M0 0l600 370M600 0 0 370" fill="none" stroke="$H" stroke-width="5"/><path d="M300 45 355 185 300 325 245 185Z" fill="$A" opacity=".22"/>`,
  charcoal: `<path d="M0 95q113-42 213 0t198 0q98-38 189 0M0 282q98-28 187 0t218 0q104-28 195 0" fill="none" stroke="$S" stroke-width="18" opacity=".65"/><path d="M65 0v370m20-370v370m410-370v370m18-370v370" stroke="$A" stroke-opacity=".24" stroke-width="3"/>`,
  aurora: `<path d="M-20 178q96-126 192 0t192 0q96-126 192 0t192 0v61q-96-126-192 0t-192 0q-96-126-192 0t-192 0Z" fill="$A" opacity=".48"/><path d="M-20 204q96-126 192 0t192 0q96-126 192 0t192 0" fill="none" stroke="$H" stroke-width="6" opacity=".7"/>`,
  stadium: `<path d="M35 263q12-195 265-195t265 195M76 268q10-155 224-155t224 155" fill="none" stroke="$A" stroke-width="8"/><path d="M0 281h600v89H0Z" fill="$S"/><path d="M300 281v89m-300-45h600m-300-44a44 44 0 1 0 0 88 44 44 0 0 0 0-88Z" fill="none" stroke="$H" stroke-width="3"/>`,
  skate: `<path d="M0 287h117l85-74h111l81 74h206M0 322h600" fill="none" stroke="$A" stroke-width="10"/><path d="m77 249 50-50m25 50 50-50m252 50 50-50" stroke="$H" stroke-width="4"/><circle cx="181" cy="116" r="34" fill="$S" opacity=".7"/>`,
  court: `<path d="M0 43h600v284H0Zm300 0v284M0 185h119a71 71 0 0 0 0-142m362 284a71 71 0 0 1 0-142h119" fill="none" stroke="$A" stroke-width="5"/><circle cx="478" cy="94" r="42" fill="$H" opacity=".72"/><path d="M436 94h84m-42-42v84m-29-71 58 58m0-58-58 58" stroke="$S" stroke-width="3"/>`,
  race: `<path d="M0 282q102-8 171-91t169-70q98 11 164 83t96 12M0 329q126 1 214-94t157-72q100 10 170 74t59 3" fill="none" stroke="$A" stroke-width="19"/><path d="M0 305q133 0 219-94t154-72q92 9 165 73t62 8" fill="none" stroke="$H" stroke-width="4" stroke-dasharray="18 13"/>`,
  esports: `<path d="M40 43h148v117H40Zm207 0h148v117H247Zm207 0h106v117H454Z" fill="$S" stroke="$A" stroke-width="5"/><path d="m0 0 180 243m420-243L420 243" stroke="$H" stroke-opacity=".25" stroke-width="12"/><circle cx="300" cy="80" r="13" fill="$A"/>`,
  dance: `<path d="M300 0 83 270h434Z" fill="$A" opacity=".18"/><circle cx="300" cy="37" r="30" fill="$H" opacity=".75"/><path d="M300 257v95m-73 18h146" stroke="$A" stroke-width="6"/><circle cx="102" cy="97" r="3" fill="$H"/><circle cx="508" cy="132" r="4" fill="$H"/>`,
  arcade: `<path d="M0 0h600v370H0Z" fill="none"/><path d="M72 68h96v24h-72v72h-24Zm288 0h96v24h-72v72h-24ZM168 238h24v24h-24Zm48 24h24v24h-24Zm48 24h24v24h-24Z" fill="$A"/><path d="M120 198h360v130H120Z" fill="$S" stroke="$H" stroke-width="5"/><path d="M158 226h284v65H158Z" fill="$A" opacity=".35"/>`,
  concert: `<path d="M300 0 0 245h600Z" fill="$A" opacity=".2"/><path d="M100 0 250 274M500 0 350 274" stroke="$H" stroke-width="5" opacity=".7"/><path d="M0 296h600v74H0Z" fill="$S"/><path d="M144 295v-45m82 45v-61m74 61v-79m74 79v-58m82 58v-44" stroke="$A" stroke-width="8"/>`,
  parkour: `<path d="M0 220h98v-78h83v78h82v-120h104v120h76v-64h80v64h77v150H0Z" fill="$S"/><path d="M0 236h600" stroke="$A" stroke-width="4"/><path d="M37 180v-22m132 22v-22m229-67V87m131 80v-24" stroke="$H" stroke-width="5"/>`,
  fencing: `<path d="M78 290 470 60m-315 264L548 94" stroke="$A" stroke-width="5"/><path d="m430 49 35-15 17 31-36 16Zm-304 196 31-16 16 31-31 16Z" fill="$H"/><path d="M43 314h514M85 287v27m430-27v27" stroke="$S" stroke-width="7"/>`
};

const HERO_MARKS = {
  hood: `<path d="M231 203q9-116 72-116t72 116l-25-25-47-64-47 64Z" fill="$H" opacity=".9"/>`,
  android: `<path d="m231 177 22-67 49-20 49 20 22 67-22 78h-98Z" fill="none" stroke="$A" stroke-width="7"/><path d="M252 190h35m31 0h35M289 245h23" stroke="$H" stroke-width="6"/>`,
  hologram: `<path d="M227 151h39v13h-39m89 40h58v12h-58m-85 67h49v12h-49" fill="$A" opacity=".8"/>`,
  pilot: `<path d="M225 193q0-111 78-111t78 111l-17-40H242Z" fill="$H" stroke="$S" stroke-width="7"/><path d="M244 183h118" stroke="$A" stroke-width="7"/>`,
  oracle: `<path d="M245 112q58-36 116 0m-120 36q-61 37-47 105m205-105q61 37 47 105" fill="none" stroke="$A" stroke-width="5"/>`,
  streetwear: `<path d="M226 151q77-68 154 0l-14-45q-63-51-126 0Z" fill="$A"/><path d="M270 305h60l-6-35h-48Z" fill="$H"/>`,
  rider: `<path d="M224 167q10-91 76-91 72 0 77 91l-27-27h-99Z" fill="$S" stroke="$A" stroke-width="7"/><path d="M241 171h119" stroke="$H" stroke-width="5"/>`,
  guardian: `<path d="m244 124 59-42 59 42-13 55h-92Z" fill="$A" stroke="$S" stroke-width="6"/><path d="m251 258-30 41m134-41 30 41" stroke="$H" stroke-width="8"/>`,
  idol: `<path d="M233 182q4-100 71-100t71 100l-27-37-44-35-44 35Z" fill="$A"/><path d="m226 311 28-20m92 0 28 20" stroke="$H" stroke-width="7"/>`,
  captain: `<path d="M231 184q0-91 73-91t73 91l-15-23H246Z" fill="$S" stroke="$A" stroke-width="6"/><path d="m256 303 48 27 48-27" fill="none" stroke="$H" stroke-width="6"/>`,
  oni: `<path d="m244 116 15-56 37 42m45 0 37-42 15 56" fill="$A" stroke="$S" stroke-width="5"/><path d="M252 198q20-14 40 0m20 0q20-14 40 0" stroke="$H" stroke-width="6"/>`,
  sorcerer: `<path d="M224 160 300 69l76 91-22-20h-108Z" fill="$S" stroke="$A" stroke-width="5"/><path d="M254 310q46-57 92 0" fill="none" stroke="$H" stroke-width="7"/>`,
  kitsune: `<path d="m236 145-5-61 54 44m30 0 54-44-5 61" fill="$A" stroke="$H" stroke-width="5"/><path d="M272 194q12-13 24 0m13 0q12-13 24 0" stroke="$S" stroke-width="5"/>`,
  knight: `<path d="m238 192 12-78 50-36 50 36 12 78h-124Z" fill="$A" stroke="$S" stroke-width="7"/><path d="M260 166h80m-40-77v77" stroke="$H" stroke-width="5"/>`,
  familiar: `<path d="M245 135q-7-65 55-69 64 1 60 69l-22-20-38-27-35 31Z" fill="$A"/><circle cx="270" cy="202" r="4" fill="$H"/><circle cx="330" cy="202" r="4" fill="$H"/>`,
  vampire: `<path d="M229 180q0-92 72-92t72 92l-25-22-47-36-47 36Z" fill="$S"/><path d="m275 223 11 22 14-18 14 18 13-22" fill="$H"/>`,
  valkyrie: `<path d="M233 155q-67-88-80-20 35 20 69 57m145-37q67-88 80-20-35 20-69 57" fill="none" stroke="$A" stroke-width="9"/><path d="M261 94h78" stroke="$H" stroke-width="5"/>`,
  hunter: `<path d="M218 158q82-78 164 0l-11-40q-71-52-142 0Z" fill="$S" stroke="$A" stroke-width="5"/><path d="M270 308h60l-8-35h-44Z" fill="$H"/>`,
  myth: `<circle cx="301" cy="111" r="64" fill="none" stroke="$A" stroke-width="4"/><path d="M247 110h108m-54-54v108" stroke="$H" stroke-width="3"/>`,
  daydreamer: `<path d="M226 198q6-103 77-103t77 103l-23-23-54-39-54 39Z" fill="$H" opacity=".9"/>`,
  cyclist: `<path d="M223 167q18-91 78-91t78 91l-21-29H244Z" fill="$A"/><path d="M259 301h84" stroke="$H" stroke-width="8"/>`,
  barista: `<path d="M235 144q65-55 130 0l-8-38q-57-45-114 0Z" fill="$S"/><path d="M275 307h50l-5-30h-40Z" fill="$A"/>`,
  romantic: `<path d="M226 199q-6-108 77-108 83 0 77 108l-24-33-20-43q-34 32-87 43Z" fill="$H"/><path d="m250 185-30-28m130 28 30-28" stroke="$A" stroke-width="5"/>`,
  dreamer: `<path d="M226 190q0-100 77-100 78 0 77 100l-24-25-53-37-53 37Z" fill="$H"/>`,
  passenger: `<path d="M222 151h156v32H222Z" fill="$S" stroke="$A" stroke-width="5"/><path d="M246 179v19m108-19v19" stroke="$H" stroke-width="5"/>`,
  actor: `<path d="M231 166q3-78 71-78t71 78l-22-18-49-34-49 34Z" fill="$A"/><path d="M265 223q36 22 72 0" fill="none" stroke="$H" stroke-width="4"/>`,
  picnicker: `<path d="M230 184q-5-95 72-95t72 95l-28-25-44-30-44 30Z" fill="$H"/><path d="M242 309q59-34 118 0" fill="none" stroke="$A" stroke-width="5"/>`,
  traveler: `<path d="M221 171q9-88 81-88t77 88l-20-28-57-33-57 33Z" fill="$S" stroke="$A" stroke-width="5"/>`,
  botanist: `<path d="M231 157q69-70 138 0l-13-42q-56-44-112 0Z" fill="$A"/><path d="M300 256q-38-41-60-9 24 39 60 9Zm0 0q38-41 60-9-24 39-60 9Z" fill="$H"/>`,
  minimal: `<path d="M235 180q-5-91 66-91 72 0 67 91l-20-26-47-34-47 34Z" fill="$S"/>`,
  prism: `<path d="m239 126 62-55 61 55-12 73h-99Z" fill="none" stroke="$A" stroke-width="5"/><path d="m249 162 52-91 51 91" fill="none" stroke="$H" stroke-width="3"/>`,
  collage: `<path d="M231 176 252 96l49 29 49-29 21 80-34 23h-72Z" fill="$A"/><path d="M250 283h100l-12 38h-76Z" fill="$H"/>`,
  gardener: `<path d="M229 182q0-96 72-96t72 96l-28-24-44-30-44 30Z" fill="$H"/><path d="M243 302q29-32 57 0 29-32 57 0" fill="none" stroke="$A" stroke-width="6"/>`,
  painter: `<path d="M228 176q5-89 73-89 70 0 73 89l-24-27-49-35-49 35Z" fill="$A"/><path d="M240 278q60-37 120 0" fill="none" stroke="$H" stroke-width="7"/>`,
  graphic: `<path d="m229 185 21-89 50 30 50-30 21 89-32 21h-78Z" fill="$A" stroke="$S" stroke-width="5"/>`,
  double: `<path d="M228 189q-5-97 73-97t73 97l-24-25-49-34-49 34Z" fill="$A" opacity=".84"/><path d="M239 189q0-90 62-90" fill="none" stroke="$H" stroke-width="7"/>`,
  ornate: `<path d="M230 186q-4-95 71-95t71 95l-25-26-46-36-46 36Z" fill="$S"/><path d="M248 152h104m-94 10h84" stroke="$A" stroke-width="4"/>`,
  study: `<path d="M229 183q-3-93 72-93t72 93l-24-21-48-34-48 34Z" fill="$S"/>`,
  ink: `<path d="M229 181q-4-92 72-92t72 92l-22-23-50-34-50 34Z" fill="$S"/><path d="M245 309q55-44 110 0" fill="none" stroke="$A" stroke-width="10" opacity=".7"/>`,
  striker: `<path d="M228 169q4-83 73-83t73 83l-24-19-49-30-49 30Z" fill="$S"/><path d="M256 301h88l-8-29h-72Z" fill="$A"/>`,
  skater: `<path d="M226 163q12-85 75-85 63 0 75 85l-22-26-53-34-53 34Z" fill="$A"/><path d="m263 286 74 0m-62 14v9m50-9v9" stroke="$H" stroke-width="5"/>`,
  basketball: `<path d="M228 170q4-87 73-87t73 87l-24-19-49-32-49 32Z" fill="$S"/><path d="M252 303h96l-7-31h-82Z" fill="$A"/>`,
  racer: `<path d="M222 173q0-91 78-91t78 91l-22-27h-112Z" fill="$S" stroke="$A" stroke-width="6"/><path d="M239 170h122" stroke="$H" stroke-width="8"/>`,
  gamer: `<path d="M231 167q4-83 69-83 65 0 69 83l-23-20-46-32-46 32Z" fill="$A"/><path d="M243 214h115" stroke="$H" stroke-width="5"/>`,
  dancer: `<path d="M226 165q10-89 76-89t76 89l-27-26-49-33-49 33Z" fill="$H"/><path d="M238 297q62-42 124 0" fill="none" stroke="$A" stroke-width="7"/>`,
  pixel: `<path d="M240 96h48V72h48v24h24v48h24v72h-24v24h-96v-24h-24v-72h24Z" fill="$A" shape-rendering="crispEdges"/>`,
  singer: `<path d="M226 173q6-93 74-93t74 93l-24-25-50-35-50 35Z" fill="$A"/><path d="M289 257v45m-15-45h30" stroke="$H" stroke-width="5"/>`,
  runner: `<path d="M226 163q10-86 76-86t76 86l-25-22-51-34-51 34Z" fill="$S"/><path d="m254 292 92 0" stroke="$A" stroke-width="7"/>`,
  fencer: `<path d="M228 177q0-92 72-92t72 92l-23-22-49-33-49 33Z" fill="$S"/><path d="M250 205q50 29 100 0" fill="none" stroke="$A" stroke-width="5"/>`
};

const PREVIEW_FINISHES = {
  rain: `<path d="M74 0 18 188m154-188-56 188m197-188-56 188m197-188-56 188m197-188-56 188m144-188-56 188" stroke="$A" stroke-opacity=".32" stroke-width="3"/>`,
  chrome: `<path d="M20 24h560v322H20Z" fill="none" stroke="$A" stroke-opacity=".16" stroke-width="8"/><path d="M31 38h120m310 0h108" stroke="#fff" stroke-opacity=".28" stroke-width="4"/>`,
  glitch: `<path d="M0 82h174v10H0m385 61h215v13H385M0 287h203v12H0m349-76h251v11H349" fill="$A" opacity=".62"/>`,
  stars: `<g fill="$A"><circle cx="54" cy="47" r="3"/><circle cx="179" cy="82" r="2"/><circle cx="536" cy="47" r="3"/><circle cx="479" cy="225" r="2"/><circle cx="80" cy="253" r="2"/><circle cx="412" cy="324" r="3"/></g>`,
  glow: `<circle cx="300" cy="150" r="124" fill="$A" opacity=".08"/>`,
  scan: `<path d="M0 22h600M0 31h600M0 40h600M0 49h600" stroke="$A" stroke-opacity=".16"/>`,
  mist: `<path d="M0 247q72-26 144 0t144 0q72-26 144 0t168 0M0 285q72-26 144 0t144 0q72-26 144 0t168 0" fill="none" stroke="$A" stroke-opacity=".28" stroke-width="13"/>`,
  grain: `<path d="M0 0h600v370H0Z" fill="url(#grain)" opacity=".15"/>`,
  embers: `<g fill="$A"><circle cx="91" cy="118" r="4"/><circle cx="140" cy="202" r="3"/><circle cx="498" cy="83" r="4"/><circle cx="467" cy="248" r="3"/><circle cx="164" cy="314" r="3"/></g>`,
  paper: `<rect width="600" height="370" fill="#F4E9D1" filter="url(#paper-noise)" opacity=".2"/>`,
  petals: `<path d="M100 68q-19 18 0 34 19-16 0-34m373 87q-19 18 0 34 19-16 0-34M145 260q-19 18 0 34 19-16 0-34m310-177q-19 18 0 34 19-16 0-34" fill="$A" opacity=".8"/>`,
  film: `<path d="M0 8h600M0 362h600" stroke="$A" stroke-opacity=".22" stroke-width="6"/><circle cx="35" cy="32" r="2" fill="$A"/><circle cx="558" cy="338" r="2" fill="$A"/>`,
  motion: `<path d="M0 102h149m-190 24h220m-179 24h143m308-69h189m-221 24h252m-208 24h179" stroke="$A" stroke-opacity=".52" stroke-width="4"/>`,
  soft: `<circle cx="300" cy="182" r="142" fill="$A" opacity=".08"/>`,
  sketch: `<path d="M38 52q127-28 246 0t278 0M44 63q119-23 237 0t266 0M57 325q133-25 252 0t229 0" fill="none" stroke="$A" stroke-opacity=".24" stroke-width="2"/>`,
  ink: `<path d="M0 66q112 21 224 0t224 0q76 12 152 0M0 320q133-30 266 0t334 0" fill="none" stroke="$A" stroke-opacity=".28" stroke-width="8"/>`,
  glass: `<path d="M0 0 300 185 0 370m600-370L300 185l300 185M0 185h600" fill="none" stroke="$A" stroke-opacity=".3" stroke-width="3"/>`,
  brush: `<path d="M36 96q108-34 216 0t216 0m-421 9q104-26 209 0t313 0M0 287q132-34 264 0t336 0" fill="none" stroke="$A" stroke-opacity=".28" stroke-width="9" stroke-linecap="round"/>`,
  halftone: `<circle cx="300" cy="182" r="145" fill="url(#dots)" opacity=".22"/>`,
  charcoal: `<path d="M0 42 190 0m-152 72L230 0m147 370L600 236m-195 134L600 274" stroke="$A" stroke-opacity=".23" stroke-width="4"/>`,
  stadium: `<circle cx="64" cy="32" r="12" fill="$A"/><circle cx="536" cy="32" r="12" fill="$A"/><path d="M64 32 220 205m316-173L380 205" stroke="$A" stroke-opacity=".15" stroke-width="8"/>`,
  pixel: `<path d="M0 0h600v370H0Z" fill="url(#pixels)" opacity=".32" shape-rendering="crispEdges"/>`
};

function artSvg(prompt) {
  if (STYLE_PREVIEWS[prompt.id]) {
    const filmEffects = prompt.id === 1
      ? `<defs><filter id="film-grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .14"/></feComponentTransfer></filter></defs><rect width="600" height="370" fill="#fff" opacity=".35" filter="url(#film-grain)"/><path d="M7 0v370M593 0v370" stroke="#ff638e" stroke-opacity=".12" stroke-width="2"/>`
      : "";
    const illustration = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 370" role="img" aria-label="${escapeHtml(prompt.title)} anime style preview">${STYLE_PREVIEWS[prompt.id]}${filmEffects}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(illustration)}`;
  }
  const style = EXTENDED_PREVIEW_STYLES[prompt.id];
  if (style) {
    const [base, accent, shadow] = style.colors;
    const faceColor = style.scene === "ink" || style.scene === "charcoal" ? "#D5D2CB" : "#E8B9A2";
    const values = { "$A": accent, "$H": style.colors[1], "$S": shadow };
    const replaceColors = (svg) => svg.replace(/\$(A|H|S)/g, (token) => values[token]);
    const scene = replaceColors(PREVIEW_SCENES[style.scene]);
    const marks = replaceColors(HERO_MARKS[style.hero]);
    const finish = replaceColors(PREVIEW_FINISHES[style.finish]);
    const dots = `<pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="${shadow}"/></pattern>`;
    const pixels = `<pattern id="pixels" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0h16v16H0z" fill="none" stroke="${shadow}" stroke-opacity=".5"/></pattern>`;
    const grain = `<pattern id="grain" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r="1" fill="#fff" opacity=".32"/><circle cx="13" cy="11" r="1" fill="#000" opacity=".28"/></pattern>`;
    const heroBody = style.hero === "android" || style.hero === "pilot" || style.hero === "racer"
      ? `<path d="M213 370q12-92 87-92t87 92" fill="${shadow}" stroke="${accent}" stroke-width="7"/>`
      : `<path d="M213 370q12-92 87-92t87 92" fill="${accent}" stroke="${shadow}" stroke-width="6"/>`;
    const portrait = `${heroBody}<path d="M269 282h62l-6-34h-50Z" fill="${base}"/><ellipse cx="300" cy="192" rx="72" ry="88" fill="${faceColor}" stroke="${shadow}" stroke-width="4"/><path d="M228 192q-4-91 72-96 76 5 72 96l-23-28-49-39-49 39Z" fill="${shadow}" stroke="${shadow}" stroke-width="4"/><path d="M257 197q14-15 28 0m30 0q14-15 28 0" fill="none" stroke="${base}" stroke-width="6" stroke-linecap="round"/><path d="M279 232q21 14 42 0" fill="none" stroke="${shadow}" stroke-width="3" stroke-linecap="round"/>${marks}`;
    const pixelRendering = style.finish === "pixel" ? ` shape-rendering="crispEdges"` : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 370"${pixelRendering} role="img" aria-label="${escapeHtml(prompt.title)} anime style preview"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${shadow}"/></linearGradient><radialGradient id="halo"><stop stop-color="${accent}" stop-opacity=".48"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient><filter id="paper-noise"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="${prompt.id}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .14"/></feComponentTransfer></filter>${dots}${pixels}${grain}</defs><rect width="600" height="370" fill="url(#bg)"/><circle cx="300" cy="157" r="220" fill="url(#halo)"/>${scene}${finish}${portrait}<rect width="600" height="370" fill="#fff" filter="url(#paper-noise)" opacity=".2"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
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
  const fallback = artSvg(prompt);
  const asset = PREVIEW_ASSETS[prompt.id];
  const hasCustomPreview = STYLE_PREVIEWS[prompt.id] || EXTENDED_PREVIEW_STYLES[prompt.id];
  const source = asset ? escapeHtml(asset) : hasCustomPreview ? fallback : escapeHtml(prompt.image);
  const fallbackAttribute = asset || !hasCustomPreview ? ` data-fallback="${fallback}"` : "";
  return `<img class="${className}" src="${source}" alt="${escapeHtml(prompt.title)} anime style preview"${fallbackAttribute}>`;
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
          <button class="primary-button card-copy" type="button" data-action="copy" data-id="${prompt.id}" aria-label="Copy prompt for ${escapeHtml(prompt.title)}"><span class="button-label">Copy Prompt</span></button>
          <button class="secondary-button card-open" type="button" data-action="copy-open" data-id="${prompt.id}" data-default-label="Copy + Open with Gemini" aria-label="Copy prompt for ${escapeHtml(prompt.title)} and open Gemini to paste"><span class="button-label">Copy + Open with Gemini</span><span aria-hidden="true">↗</span></button>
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

function showToast(message = "Prompt copied! Paste in Gemini with Ctrl+V (or Cmd+V on Mac).", isError = false) {
  toast.lastElementChild.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.querySelector(".toast-check").textContent = isError ? "!" : "✓";
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4200);
}

async function copyToClipboard(text) {
  try {
    if (window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    console.warn("Clipboard API unavailable; trying the local fallback.", error);
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  try {
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.focus();
    textarea.select();
    return document.execCommand("copy");
  } catch (error) {
    console.error("Clipboard fallback failed.", error);
    return false;
  } finally {
    textarea.remove();
  }
}

function showCopiedState(button) {
  const label = button.querySelector(".button-label");
  if (!label) return;
  clearTimeout(button.copyStateTimer);
  label.textContent = "Copied!";
  button.classList.add("is-copied");
  button.copyStateTimer = setTimeout(() => {
    if (!button.isConnected) return;
    label.textContent = button.dataset.defaultLabel
      || (button.dataset.action === "copy-open" ? "Open in Gemini" : "Copy Prompt");
    button.classList.remove("is-copied");
  }, 2000);
}

async function handleCopy(prompt, button) {
  const copied = await copyToClipboard(prompt.prompt);
  if (!copied) {
    showToast("Copy failed. Open the style details and copy the prompt manually.", true);
    return false;
  }
  showCopiedState(button);
  showToast();
  return true;
}

async function handleCopyAndOpen(event, prompt, button) {
  event.preventDefault();
  const geminiWindow = window.open("about:blank", "_blank");
  const copied = await handleCopy(prompt, button);
  if (!copied) {
    if (geminiWindow) geminiWindow.close();
    return;
  }
  window.setTimeout(() => {
    if (geminiWindow && !geminiWindow.closed) {
      try {
        geminiWindow.location.replace(GEMINI_APP_URL);
        return;
      } catch (error) {
        console.error("Could not navigate the Gemini tab.", error);
        geminiWindow.close();
      }
    }
    window.open(GEMINI_APP_URL, "_blank", "noopener,noreferrer");
  }, 350);
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  saveFavorites();
  render();
}

function openDetails(prompt) {
  resetApiGeneration();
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

function resetApiGeneration() {
  if (apiGenerationController) apiGenerationController.abort();
  apiGenerationController = null;
  apiToggle.setAttribute("aria-expanded", "false");
  apiPanel.hidden = true;
  apiKeyInput.value = "";
  apiStatus.textContent = "";
  apiGenerateButton.disabled = false;
  apiResult.hidden = true;
  generatedImage.removeAttribute("src");
  generatedImageDownload.removeAttribute("href");
  generatedImageDownload.removeAttribute("download");
}

async function generateImageInApp() {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    apiStatus.textContent = "Enter your Gemini API key to generate an image.";
    apiKeyInput.focus();
    return;
  }
  if (!activePrompt) {
    apiStatus.textContent = "Open a style before generating an image.";
    return;
  }

  apiGenerateButton.disabled = true;
  apiStatus.textContent = "Generating image with Gemini...";
  apiResult.hidden = true;
  generatedImage.removeAttribute("src");
  generatedImageDownload.removeAttribute("href");
  const controller = new AbortController();
  apiGenerationController = controller;
  try {
    const response = await fetch(GEMINI_INTERACTIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
        "Api-Revision": "2026-05-20"
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: IMAGE_MODEL,
        input: [{ type: "text", text: activePrompt.prompt }]
      })
    });
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error(`Gemini returned an unreadable response (${response.status}).`);
    }
    if (!response.ok) {
      throw new Error(payload?.error?.message || `Gemini API request failed (${response.status}).`);
    }

    const interaction = payload?.interaction || payload;
    const outputImages = Array.isArray(interaction?.output)
      ? interaction.output.filter((item) => item?.type === "image")
      : [];
    const image = interaction?.output_image || interaction?.outputImage || outputImages[outputImages.length - 1];
    if (!image?.data) throw new Error("Gemini returned no image. Check the model response and try again.");
    const mimeType = image.mime_type || "image/png";
    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
      throw new Error(`Gemini returned an unsupported image type: ${mimeType}`);
    }

    generatedImage.src = `data:${mimeType};base64,${image.data}`;
    generatedImage.alt = `Generated image for ${activePrompt.title}`;
    generatedImageDownload.href = generatedImage.src;
    generatedImageDownload.download = `nanoanime-style-${String(activePrompt.id).padStart(2, "0")}.${mimeType === "image/jpeg" ? "jpg" : mimeType.slice(6)}`;
    apiResult.hidden = false;
    apiStatus.textContent = "Image generated. Download it below or generate another variation.";
  } catch (error) {
    if (error?.name === "AbortError") return;
    console.error("In-app Gemini image generation failed.", error);
    apiStatus.textContent = error instanceof Error ? error.message : "Image generation failed. Please try again.";
  } finally {
    if (apiGenerationController === controller) {
      apiGenerationController = null;
      apiGenerateButton.disabled = false;
    }
  }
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
  if (button.dataset.action === "copy") handleCopy(prompt, button);
  if (button.dataset.action === "copy-open") handleCopyAndOpen(event, prompt, button);
});
document.querySelector("#clear-filters").addEventListener("click", () => {
  activeCategory = "All";
  searchInput.value = "";
  render();
});
document.querySelector("#modal-close").addEventListener("click", () => dialog.close());
apiToggle.addEventListener("click", () => {
  const expanded = apiToggle.getAttribute("aria-expanded") === "true";
  apiToggle.setAttribute("aria-expanded", String(!expanded));
  apiPanel.hidden = expanded;
  if (!expanded) apiKeyInput.focus();
});
apiGenerateButton.addEventListener("click", generateImageInApp);
dialog.addEventListener("close", resetApiGeneration);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
document.querySelector("#modal-copy").addEventListener("click", (event) => {
  if (activePrompt) handleCopyAndOpen(event, activePrompt, event.currentTarget);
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
