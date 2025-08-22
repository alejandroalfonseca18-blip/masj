// app.js
// ========= Config & Storage =========
const LS_PRODUCTS = 'maj_products';
const LS_SETTINGS = 'maj_settings';

const defaultSettings = {
  waNumber: '+1 809 000 0000',
  igUrl: 'https://instagram.com/maj'
};

const seedProducts = () => ([
  {
    id: crypto.randomUUID(), title: 'Ponche de Leche (1L)', category: 'Ponches',
    price: 12.00, short: 'Cremoso, receta tradicional.',
    image: 'https://images.unsplash.com/photo-1541976076758-347942db1970?q=80&w=1200&auto=format&fit=crop',
    available: true, featured: true
  },
  {
    id: crypto.randomUUID(), title: 'Cheesecake de Coco', category: 'Postres',
    price: 18.50, short: 'Base crujiente y crema de coco.',
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476e?q=80&w=1200&auto=format&fit=crop',
    available: true, featured: true
  },
  {
    id: crypto.randomUUID(), title: 'Flan Casero', category: 'Postres',
    price: 8.00, short: 'Suave y con caramelo.',
    image: 'https://images.unsplash.com/photo-1608219959300-ffa65adf3a54?q=80&w=1200&auto=format&fit=crop',
    available: true, featured: false
  },
  {
    id: crypto.randomUUID(), title: 'Bandeja Mixta (10 porciones)', category: 'Bandejas',
    price: 35.00, short: 'Surtido dulce para eventos.',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=1200&auto=format&fit=crop',
    available: false, featured: false
  }
]);

function getSettings(){
  return JSON.parse(localStorage.getItem(LS_SETTINGS)) || {...defaultSettings};
}
function setSettings(s){
  localStorage.setItem(LS_SETTINGS, JSON.stringify(s));
}
function getProducts(){
  const raw = localStorage.getItem(LS_PRODUCTS);
  if (!raw){
    const items = seedProducts();
    localStorage.setItem(LS_PRODUCTS, JSON.stringify(items));
    return items;
  }
  return JSON.parse(raw);
}
function setProducts(list){
  localStorage.setItem(LS_PRODUCTS, JSON.stringify(list));
}

// ========= Helpers =========
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

function formatPrice(n){
  return new Intl.NumberFormat('es-DO',{style:'currency', currency:'USD', maximumFractionDigits:2}).format(n);
}
function waLink(number, text){
  const digits = (number||'').replace(/\D/g,'');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
function debounce(fn, ms=250){
  let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), ms); };
}

// ========= UI: Render =========
let STATE = {
  filter: 'all',
  search: ''
};

function renderFooter(){
  const s = getSettings();
  $('#footWa').textContent = s.waNumber || '—';
  const ig = $('#footIg');
  ig.textContent = s.igUrl ? new URL(s.igUrl).pathname.replace('/','@') : '—';
  ig.href = s.igUrl || '#';
  $('#year').textContent = new Date().getFullYear();
  $('#btnChat').setAttribute('href', waLink(s.waNumber, 'Hola, quiero información.'));
}

function productCard(p, waNumber){
  const msg = `Hola, quiero *${p.title}* (${formatPrice(p.price)}). ¿Está disponible?`;
  return `
  <article class="card product">
    ${p.image ? `<img class="cover" src="${p.image}" alt="${p.title}">` : `<div class="cover" style="background:#f6f6f6"></div>`}
    <div class="body">
      <div class="meta">
        <h3 class="title">${p.title}</h3>
        <span class="price">${formatPrice(p.price)}</span>
      </div>
      <p class="desc">${p.short??''}</p>
      <div class="tags">
        ${p.featured ? `<span class="badge new">Nuevo</span>` : ``}
        ${!p.available ? `<span class="badge sold">Agotado</span>` : ``}
        <span class="badge">${p.category}</span>
      </div>
      <a class="btn primary" ${p.available ? '' : 'aria-disabled="true" tabindex="-1"'} 
         ${p.available ? `href="${waLink(waNumber, msg)}" target="_blank" rel="noopener"` : 'disabled'}>
         ${p.available ? 'Pedir por WhatsApp' : 'Agotado'}
      </a>
    </div>
  </article>`;
}

function renderGrid(){
  const grid = $('#grid');
  const s = getSettings();
  const items = getProducts()
    .filter(p => STATE.filter==='all' ? true : p.category===STATE.filter)
    .filter(p => (p.title+p.short).toLowerCase().includes(STATE.search.toLowerCase()));
  grid.innerHTML = items.map(p => productCard(p, s.waNumber)).join('') || `<p class="muted">No hay productos para mostrar.</p>`;
}

function bindFilters(){
  $$('.filters .chip').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      $$('.filters .chip').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      STATE.filter = btn.dataset.filter;
      renderGrid();
    });
  });
  const input = $('#searchInput');
  input.addEventListener('input', debounce((e)=>{
    STATE.search = e.target.value || '';
    renderGrid();
  }, 200));
}

// ========= Admin =========
const showAdminButton = () => {
  const params = new URLSearchParams(location.search);
  if (params.get('admin')==='1') $('#btnAdmin').hidden = false;
};
function openAdmin(){ $('#adminModal').showModal(); renderAdminList(); fillSettingsForm(); }
function closeAdmin(){ $('#adminModal').close(); }

function fillSettingsForm(){
  const s = getSettings();
  $('#waNumber').value = s.waNumber || '';
  $('#igUrl').value = s.igUrl || '';
}

function renderAdminList(){
  const rows = getProducts().map(p=>`
    <div class="rowline card">
      <img src="${p.image||''}" alt="">
      <span>${p.title}</span>
      <span>${p.category}</span>
      <span>${formatPrice(p.price)}</span>
      <span>${p.available? 'Sí':'No'}</span>
      <span>${p.featured? 'Sí':'No'}</span>
      <span class="small muted">${(p.short||'').slice(0,40)}${(p.short||'').length>40?'…':''}</span>
      <div class="ops">
        <button class="btn tiny outline" data-edit="${p.id}">Editar</button>
        <button class="btn tiny ghost" data-del="${p.id}">Borrar</button>
      </div>
    </div>
  `).join('');
  $('#adminList').innerHTML = rows || `<p class="muted">Sin productos. Usa “Agregar producto”.</p>`;

  // Bind ops
  $$('#adminList [data-del]').forEach(b=> b.onclick = ()=> {
    const id = b.getAttribute('data-del');
    const list = getProducts().filter(x=>x.id!==id);
    setProducts(list); renderAdminList(); renderGrid();
  });
  $$('#adminList [data-edit]').forEach(b=> b.onclick = ()=> {
    const id = b.getAttribute('data-edit');
    const p = getProducts().find(x=>x.id===id);
    if(!p) return;
    $('#pTitle').value = p.title;
    $('#pCat').value = p.category;
    $('#pPrice').value = p.price;
    $('#pShort').value = p.short||'';
    $('#pImage').value = p.image||'';
    $('#pAvail').checked = !!p.available;
    $('#pFeat').checked = !!p.featured;
    // Replace add with save
    $('#btnAdd').textContent = 'Guardar cambios';
    $('#btnAdd').dataset.editing = id;
  });
}

function clearForm(){
  $('#pTitle').value = '';
  $('#pCat').value = 'Ponches';
  $('#pPrice').value = '';
  $('#pShort').value = '';
  $('#pImage').value = '';
  $('#pAvail').checked = true;
  $('#pFeat').checked = false;
  const add = $('#btnAdd');
  add.textContent = 'Agregar';
  delete add.dataset.editing;
}

// Bind admin UI
function bindAdmin(){
  $('#btnAdmin').addEventListener('click', openAdmin);
  $('#adminModal').addEventListener('close', clearForm);
  $('#btnSaveSettings').addEventListener('click', ()=>{
    const s = {
      waNumber: $('#waNumber').value.trim(),
      igUrl: $('#igUrl').value.trim()
    };
    setSettings(s); renderFooter(); alert('Ajustes guardados.');
  });
  $('#btnSeed').addEventListener('click', ()=>{
    if(confirm('Cargar catálogo de demo? Reemplazará tu lista actual.')){
      setProducts(seedProducts()); renderAdminList(); renderGrid();
    }
  });
  $('#btnAdd').addEventListener('click', ()=>{
    const title = $('#pTitle').value.trim();
    const category = $('#pCat').value;
    const price = parseFloat($('#pPrice').value);
    const short = $('#pShort').value.trim();
    const image = $('#pImage').value.trim();
    const available = $('#pAvail').checked;
    const featured = $('#pFeat').checked;

    if(!title || Number.isNaN(price)){ alert('Completa al menos Nombre y Precio.'); return; }

    const list = getProducts();
    const editingId = $('#btnAdd').dataset.editing;
    if(editingId){
      const idx = list.findIndex(x=>x.id===editingId);
      if(idx>-1){
        list[idx] = {...list[idx], title, category, price, short, image, available, featured};
      }
    } else {
      list.unshift({ id: crypto.randomUUID(), title, category, price, short, image, available, featured });
    }
    setProducts(list); renderAdminList(); renderGrid(); clearForm();
  });
  $('#btnClearForm').addEventListener('click', clearForm);

  $('#btnExport').addEventListener('click', ()=>{
    const data = JSON.stringify({settings:getSettings(), products:getProducts()}, null, 2);
    const blob = new Blob([data], {type:'application/json'});
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: 'maj_catalogo.json'
    });
    document.body.appendChild(a); a.click(); a.remove();
  });

  $('#fileImport').addEventListener('change', async (e)=>{
    const file = e.target.files[0];
    if(!file) return;
    const text = await file.text();
    try{
      const json = JSON.parse(text);
      if(json.settings) setSettings(json.settings);
      if(Array.isArray(json.products)) setProducts(json.products);
      renderFooter(); renderAdminList(); renderGrid();
      alert('Importación completada.');
    }catch(err){ alert('Archivo inválido.'); }
    e.target.value = '';
  });

  $('#btnReset').addEventListener('click', ()=>{
    if(confirm('¿Reiniciar catálogo a vacío?')){
      setProducts([]); renderAdminList(); renderGrid();
    }
  });

  // Cerrar con ESC
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape' && $('#adminModal').open) closeAdmin();
  });
}

// ========= Init =========
function init(){
  showAdminButton();
  renderFooter();
  bindFilters();
  renderGrid();
  bindAdmin();
}
document.addEventListener('DOMContentLoaded', init);
