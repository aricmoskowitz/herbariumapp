// Shared helpers used by all four tab renderers. Single place for icon
// wrapping, escaping, and tree traversal so nothing is hand-duplicated
// per tab. There is no guide-status concept in this app - every order
// and informal group is equally "in the guide" - so this file carries
// no status vocabulary of any kind.
window.Herb = (function () {
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  // path markup is trusted inline SVG authored in data/taxonomy.json, not
  // user input, so it is inserted verbatim (never escaped).
  function iconSvg(pathMarkup, cls) {
    return `<svg class="${cls || ''}" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${pathMarkup || ''}</svg>`;
  }

  // Depth-first walk over the taxonomy tree. visit(node, depth, parents)
  // may return false to skip descending into node.children.
  function walk(nodes, visit, depth = 0, parents = []) {
    for (const node of nodes) {
      const cont = visit(node, depth, parents);
      if (cont !== false && node.children) {
        walk(node.children, visit, depth + 1, [...parents, node]);
      }
    }
  }

  // Collect every order and informal-group node, in document order. These
  // are the two ranks that can carry families[] - rank is a taxonomic
  // label only, so this checks rank membership, never field presence vs.
  // rank as a gate for what a renderer is allowed to show.
  function collectGroups(tree) {
    const groups = [];
    walk(tree, (node) => {
      if (node.rank === 'order' || node.rank === 'informal group') groups.push(node);
    });
    return groups;
  }

  // Favorites: a star toggle on species/family/group, kept purely on-device
  // (localStorage) like the Discover "seen" set and the Field Log entries -
  // no favorite ever gets written back into taxonomy.json, since it is a
  // per-reader preference, not a shared fact about the plant.
  const FAV_KEY = 'herbarium.favorites.v1';

  function loadFavorites() {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveFavorites(map) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(map));
    } catch (e) { /* storage unavailable (private browsing, quota) - favorites just won't persist */ }
  }

  function favKey(type, id) {
    return `${type}:${id}`;
  }

  function isFavorite(type, id) {
    return !!loadFavorites()[favKey(type, id)];
  }

  // Flips the star and returns the new boolean state.
  function toggleFavorite(type, id) {
    const map = loadFavorites();
    const key = favKey(type, id);
    const next = !map[key];
    if (next) map[key] = true; else delete map[key];
    saveFavorites(map);
    return next;
  }

  function starIconHtml(type, id, extraClass) {
    const fav = isFavorite(type, id);
    return `<button type="button" class="fav-star${fav ? ' is-fav' : ''}${extraClass ? ` ${extraClass}` : ''}" `
      + `data-fav-type="${esc(type)}" data-fav-id="${esc(id)}" `
      + `aria-pressed="${fav}" aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}">&#9733;</button>`;
  }

  // Delegated click handler for any .fav-star button inside root - call once
  // per rendered container. Flips localStorage state and the button's own
  // look in place, with no full re-render needed.
  function bindFavoriteToggles(root) {
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('.fav-star');
      if (!btn || !root.contains(btn)) return;
      const { favType, favId } = btn.dataset;
      const fav = toggleFavorite(favType, favId);
      btn.classList.toggle('is-fav', fav);
      btn.setAttribute('aria-pressed', String(fav));
      btn.setAttribute('aria-label', fav ? 'Remove from favorites' : 'Add to favorites');
    });
  }

  function eventsRowHtml(events) {
    if (!events || !events.length) return '';
    return events
      .map((e) => `<div class="ph-event-band"><span class="ph-event-band-date">${esc(e.date)}</span><span class="ph-event-band-label">${esc(e.label)}</span></div>`)
      .join('');
  }

  return {
    esc, iconSvg, walk, collectGroups, eventsRowHtml,
    isFavorite, toggleFavorite, starIconHtml, bindFavoriteToggles,
  };
})();
