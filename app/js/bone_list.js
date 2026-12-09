// bone_list — left panel: hierarchy of bones with search. Emits onSelect(bone).
import { t } from './i18n.js';
export class BoneList {
  constructor(tree, search, count) {
    this.tree = tree; this.search = search; this.count = count; this.rows = new Map(); this.onSelect = () => {};
    search.addEventListener('input', () => this.filter());
  }
  set(root) {
    this.rows.clear(); this.tree.innerHTML = '';
    if (!root) { this.empty(t('bonesEmpty')); this.count.textContent = ''; return; }
    const frag = document.createDocumentFragment(), seen = new Set();
    const walk = (n, depth) => {
      const isBone = n.isBone && !seen.has(n.name);
      if (isBone) {
        seen.add(n.name);
        const r = document.createElement('div'); r.className = 'bone'; r.setAttribute('role', 'treeitem'); r.tabIndex = -1;
        r.dataset.pad = `${8 + depth * 12}px`; r.style.paddingLeft = r.dataset.pad; r.title = n.name;
        r.innerHTML = `<span class="dot"></span><span></span>`; r.lastChild.textContent = n.name;
        r.onclick = () => this.onSelect(n); frag.append(r); this.rows.set(n, r);
      }
      n.children.forEach(c => walk(c, depth + (isBone ? 1 : 0)));
    };
    walk(root, 0); this.tree.append(frag);
    this.count.textContent = `· ${this.rows.size}`;
    if (!this.rows.size) this.empty(t('bonesNone'));
    this.filter();
  }
  empty(text) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = text; this.tree.replaceChildren(e); }
  filter() {
    const q = this.search.value.trim().toLowerCase();
    for (const [b, r] of this.rows) { r.hidden = !!q && !b.name.toLowerCase().includes(q); r.style.paddingLeft = q ? '8px' : r.dataset.pad; }
  }
  mark(selected, isEdited) {
    for (const [b, r] of this.rows) { r.classList.toggle('sel', b === selected); r.classList.toggle('edited', isEdited(b)); }
    const s = this.rows.get(selected); s?.scrollIntoView({ block: 'nearest' });
  }
}
