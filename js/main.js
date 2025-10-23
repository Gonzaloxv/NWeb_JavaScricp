
const regions = [
  { id: "kanto", name: "Kanto", map: "assets/maps/kanto.svg", range: [1, 151] },
  { id: "johto", name: "Johto", map: "assets/maps/johto.svg", range: [152, 251] },
  { id: "hoenn", name: "Hoenn", map: "assets/maps/hoenn.svg", range: [252, 386] },
  { id: "sinnoh", name: "Sinnoh", map: "assets/maps/sinnoh.svg", range: [387, 493] },
  { id: "unova", name: "Unova", map: "assets/maps/unova.svg", range: [494, 649] },
  { id: "kalos", name: "Kalos", map: "assets/maps/kalos.svg", range: [650, 721] },
  { id: "alola", name: "Alola", map: "assets/maps/alola.svg", range: [722, 809] },
  { id: "galar", name: "Galar", map: "assets/maps/galar.svg", range: [810, 905] },
  { id: "hisui", name: "Hisui", map: "assets/maps/hisui.svg", range: [899, 905] },
  { id: "locked-1", name: "Bloqueado", map: "assets/maps/locked.svg", locked: true },
  { id: "locked-2", name: "Bloqueado", map: "assets/maps/locked.svg", locked: true },
  { id: "locked-3", name: "Bloqueado", map: "assets/maps/locked.svg", locked: true }
];

const INITIAL_LOAD = 24;
const LOAD_STEP = 24;


const grid = document.getElementById('regionsGrid');
const regionSections = document.getElementById('regionSections');
const globalSearch = document.getElementById('globalSearch');
const globalSearchForm = document.getElementById('globalSearchForm');
const searchInputField = document.getElementById('pokemonSearch');


async function fetchPokemonDataByIdOrName(identifier) {
  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${identifier}`);
    if (!res.ok) throw new Error('no encontrado');
    return await res.json();
  } catch (err) {

    const base = String(identifier).replace(/-(hisui|alola|galar|paldea|mega).*/, '');
    if (base !== String(identifier)) {
      try {
        const res2 = await fetch(`https://pokeapi.co/api/v2/pokemon/${base}`);
        if (res2.ok) return await res2.json();
      } catch (e) { }
    }
    throw err;
  }
}


regions.forEach(r => {
  const col = document.createElement('div');
  col.className = 'col';
  const lockedClass = r.locked ? ' locked' : '';
  col.innerHTML = `
    <div class="card region-card${lockedClass}" data-region="${r.id}">
      <img src="${r.map}" alt="${r.name}">
      <div class="overlay">
        <div class="meta">
          <h5 class="mb-1">${r.name}</h5>
          ${r.locked ? '<span class="badge bg-secondary">Próximamente</span>' : '<button class="btn btn-light btn-sm mt-2">Explorar</button>'}
        </div>
      </div>
    </div>
  `;
  if (!r.locked) {
    col.querySelector('.region-card').addEventListener('click', () => openRegion(r.id));
  } else {
    col.querySelector('.region-card').addEventListener('click', () => alert('Esta región está bloqueada en el prototipo (espacio reservado).'));
  }
  grid.appendChild(col);
});


regions.filter(rr => !rr.locked).forEach(r => {
  const sec = document.createElement('section');
  sec.className = 'region-section';
  sec.id = 'section-' + r.id;
  sec.innerHTML = `
    <div class="region-banner mb-3">
      <img src="${r.map}" alt="${r.name}">
      <div class="banner-overlay">
        <h2 class="display-6">${r.name}</h2>
        <p class="lead">Mapa oficial (reemplaza el SVG por el arte que prefieras)</p>
        <button class="btn btn-outline-light mt-2" onclick="scrollToTop()">Volver arriba</button>
      </div>
    </div>

    <h4>Pokémon de ${r.name}</h4>
    <div class="row pokemon-grid row-cols-2 row-cols-sm-3 row-cols-md-4 g-3" id="grid-${r.id}"></div>
    <div class="text-center mt-2"><button class="btn btn-sm btn-outline-primary" id="loadmore-${r.id}">Cargar más</button></div>
  `;
  regionSections.appendChild(sec);


});


const regionState = {};
regions.forEach(r => {
  if (!r.locked && r.range) regionState[r.id] = { next: r.range[0], end: r.range[1] };
});


async function loadPokemonsForRegion(regionId, count = INITIAL_LOAD) {
  const state = regionState[regionId];
  if (!state) return;
  const gridEl = document.getElementById('grid-' + regionId);
  for (let i = 0; i < count && state.next <= state.end; i++, state.next++) {
    const id = state.next;
    const col = document.createElement('div');
    col.className = 'col';

    try {
      const data = await fetchPokemonDataByIdOrName(String(id));
      const sprite = data.sprites.other['official-artwork'].front_default
        || data.sprites.other.dream_world.front_default
        || data.sprites.front_default;

      col.innerHTML = `
        <div class="card poke-card p-2 text-center" data-id="${data.id}" data-name="${data.name.toLowerCase()}" data-img="${sprite}">
          <img src="${sprite}" alt="${data.name}" loading="lazy" style="width:96px;height:96px;object-fit:contain;">
          <div class="card-body p-2">
            <h6 class="text-capitalize mb-1">${data.name.replace(/-/g, ' ')}</h6>
            <small class="text-muted">Tipo: ${data.types.map(t => t.type.name).join(', ')}</small>
          </div>
        </div>
      `;
      col.querySelector('.poke-card').addEventListener('click', () => openPokeDetail(data.name, regionId));
    } catch (err) {

      col.innerHTML = `
        <div class="card poke-card p-2 text-center" data-id="${id}" data-name="unknown-${id}">
          <div class="card-body p-2">
            <h6 class="text-capitalize mb-1">#${id}</h6>
            <small class="text-muted">No disponible</small>
          </div>
        </div>
      `;
    }

    gridEl.appendChild(col);
  }


  if (state.next > state.end) {
    const btn = document.getElementById('loadmore-' + regionId);
    if (btn) btn.style.display = 'none';
  }
}


regions.filter(r => !r.locked).forEach(r => {

  if (r.range) loadPokemonsForRegion(r.id, INITIAL_LOAD);


  const btn = document.getElementById('loadmore-' + r.id);
  if (btn) {
    btn.addEventListener('click', () => loadPokemonsForRegion(r.id, LOAD_STEP));
  }
});


function openRegion(regionId) {
  const el = document.getElementById('section-' + regionId);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}


async function openPokeDetail(nameOrId, regionName) {
  const title = document.getElementById('pokeTitle');
  const body = document.getElementById('pokeBody');
  title.textContent = String(nameOrId).replace(/-/g, ' ').toUpperCase();

  try {
    const data = await fetchPokemonDataByIdOrName(nameOrId);
    const sprite = data.sprites.other['official-artwork'].front_default
      || data.sprites.other.dream_world.front_default
      || data.sprites.front_default;

    body.innerHTML = `
      <div class="row">
        <div class="col-md-4 text-center">
          <img src="${sprite}" alt="${data.name}" style="max-width:100%;">
        </div>
        <div class="col-md-8">
          <p><strong>Región de origen:</strong> ${regionName}</p>
          <p><strong>Tipos:</strong> ${data.types.map(t => t.type.name).join(', ')}</p>
          <p><strong>Stats:</strong></p>
          <ul>
            ${data.stats.map(s => `<li>${s.stat.name.toUpperCase()}: ${s.base_stat}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  } catch (err) {
    body.innerHTML = `<p>No se pudieron cargar los datos de ${nameOrId}</p>`;
  }

  const modal = new bootstrap.Modal(document.getElementById('pokeModal'));
  modal.show();
}


if (globalSearch) {
  globalSearch.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    const container = document.getElementById('searchResults');
    if (!q) { container.style.display = 'none'; container.innerHTML = ''; return; }

    const items = [];
    document.querySelectorAll('.poke-card').forEach(card => {
      const name = card.getAttribute('data-name') || '';
      if (name.includes(q)) items.push({ name, region: card.closest('.region-section')?.id || '' });
    });
    container.innerHTML = '';
    items.slice(0, 20).forEach(it => {
      const div = document.createElement('div');
      div.className = 'item';
      div.textContent = it.name.replace(/-/g, ' ') + ' — ' + it.region.replace('section-', '');
      div.addEventListener('click', () => {
        openPokeDetail(it.name, it.region);
        container.style.display = 'none';
        if (globalSearch) globalSearch.value = '';
      });
      container.appendChild(div);
    });
    container.style.display = items.length ? 'block' : 'none';
  });
}

document.addEventListener('click', (e) => {
  const sr = document.getElementById('searchResults');
  if (sr && globalSearchForm && !globalSearchForm.contains(e.target)) sr.style.display = 'none';
});

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

// ===============================
// 🔥 NUEVAS FUNCIONALIDADES 🔥
// ===============================

// Guardar y cargar equipo en localStorage
function saveTeamToStorage(team) {
    localStorage.setItem('pokemonTeam', JSON.stringify(team));
}

function loadTeamFromStorage() {
    const saved = localStorage.getItem('pokemonTeam');
    return saved ? JSON.parse(saved) : [];
}

// Inicialización del equipo con datos guardados
let pokemonTeam = loadTeamFromStorage();
// Renderiza el equipo en la barra lateral (compatible con el HTML existente)
function updateTeamUI() {
  const list = document.getElementById('teamList');
  const openBtn = document.getElementById('openTeamBtn');
  if (openBtn) openBtn.textContent = 'Team (' + (pokemonTeam ? pokemonTeam.length : 0) + ')';
  if (!list) return;
  list.innerHTML = '';
  if (!pokemonTeam || pokemonTeam.length === 0) {
    list.innerHTML = '<p class="hint">Tu equipo está vacío. Agrega Pokémon desde la Pokédex.</p>';
    return;
  }

  pokemonTeam.forEach((p, i) => {
    const it = document.createElement('div');
    it.className = 'team-item';
    const img = document.createElement('img');
    img.src = p.sprite || p.image || '';
    img.alt = p.name || '';
    const lbl = document.createElement('div');
    const idMeta = p.id ? ('id: ' + p.id) : '';
    lbl.innerHTML = '<div class="name">' + (p.name || '') + '</div><div class="meta">' + idMeta + '</div>';
    const btn = document.createElement('button');
    btn.className = 'remove-btn';
    btn.title = 'Eliminar del equipo';
    btn.innerHTML = '✕';
    btn.addEventListener('click', (e) => { e.stopPropagation(); removeFromTeamWithAnimation(i, it); });
    it.appendChild(img);
    it.appendChild(lbl);
    it.appendChild(btn);
    list.appendChild(it);
  });

  // After rendering, update add buttons state on cards
  syncAddButtonsState();
}

updateTeamUI(); // actualiza UI del team

// Guardar automáticamente cuando se agrega o quita un Pokémon
function addToTeam(pokemon) {
    if (pokemonTeam.length >= 6) {
        Swal.fire({
            icon: 'error',
            title: 'Equipo completo',
            text: 'No puedes agregar más de 6 Pokémon.',
        });
        return;
    }
    pokemonTeam.push(pokemon);
    saveTeamToStorage(pokemonTeam);
  updateTeamUI();
  // Visual cue: find the newly added DOM element and pulse it
  const list = document.getElementById('teamList');
  if (list) {
    const children = Array.from(list.children).filter(n => n.classList && n.classList.contains('team-item'));
    const newEl = children[children.length - 1];
    if (newEl) {
      newEl.classList.add('pulse');
      setTimeout(() => newEl.classList.remove('pulse'), 700);
    }
  }
  Swal.fire({
    icon: 'success',
    title: 'Pokémon agregado',
    text: `${pokemon.name} se ha unido a tu equipo!`,
    timer: 1200,
    showConfirmButton: false
  });
}

function removeFromTeam(index) {
  // immediate remove (non-animated fallback)
  pokemonTeam.splice(index, 1);
  saveTeamToStorage(pokemonTeam);
  updateTeamUI();
}

function removeFromTeamWithAnimation(index, domEl) {
  if (!domEl) return removeFromTeam(index);
  domEl.classList.add('fade-remove');
  setTimeout(() => {
    removeFromTeam(index);
    // re-enable add buttons that match this pokemon
    syncAddButtonsState();
  }, 280);
}

function syncAddButtonsState() {
  const allAdd = document.querySelectorAll('.add-team-btn');
  allAdd.forEach(btn => {
    const card = btn.closest('.card');
    if (!card) return;
    const pid = card.dataset.id || card.getAttribute('data-id') || (card.querySelector('img') && card.querySelector('img').alt) || '';
    const name = (card.querySelector('.name') ? card.querySelector('.name').textContent.trim() : (card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : pid)) || '';
    const exists = pokemonTeam.find(t => (t.id && String(t.id) === String(pid)) || (t.name && t.name.toLowerCase() === String(name).toLowerCase()));
    if (pokemonTeam.length >= 6 || exists) {
      btn.classList.add('disabled');
      btn.disabled = true;
    } else {
      btn.classList.remove('disabled');
      btn.disabled = false;
    }
  });
}

const simulateBtn = document.getElementById('simulateBattleBtn');
if (simulateBtn) {
  simulateBtn.addEventListener('click', () => {
    if (!pokemonTeam || pokemonTeam.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Equipo vacío',
        text: 'Agrega Pokémon a tu equipo antes de simular una batalla.'
      });
      return;
    }
    const resultado = Math.random() > 0.5 ? '¡Victoria!' : 'Derrota...';
    const icono = resultado === '¡Victoria!' ? 'success' : 'error';

    Swal.fire({
      icon: icono,
      title: resultado,
      text: `Tu equipo de ${pokemonTeam.length} Pokémon luchó con valor.`,
    });
  });
}

// Expose a small TeamBuilder API so `index.html` (or other scripts) can delegate team UI actions
window.__TeamBuilder = {
  addPokemonToTeam: addToTeam,
  removeFromTeam: removeFromTeam,
  saveTeam: () => saveTeamToStorage(pokemonTeam),
  loadTeam: () => { pokemonTeam = loadTeamFromStorage(); updateTeamUI(); },
  openSidebar: () => { const sb = document.getElementById('teamSidebar'); if (sb) sb.classList.add('open'); },
  closeSidebar: () => { const sb = document.getElementById('teamSidebar'); if (sb) sb.classList.remove('open'); },
  toggleSidebar: () => { const sb = document.getElementById('teamSidebar'); if (sb) sb.classList.toggle('open'); },
  clearTeam: () => { pokemonTeam = []; saveTeamToStorage(pokemonTeam); updateTeamUI(); }
};

// Favorites feature
const FAVORITES_KEY = 'pd_favorites_v1';
function loadFavorites() {
  try { return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []; } catch (e) { return []; }
}
function saveFavorites(list) { localStorage.setItem(FAVORITES_KEY, JSON.stringify(list)); }
let favorites = loadFavorites();

function isFavorited(idOrName) {
  if (!idOrName) return false;
  return favorites.some(f => String(f.id) === String(idOrName) || (f.name && f.name.toLowerCase() === String(idOrName).toLowerCase()));
}

function toggleFavorite(poke, btnEl) {
  if (!poke) return;
  const id = poke.id || '';
  const name = poke.name || '';
  const exists = favorites.findIndex(f => String(f.id) === String(id) || (f.name && f.name.toLowerCase() === name.toLowerCase()));
  if (exists >= 0) {
    favorites.splice(exists, 1);
    if (btnEl) { btnEl.classList.remove('active'); btnEl.innerHTML = '♡'; }
    saveFavorites(favorites);
    if (document.getElementById('favoritesList')) renderFavorites();
    return;
  }
  favorites.push({ id: id, name: name, img: poke.img || poke.sprite || '' });
  if (btnEl) { btnEl.classList.add('active'); btnEl.innerHTML = '♥'; }
  saveFavorites(favorites);
  if (document.getElementById('favoritesList')) renderFavorites();
}

function renderFavorites() {
  const container = document.getElementById('favoritesList');
  if (!container) return;
  container.innerHTML = '';
  if (!favorites || favorites.length === 0) {
    container.innerHTML = '<p class="hint">No tienes favoritos todavía.</p>';
    return;
  }
  favorites.forEach((f, i) => {
    const it = document.createElement('div');
    it.className = 'team-item';
    const img = document.createElement('img');
    img.src = f.img || '';
    img.alt = f.name || '';
    const lbl = document.createElement('div');
    lbl.innerHTML = '<div class="name">' + (f.name || '') + '</div>';
    const btn = document.createElement('button');
    btn.className = 'remove-btn';
    btn.title = 'Eliminar favorito';
    btn.innerHTML = '✕';
    btn.addEventListener('click', () => { favorites = favorites.filter(x => !(String(x.id) === String(f.id) && x.name === f.name)); saveFavorites(favorites); renderFavorites(); updateFavButtons(); });
    it.appendChild(img);
    it.appendChild(lbl);
    it.appendChild(btn);
    container.appendChild(it);
  });
}

function updateFavButtons() {
  document.querySelectorAll('.fav-btn').forEach(btn => {
    const pid = btn.closest('.card')?.dataset?.id || btn.getAttribute('data-poke-id') || '';
    const name = btn.closest('.card')?.dataset?.name || btn.getAttribute('data-poke-name') || '';
    if (isFavorited(pid) || isFavorited(name)) { btn.classList.add('active'); btn.innerHTML = '♥'; } else { btn.classList.remove('active'); btn.innerHTML = '♡'; }
  });
}

// expose favorites API
function toggleFavoritesSidebar() { const sb = document.getElementById('favoritesSidebar'); if (!sb) return; sb.classList.toggle('open'); }
function openFavoritesSidebar() { const sb = document.getElementById('favoritesSidebar'); if (!sb) return; sb.classList.add('open'); }
function closeFavoritesSidebar() { const sb = document.getElementById('favoritesSidebar'); if (!sb) return; sb.classList.remove('open'); }
function clearFavorites() { favorites = []; saveFavorites(favorites); renderFavorites(); updateFavButtons(); }

window.__Favorites = { toggleFavorite, render: renderFavorites, updateButtons: updateFavButtons, toggleSidebar: toggleFavoritesSidebar, openSidebar: openFavoritesSidebar, closeSidebar: closeFavoritesSidebar, clear: clearFavorites };

// initial sync of favorite buttons on load
document.addEventListener('DOMContentLoaded', () => { updateFavButtons(); });


