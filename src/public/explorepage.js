// ---------- DARK/LIGHT TOGGLE ----------
const themeBtn = document.getElementById('themeToggle');

// ensure default light theme on load
document.body.classList.add('light-theme');
document.body.classList.remove('dark-theme');
themeBtn.textContent = 'Dark Theme';

themeBtn.onclick = () => {
  document.body.classList.toggle('light-theme');
  document.body.classList.toggle('dark-theme');
  themeBtn.textContent = document.body.classList.contains('light-theme') ? 'Dark Theme' : 'Light Theme';
};

// ---------------------------- DATA FROM API ----------------------------
let SAMPLE_PLACES = [];

async function loadPlaces() {
  try {
    const res = await fetch('/api/places'); // served by app.js
    const data = await res.json();
    SAMPLE_PLACES = data;
    initializeFiltersAndRender();
  } catch (e) {
    console.error('Failed to load places', e);
  }
}

// ---------------------------- CONFIG & HELPERS ----------------------------
const PERSONALITY_PRESETS = [
  { id:"balanced",label:"Balanced" },
  { id:"luxury",label:"Luxury" },
  { id:"adventure",label:"Adventure" },
  { id:"foodie",label:"Foodie" }
];

let currentPreset = "balanced";

function priceToDollar(level) { return "💲".repeat(level || 1); }

function badge(label, active) { 
  if (!active) return ""; 
  return `<span class="px-2 py-0.5 text-[10px] rounded-full border border-emerald-400/60 bg-emerald-500/10 text-emerald-300">${label}</span>`;
}

function friendlyPriorityBadges(contrib) {
  let badges = [];
  if (!contrib) return "";
  if (contrib["Price"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-green-400/60 bg-green-500/10 text-green-200">Price: ${contrib["PriceValue"]}</span>`);
  if (contrib["Halal"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-purple-400/60 bg-purple-500/10 text-purple-200">Halal</span>`);
  if (contrib["Vegan"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-purple-400/60 bg-purple-500/10 text-purple-200">Vegan</span>`);
  if (contrib["Wheelchair"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-purple-400/60 bg-purple-500/10 text-purple-200">Wheelchair</span>`);
  if (contrib["Luxury preset"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-sky-400/60 bg-sky-500/10 text-sky-200">Preset: Luxury</span>`);
  if (contrib["Adventure preset"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-sky-400/60 bg-sky-500/10 text-sky-200">Preset: Adventure</span>`);
  if (contrib["Foodie preset"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-sky-400/60 bg-sky-500/10 text-sky-200">Preset: Foodie</span>`);
  if (contrib["TagMatches"]) badges.push(...contrib["TagMatches"].map(t=>`<span class="px-2 py-0.5 text-[10px] rounded-full border border-amber-400/60 bg-amber-500/10 text-amber-200">${t}</span>`));
  if (contrib["Region"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-slate-400/60 bg-slate-500/10 text-slate-200">Region match</span>`);
  if (contrib["Type"]) badges.push(`<span class="px-2 py-0.5 text-[10px] rounded-full border border-slate-400/60 bg-slate-500/10 text-slate-200">Type match</span>`);
  return badges.join(" ");
}

// ---------------------------- SCORING FUNCTION ----------------------------
function scorePlace(p, filters) {
  let s = p.rating * 10;
  let contrib = {};

  contrib["Price"]=true;
  contrib["PriceValue"]=filters.price.charAt(0).toUpperCase()+filters.price.slice(1);

  if (filters.price === "cheap") {
    if (p.price_level <= 1) s += 25;
    else if (p.price_level == 2) s += 10;
    else s -= 10;
  }

  if (filters.price === "balanced") {
    if (p.price_level == 2 || p.price_level == 3) s += 20;
  }

  if (filters.price === "expensive") {
    if (p.price_level >= 3) s += 25;
    else s -= 10;
  }

  if (currentPreset === "luxury" && (p.tags.includes("luxury") || p.price_level >= 4)) { s += 30; contrib["Luxury preset"]=true; }
  if (currentPreset === "adventure" && (p.tags.includes("hiking") || p.tags.includes("nature"))) { s += 30; contrib["Adventure preset"]=true; }
  if (currentPreset === "foodie" && p.type === "restaurant") { s += 35; contrib["Foodie preset"]=true; }

  if (filters.halal && p.halal) { s += 20; contrib["Halal"]=true; }
  if (filters.vegan && p.vegan) { s += 15; contrib["Vegan"]=true; }
  if (filters.wheelchair && p.wheelchair) { s += 10; contrib["Wheelchair"]=true; }

  const matchedTags = filters.tags.filter(t => p.tags.includes(t));
  if (matchedTags.length > 0) contrib["TagMatches"]=matchedTags;

  if (filters.region !== "All" && p.region === filters.region) { s += 12; contrib["Region"]=true; }
  if (filters.type !== "any" && p.type === filters.type) { s += 10; contrib["Type"]=true; }

  return { _score: s, contrib };
}

// ---------------------------- RENDER ----------------------------
function render() {
  const filters = {
    region: document.getElementById("region").value,
    type: document.getElementById("typeFilter").value,
    price: document.querySelector('.priceBtn.chip-active')?.dataset.price || "balanced",
    halal: document.getElementById("halal").checked,
    vegan: document.getElementById("vegan").checked,
    wheelchair: document.getElementById("wheelchair").checked,
    tags: [...document.querySelectorAll(".tagBtn.chip-active")].map(b => b.dataset.tag),
    query: document.getElementById("searchBox").value.toLowerCase()
  };

  const results = SAMPLE_PLACES
    .map(p => {
      const scored = scorePlace(p, filters);
      return {...p, _score: scored._score, contrib: scored.contrib};
    })
    .filter(p => {
      const matchesQuery = !filters.query || p.name.toLowerCase().includes(filters.query);
      const matchesTags =
        filters.tags.length === 0 ||
        filters.tags.every(tag => p.tags.includes(tag));
      return matchesQuery && matchesTags;
    });

  results.sort((a,b)=>b._score - a._score);

  const top = document.getElementById("topPicks");
  top.innerHTML = results.slice(0,6).map(p => `
    <div class="place-card">
      <img src="${p.img}" class="w-full h-40 object-cover" />
      <div class="p-4 space-y-2">
        <h3 class="place-card-title font-semibold text-slate-50 text-sm line-clamp-1">${p.name}</h3>
        <div class="place-card-meta text-[11px] text-slate-400">${p.region} • ${p.tags.join(', ')}</div>
        <div class="flex items-center gap-2 text-[11px] text-slate-300">
          <span>${priceToDollar(p.price_level)}</span>
          ${badge("Halal", p.halal)}
          ${badge("Vegan", p.vegan)}
          ${badge("Wheelchair", p.wheelchair)}
        </div>
        <p class="place-card-rating text-xs text-slate-300">⭐ ${p.rating}</p>
        <div class="flex flex-wrap gap-1 mt-1 text-[10px]">${friendlyPriorityBadges(p.contrib)}</div>
      </div>
    </div>
  `).join("");

  const list = document.getElementById("allMatches");
  list.innerHTML = results.map(p => `
    <div class="place-card flex items-center gap-4 p-4">
      <img src="${p.img}" class="w-28 h-20 object-cover rounded-xl" />
      <div class="flex-1">
        <div class="flex justify-between gap-4">
          <div>
            <div class="place-card-title font-semibold text-slate-50 text-sm line-clamp-1">${p.name}</div>
            <div class="place-card-meta text-[11px] text-slate-400">${p.type} • ${p.region}</div>
          </div>
          <div class="place-card-rating text-right text-xs text-slate-200">⭐ ${p.rating}</div>
        </div>
        <div class="place-card-meta text-[11px] text-slate-400 mt-1">${p.tags.join(' • ')}</div>
        <div class="flex gap-2 mt-2 text-[11px] text-slate-200 items-center">
          <span>${priceToDollar(p.price_level)}</span>
          ${badge("Halal", p.halal)}
          ${badge("Vegan", p.vegan)}
          ${badge("Wheelchair", p.wheelchair)}
        </div>
        <div class="flex flex-wrap gap-1 mt-1 text-[10px]">${friendlyPriorityBadges(p.contrib)}</div>
      </div>
    </div>
  `).join("");
}

// ---------------------------- FILTER INIT AFTER DATA ----------------------------
function initializeFiltersAndRender() {
  const regions = ["All", ...new Set(SAMPLE_PLACES.map(p => p.region))];
  const regionSel = document.getElementById("region");
  regionSel.innerHTML = "";
  regions.forEach(r => regionSel.innerHTML += `<option value="${r}">${r}</option>`);

  const personalityDiv = document.getElementById("personalityContainer");
  personalityDiv.innerHTML = PERSONALITY_PRESETS
    .map(p => `<button data-preset="${p.id}" class="presetBtn chip">${p.label}</button>`)
    .join("");
  document.querySelector('[data-preset="balanced"]').classList.add("chip-active");
  currentPreset = "balanced";

  const allTags = [...new Set(SAMPLE_PLACES.flatMap(p => p.tags))];
  const tagsContainer = document.getElementById("tagsContainer");
  tagsContainer.innerHTML = "";
  allTags.forEach(t => { 
    tagsContainer.innerHTML += `<button data-tag="${t}" class="tagBtn chip">${t}</button>`; 
  });

  document.querySelectorAll('.presetBtn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.presetBtn').forEach(b=>b.classList.remove('chip-active'));
      btn.classList.add('chip-active');
      currentPreset = btn.dataset.preset;
      render();
    }
  });

  document.querySelectorAll('.priceBtn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.priceBtn').forEach(b => b.classList.remove('chip-active'));
      btn.classList.add('chip-active');
      render();
    };
  });

  Array.from(document.getElementsByClassName('tagBtn')).forEach(btn => {
    btn.onclick = () => { 
      btn.classList.toggle('chip-active'); 
      render(); 
    }
  });

  ['region','typeFilter','halal','vegan','wheelchair','searchBox'].forEach(id => {
    document.getElementById(id).oninput = render;
  });

  render();
}

// INITIAL LOAD
loadPlaces();
