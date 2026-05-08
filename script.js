/* ============================================================
   PCUD SUPPLIES HUB — script.js
   Firebase Firestore Compat SDK (no imports needed)
   All functions are global — works with normal onclick=""
   ============================================================ */

/* ============================================================
   SECTION 1: FIREBASE INIT (Compat SDK)
   ============================================================ */
const firebaseConfig = {
  apiKey:            "AIzaSyCoBm75Efx0n7vb-fiREtrkV_VxlkEFnSw",
  authDomain:        "pcud-online-school-supplies.firebaseapp.com",
  projectId:         "pcud-online-school-supplies",
  storageBucket:     "pcud-online-school-supplies.firebasestorage.app",
  messagingSenderId: "23332765773",
  appId:             "1:23332765773:web:27b0b347e10b646b44dc04"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

/* ============================================================
   SECTION 2: COLLECTIONS
   ============================================================ */
const USERS  = "users";
const PRODS  = "products";
const ORDERS = "orders";
const NOTIFS = "notifications";

/* ============================================================
   SECTION 3: DEFAULT PRODUCTS (seed data)
   ============================================================ */
const DEFAULT_PRODUCTS = [
  { name:'Ballpen Blue',     price:8,  cat:'writing', em:'fa-solid fa-pen',           stock:50 },
  { name:'Ballpen Black',    price:8,  cat:'writing', em:'fa-solid fa-pen-nib',        stock:50 },
  { name:'Pencil #2',        price:6,  cat:'writing', em:'fa-solid fa-pencil',         stock:30 },
  { name:'Highlighter',      price:25, cat:'writing', em:'fa-solid fa-highlighter',    stock:20 },
  { name:'Permanent Marker', price:30, cat:'writing', em:'fa-solid fa-marker',         stock:10 },
  { name:'Notebook Big',     price:55, cat:'paper',   em:'fa-solid fa-book',           stock:15 },
  { name:'Notebook Small',   price:35, cat:'paper',   em:'fa-solid fa-book-open',      stock:25 },
  { name:'Pad Paper',        price:18, cat:'paper',   em:'fa-solid fa-file-lines',     stock:40 },
  { name:'Index Cards',      price:15, cat:'paper',   em:'fa-solid fa-layer-group',    stock:20 },
  { name:'Bond Paper (10s)', price:12, cat:'paper',   em:'fa-solid fa-file',           stock:30 },
  { name:'Coloring Pens',    price:75, cat:'art',     em:'fa-solid fa-palette',        stock:8  },
  { name:'Watercolor Set',   price:95, cat:'art',     em:'fa-solid fa-paintbrush',     stock:5  },
  { name:'Ruler 30cm',       price:20, cat:'org',     em:'fa-solid fa-ruler',          stock:15 },
  { name:'Folder',           price:18, cat:'org',     em:'fa-solid fa-folder',         stock:22 },
  { name:'Scotch Tape',      price:15, cat:'org',     em:'fa-solid fa-tape',           stock:12 },
  { name:'Stapler',          price:85, cat:'org',     em:'fa-solid fa-stapler',        stock:4  },
];

/* ============================================================
   SECTION 4: APP STATE
   ============================================================ */
let currentUser = null;
let cart        = [];
let currentCat  = 'all';
let selectedPay = null;
let allProducts = [];
let ordersUnsub = null;
let notifsUnsub = null;
let toastTimer  = null;

/* ============================================================
   SECTION 5: UTILITIES
   ============================================================ */
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');

  if (pageId === 'page-store')    renderStore();
  if (pageId === 'page-cart')     renderCart();
  if (pageId === 'page-checkout') renderCheckoutSummary();
  if (pageId === 'page-orders')   loadMyOrders();
  if (pageId === 'page-admin')    loadAdminOrders();
  if (pageId === 'page-login' || pageId === 'page-register') {
    setTimeout(() => spawnParticles('login-particles'), 100);
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

function showError(elId, msg) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> ' + msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 4000);
}

function setLoading(show, msg) {
  let ov = document.getElementById('loading-overlay');
  if (show) {
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'loading-overlay';
      ov.innerHTML = '<div class="loading-box"><i class="fa-solid fa-spinner fa-spin"></i> ' + (msg || 'Loading...') + '</div>';
      document.body.appendChild(ov);
    } else {
      ov.querySelector('.loading-box').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + (msg || 'Loading...');
    }
    ov.style.display = 'flex';
  } else {
    if (ov) ov.style.display = 'none';
  }
}

/* ============================================================
   SECTION 6: AUTH
   ============================================================ */

// HARDCODED ADMIN CREDENTIALS
const ADMIN_ID = 'admin';
const ADMIN_PW = 'admin123';

async function doLogin() {
  const id = document.getElementById('lid').value.trim();
  const pw = document.getElementById('lpw').value;
  if (!id || !pw) { showError('lerr', 'Please fill in all fields.'); return; }

  // Check if admin login
  if (id === ADMIN_ID && pw === ADMIN_PW) {
    loginUser({ docId: 'admin', id: ADMIN_ID, name: 'Admin', role: 'admin', pw: ADMIN_PW });
    return;
  }

  // Student login via Firestore
  setLoading(true, 'Logging in...');
  try {
    const snap = await db.collection(USERS).where('id', '==', id).get();
    if (snap.empty) { showError('lerr', 'Student ID not found.'); setLoading(false); return; }
    const userDoc  = snap.docs[0];
    const userData = userDoc.data();
    if (userData.pw !== pw) { showError('lerr', 'Incorrect password.'); setLoading(false); return; }
    loginUser({ docId: userDoc.id, ...userData });
  } catch (e) {
    showError('lerr', 'Connection error. Check internet.');
    console.error(e);
  }
  setLoading(false);
}

function switchTab(tab) {}
function doAdminLogin() {}
function adminLogin() {}
async function submitAdminLogin() {}

async function doRegister() {
  const name   = document.getElementById('rname').value.trim();
  const id     = document.getElementById('rid').value.trim();
  const course = document.getElementById('rcourse').value.trim();
  const role   = document.getElementById('rrole').value;
  const pw     = document.getElementById('rpw').value;
  const pw2    = document.getElementById('rpw2').value;

  if (!name || !id || !pw || !pw2) { showError('rerr', 'Please fill in all fields.'); return; }
  if (pw !== pw2)     { showError('rerr', 'Passwords do not match.'); return; }
  if (pw.length < 4)  { showError('rerr', 'Password must be at least 4 characters.'); return; }

  setLoading(true, 'Creating account...');
  try {
    const snap = await db.collection(USERS).where('id', '==', id).get();
    if (!snap.empty) { showError('rerr', 'Student ID already registered.'); setLoading(false); return; }
    const newUser = { id, name, course, role, pw };
    const ref = await db.collection(USERS).add(newUser);
    ['rname','rid','rcourse','rpw','rpw2'].forEach(i => document.getElementById(i).value = '');
    loginUser({ docId: ref.id, ...newUser });
    showToast('🎉 Welcome, ' + name.split(' ')[0] + '!');
  } catch (e) {
    showError('rerr', 'Connection error. Check internet.');
    console.error(e);
  }
  setLoading(false);
}

function adminLogin() {
  switchTab('admin');
  showPage('page-login');
}

async function submitAdminLogin() {
  doAdminLogin();
}

function loginUser(user) {
  currentUser = user;
  localStorage.setItem('pcud_session', JSON.stringify({ id: user.id, pw: user.pw }));
  cart = [];
  updateCartBadge();

  if (user.role === 'admin') {
    showPage('page-admin');
  } else {
    const av = document.getElementById('nav-av');
    if (av) av.textContent = user.name.charAt(0).toUpperCase();
    listenNotifications();
    showPage('page-store');
  }
}

function doLogout() {
  if (ordersUnsub) { ordersUnsub(); ordersUnsub = null; }
  if (notifsUnsub) { notifsUnsub(); notifsUnsub = null; }
  currentUser = null;
  cart        = [];
  selectedPay = null;
  localStorage.removeItem('pcud_session');
  updateCartBadge();
  document.getElementById('lid').value = '';
  document.getElementById('lpw').value = '';
  const lerr = document.getElementById('lerr');
  if (lerr) lerr.classList.remove('show');
  showPage('page-login');
}

// Secret admin shortcut Ctrl+Shift+A
document.addEventListener('keydown', function(e) {
  if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
    e.preventDefault();
    if (document.getElementById('page-login').classList.contains('active')) adminLogin();
  }
  if (e.key === 'Escape') {
    const modal = document.getElementById('adm-modal');
    if (modal) modal.style.display = 'none';
  }
});

document.addEventListener('click', function(e) {
  const modal = document.getElementById('adm-modal');
  if (modal && e.target === modal) modal.style.display = 'none';
});

/* ============================================================
   SECTION 7: PRODUCTS
   ============================================================ */
async function loadProducts() {
  try {
    const snap = await db.collection(PRODS).get();
    if (snap.empty) {
      for (const p of DEFAULT_PRODUCTS) await db.collection(PRODS).add(p);
      const snap2 = await db.collection(PRODS).get();
      allProducts = snap2.docs.map(d => ({ docId: d.id, ...d.data() }));
    } else {
      allProducts = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
    }
  } catch (e) { console.error('Error loading products:', e); }
}

function renderStore() {
  const q = (document.getElementById('search-inp')?.value || '').toLowerCase();
  const filtered = allProducts.filter(p => {
    return (currentCat === 'all' || p.cat === currentCat) && p.name.toLowerCase().includes(q);
  });

  const grid = document.getElementById('prod-grid');
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-msg"><div class="empty-ic"><i class="fa-solid fa-magnifying-glass"></i></div><p>No products found.</p></div>`;
    return;
  }

  grid.innerHTML = filtered.map((p, i) => {
    const stock    = p.stock ?? 0;
    const outStock = stock === 0;
    const lowStock = stock > 0 && stock <= 5;
    const badge    = outStock
      ? `<span class="stock-badge out"><i class="fa-solid fa-xmark"></i> Out of Stock</span>`
      : lowStock
        ? `<span class="stock-badge low"><i class="fa-solid fa-triangle-exclamation"></i> Low: ${stock} left</span>`
        : `<span class="stock-badge ok"><i class="fa-solid fa-check"></i> In Stock (${stock})</span>`;
    return `
      <div class="prod-card ${outStock?'out-of-stock':''}" style="animation-delay:${i*.04}s">
        <div class="prod-em"><i class="${p.em}"></i></div>
        <div class="prod-name">${p.name}</div>
        <div class="prod-price">&#8369;${p.price.toFixed(2)}</div>
        ${badge}
        <button class="btn-atc" onclick="addToCart('${p.docId}')" ${outStock?'disabled':''}>
          ${outStock ? '<i class="fa-solid fa-ban"></i> Out of Stock' : '<i class="fa-solid fa-plus"></i> Add to Cart'}
        </button>
      </div>`;
  }).join('');

  const sProds = document.getElementById('s-prods');
  const sCart  = document.getElementById('s-cart');
  if (sProds) sProds.textContent = allProducts.length;
  if (sCart)  sCart.textContent  = cart.reduce((s,c) => s+c.qty, 0);
  loadMyOrdersCount();
}

async function loadMyOrdersCount() {
  if (!currentUser) return;
  const snap = await db.collection(ORDERS).where('userId','==',currentUser.id).get();
  const el = document.getElementById('s-orders');
  if (el) el.textContent = snap.size;
}

function setCat(cat, btn) {
  currentCat = cat;
  document.querySelectorAll('.fb').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderStore();
}

function filterProds() { renderStore(); }

/* ============================================================
   SECTION 8: CART
   ============================================================ */
function addToCart(docId) {
  const p = allProducts.find(p => p.docId === docId);
  if (!p) return;
  const stock = p.stock ?? 0;
  if (stock <= 0) { showToast('<i class="fa-solid fa-ban"></i> Out of stock!'); return; }
  const ex = cart.find(c => c.docId === docId);
  const curQty = ex ? ex.qty : 0;
  if (curQty >= stock) { showToast('<i class="fa-solid fa-triangle-exclamation"></i> Only ' + stock + ' left!'); return; }
  if (ex) ex.qty++;
  else cart.push({ ...p, qty: 1 });
  updateCartBadge();
  showToast('<i class="fa-solid fa-check"></i> ' + p.name + ' added!');
  renderStore();
}

function updateCartBadge() {
  const b = document.getElementById('cart-badge');
  if (b) b.textContent = cart.reduce((s,c) => s+c.qty, 0);
}

function goCart() { showPage('page-cart'); }

function renderCart() {
  const listEl = document.getElementById('cart-list');
  const sumEl  = document.getElementById('cart-sum');
  if (!listEl) return;

  if (!cart.length) {
    listEl.innerHTML = `<div class="empty-msg"><div class="empty-ic"><i class="fa-solid fa-cart-shopping"></i></div><p>Your cart is empty.</p></div>`;
    if (sumEl) sumEl.innerHTML = '';
    return;
  }

  listEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="ci-em"><i class="${item.em}"></i></div>
      <div class="ci-info">
        <div class="ci-name">${item.name}</div>
        <div class="ci-price">&#8369;${(item.price*item.qty).toFixed(2)}</div>
      </div>
      <div class="ci-ctrl">
        <button class="qbtn" onclick="changeQty('${item.docId}',-1)">&#8722;</button>
        <span class="qnum">${item.qty}</span>
        <button class="qbtn" onclick="changeQty('${item.docId}',1)">+</button>
        <button class="rem-btn" onclick="removeFromCart('${item.docId}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('');

  const sub = cart.reduce((s,c) => s+c.price*c.qty, 0);
  if (sumEl) sumEl.innerHTML = `
    <div class="cart-sum">
      <div class="sum-row"><span>Subtotal</span><span>&#8369;${sub.toFixed(2)}</span></div>
      <div class="sum-row"><span>Delivery</span><span style="color:var(--green);font-weight:700"><i class="fa-solid fa-truck"></i> FREE</span></div>
      <div class="sum-row total"><span>Total</span><span>&#8369;${sub.toFixed(2)}</span></div>
      <br/>
      <button class="btn-main" onclick="showPage('page-checkout')"><i class="fa-solid fa-arrow-right"></i> Proceed to Checkout</button>
    </div>`;
}

function changeQty(docId, delta) {
  const item = cart.find(c => c.docId === docId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(docId);
  else { updateCartBadge(); renderCart(); }
}

function removeFromCart(docId) {
  cart = cart.filter(c => c.docId !== docId);
  updateCartBadge();
  renderCart();
}

/* ============================================================
   SECTION 9: CHECKOUT
   ============================================================ */
function renderCheckoutSummary() {
  const el  = document.getElementById('ck-summary');
  if (!el) return;
  const sub = cart.reduce((s,c) => s+c.price*c.qty, 0);
  el.innerHTML = cart.map(item =>
    `<div class="ck-sum-item"><span><i class="${item.em}"></i> ${item.name} &times;${item.qty}</span><span>&#8369;${(item.price*item.qty).toFixed(2)}</span></div>`
  ).join('') + `<div class="ck-sum-total"><span>Total</span><span>&#8369;${sub.toFixed(2)}</span></div>`;

  selectedPay = null;
  document.querySelectorAll('.pay-card').forEach(p => p.classList.remove('sel'));
  const gb = document.getElementById('gcash-box');
  if (gb) gb.classList.remove('show');
}

function selPay(type) {
  selectedPay = type;
  document.querySelectorAll('.pay-card').forEach(p => p.classList.remove('sel'));
  const card = document.getElementById('pc-' + type);
  if (card) card.classList.add('sel');
  const gb = document.getElementById('gcash-box');
  if (gb) gb.classList.toggle('show', type === 'gcash');
}

async function placeOrder() {
  if (!cart.length)  { showToast('<i class="fa-solid fa-triangle-exclamation"></i> Cart is empty!'); return; }
  if (!selectedPay)  { showToast('<i class="fa-solid fa-triangle-exclamation"></i> Select payment method.'); return; }
  const note = document.getElementById('ck-note')?.value.trim();
  if (!note)         { showToast('<i class="fa-solid fa-triangle-exclamation"></i> Enter pickup location.'); return; }

  setLoading(true, 'Placing order...');
  try {
    const sub     = cart.reduce((s,c) => s+c.price*c.qty, 0);
    const orderId = 'ORD-' + Date.now().toString().slice(-6);
    await db.collection(ORDERS).add({
      orderId,
      userId:    currentUser.id,
      userName:  currentUser.name,
      items:     cart.map(c => ({ docId:c.docId, name:c.name, em:c.em, price:c.price, qty:c.qty })),
      total:     sub,
      payment:   selectedPay,
      note,
      status:    'Processing',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    // Deduct stock
    for (const item of cart) {
      const prod = allProducts.find(p => p.docId === item.docId);
      if (prod) {
        const newStock = Math.max(0, (prod.stock ?? 0) - item.qty);
        await db.collection(PRODS).doc(item.docId).update({ stock: newStock });
        prod.stock = newStock;
      }
    }

    const selectedPayLabel = selectedPay === 'gcash' ? 'GCash QR' : 'Cash on Pickup';
    cart = []; selectedPay = null;
    updateCartBadge();
    const noteEl = document.getElementById('ck-note');
    if (noteEl) noteEl.value = '';
    const confMsg = document.getElementById('conf-msg');
    if (confMsg) confMsg.textContent = 'Order #' + orderId + ' received! Payment: ' + selectedPayLabel + '. Pickup: ' + note;
    showPage('page-confirm');
    showToast('<i class="fa-solid fa-circle-check"></i> Order placed!');
  } catch (e) {
    showToast('Error placing order. Try again.');
    console.error(e);
  }
  setLoading(false);
}

/* ============================================================
   SECTION 10: MY ORDERS — Real-time
   ============================================================ */
function loadMyOrders() {
  const el = document.getElementById('orders-wrap');
  if (!el) return;
  el.innerHTML = `<div class="empty-msg"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>`;
  if (ordersUnsub) { ordersUnsub(); ordersUnsub = null; }

  ordersUnsub = db.collection(ORDERS)
    .where('userId', '==', currentUser.id)
    .onSnapshot(snap => {
      if (snap.empty) {
        el.innerHTML = `<div class="empty-msg"><div class="empty-ic"><i class="fa-solid fa-box"></i></div><p>No orders yet.</p></div>`;
        return;
      }
      const docs = snap.docs.slice().sort((a, b) => {
        const aTs = a.data().createdAt?.toMillis?.() ?? 0;
        const bTs = b.data().createdAt?.toMillis?.() ?? 0;
        return bTs - aTs;
      });
      el.innerHTML = docs.map(d => {
        const o = d.data();
        return `
          <div class="ord-card">
            <div class="ord-top">
              <span class="ord-id"><i class="fa-solid fa-hashtag"></i> ${o.orderId}</span>
              <span class="ord-badge ${(o.status||'').toLowerCase().replace(/ /g,'')}">${o.status}</span>
            </div>
            <div class="ord-items">${o.items.map(i=>`<i class="${i.em}"></i> ${i.name} &times;${i.qty}`).join(' &bull; ')}</div>
            <div class="ord-meta"><strong>&#8369;${o.total.toFixed(2)}</strong> &bull; ${o.payment==='gcash'?'GCash':'Cash'}</div>
            <div class="ord-meta" style="margin-top:4px"><i class="fa-solid fa-location-dot" style="color:var(--red)"></i> ${o.note}</div>
          </div>`;
      }).join('');
    }, err => {
      console.error(err);
      el.innerHTML = `<div class="empty-msg"><div class="empty-ic"><i class="fa-solid fa-triangle-exclamation"></i></div><p>Unable to load orders.</p><small>Check your connection and refresh.</small></div>`;
    });
}

/* ============================================================
   SECTION 11: ADMIN — Real-time Orders
   ============================================================ */
function loadAdminOrders() {
  const el = document.getElementById('adm-ord-list');
  if (!el) return;
  el.innerHTML = `<div style="padding:20px;color:var(--muted)"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>`;
  if (ordersUnsub) { ordersUnsub(); ordersUnsub = null; }

  ordersUnsub = db.collection(ORDERS)
    .onSnapshot(snap => {
      if (snap.empty) { el.innerHTML = '<p style="color:var(--muted);padding:20px">No orders yet.</p>'; return; }
      const docs = snap.docs.slice().sort((a, b) => {
        const aTs = a.data().createdAt?.toMillis?.() ?? 0;
        const bTs = b.data().createdAt?.toMillis?.() ?? 0;
        return bTs - aTs;
      });
      el.innerHTML = docs.map(d => {
        const o   = d.data();
        const fid = d.id;
        return `
          <div class="adm-ord-card" id="ocard-${fid}">
            <div class="adm-ord-top">
              <strong><i class="fa-solid fa-hashtag"></i> ${o.orderId}</strong>
              <span class="ord-badge ${(o.status||'').toLowerCase().replace(/ /g,'')}">${o.status}</span>
            </div>
            <div class="adm-det"><i class="fa-solid fa-user" style="color:var(--blue)"></i> ${o.userName} &nbsp;&bull;&nbsp; ${o.payment==='gcash'?'GCash QR':'Cash on Pickup'}</div>
            <div class="adm-det"><i class="fa-solid fa-location-dot" style="color:var(--red)"></i> ${o.note}</div>
            <div class="adm-det">${o.items.map(i=>`<i class="${i.em}"></i> ${i.name} &times;${i.qty}`).join(' &bull; ')}</div>
            <div class="adm-det"><strong>Total: &#8369;${o.total.toFixed(2)}</strong></div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap">
              <select class="status-sel" id="sel-${fid}">
                <option value="Processing">Processing</option>
                <option value="On the Way">On the Way</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <button class="btn-stock" onclick="saveOrderStatus('${fid}','${o.userId}','${o.orderId}')">
                <i class="fa-solid fa-floppy-disk"></i> Save Status
              </button>
            </div>
          </div>`;
      }).join('');
      // Set correct select values after render
      docs.forEach(d => {
        const sel = document.getElementById('sel-' + d.id);
        if (sel) sel.value = d.data().status || 'Processing';
      });
    }, err => {
      console.error(err);
      el.innerHTML = '<p style="color:var(--muted);padding:20px"><i class="fa-solid fa-triangle-exclamation"></i> Unable to load admin orders.</p>';
    });
}

async function saveOrderStatus(firestoreId, userId, orderId) {
  const sel = document.getElementById('sel-' + firestoreId);
  if (!sel) return;
  const newStatus = sel.value;
  try {
    await db.collection(ORDERS).doc(firestoreId).update({ status: newStatus });
    const badge = document.querySelector(`#ocard-${firestoreId} .ord-badge`);
    if (badge) { badge.className = 'ord-badge ' + newStatus.toLowerCase().replace(/ /g,''); badge.textContent = newStatus; }
    showToast('<i class="fa-solid fa-floppy-disk"></i> Saved: ' + newStatus);
    await db.collection(NOTIFS).add({
      userId, orderId,
      message:   'Your order #' + orderId + ' is now: ' + newStatus,
      status:    newStatus, read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  } catch (e) { showToast('Error saving.'); console.error(e); }
}

/* ============================================================
   SECTION 12: ADMIN — Products
   ============================================================ */
function aTab(tab, btn) {
  document.querySelectorAll('.adm-sec').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  const sec = document.getElementById('adm-' + tab);
  if (sec) sec.classList.add('active');
  if (btn) btn.classList.add('active');
  if (tab === 'orders')    loadAdminOrders();
  if (tab === 'products')  renderAdminProducts();
  if (tab === 'inquiries') loadAdminInquiries();
}

function renderAdminProducts() {
  const el = document.getElementById('adm-prod-list');
  if (!el) return;
  el.innerHTML = allProducts.map(p => {
    const stock = p.stock ?? 0;
    const out   = stock === 0;
    const low   = stock > 0 && stock <= 5;
    const color = out ? 'var(--red)' : low ? '#c49b00' : 'var(--green)';
    const icon  = out ? 'fa-xmark' : low ? 'fa-triangle-exclamation' : 'fa-check';
    const label = out ? 'Out of Stock' : low ? 'Low Stock' : 'In Stock';
    return `
      <div class="adm-prod-item">
        <div class="prod-icon-box"><i class="${p.em}"></i></div>
        <div class="info">
          <strong>${p.name}</strong>
          <span>&#8369;${p.price} &bull; ${p.cat} &bull; <span style="color:${color};font-weight:700"><i class="fa-solid ${icon}"></i> ${label} (${stock})</span></span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
          <input type="number" min="0" value="${stock}" id="stk-${p.docId}"
            style="width:70px;padding:6px 10px;border:1.5px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;outline:none;"
            onkeydown="if(event.key==='Enter') updateStock('${p.docId}')"/>
          <button class="btn-stock" onclick="updateStock('${p.docId}')"><i class="fa-solid fa-floppy-disk"></i></button>
          <button class="btn-del" onclick="deleteProduct('${p.docId}')"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>`;
  }).join('');
}

async function addProd() {
  const name  = document.getElementById('np-name')?.value.trim();
  const price = parseFloat(document.getElementById('np-price')?.value);
  const cat   = document.getElementById('np-cat')?.value;
  const em    = document.getElementById('np-em')?.value.trim() || 'fa-solid fa-box';
  const stock = parseInt(document.getElementById('np-stock')?.value) || 0;
  if (!name || isNaN(price)) { showToast('Fill in name and price.'); return; }
  setLoading(true, 'Adding product...');
  try {
    const ref = await db.collection(PRODS).add({ name, price, cat, em, stock });
    allProducts.push({ docId: ref.id, name, price, cat, em, stock });
    ['np-name','np-price','np-em','np-stock'].forEach(i => { const el = document.getElementById(i); if (el) el.value = ''; });
    renderAdminProducts();
    showToast('<i class="fa-solid fa-check"></i> Product added!');
  } catch (e) { showToast('Error adding product.'); }
  setLoading(false);
}

async function updateStock(docId) {
  const input = document.getElementById('stk-' + docId);
  if (!input) return;
  const val = parseInt(input.value);
  if (isNaN(val) || val < 0) { showToast('Enter valid stock.'); return; }
  try {
    await db.collection(PRODS).doc(docId).update({ stock: val });
    const p = allProducts.find(p => p.docId === docId);
    if (p) p.stock = val;
    renderAdminProducts();
    showToast('<i class="fa-solid fa-check"></i> Stock updated!');
  } catch (e) { showToast('Error updating stock.'); }
}

async function deleteProduct(docId) {
  if (!confirm('Delete this product?')) return;
  try {
    await db.collection(PRODS).doc(docId).delete();
    allProducts = allProducts.filter(p => p.docId !== docId);
    renderAdminProducts();
    showToast('Product deleted.');
  } catch (e) { showToast('Error deleting.'); }
}

async function loadAdminInquiries() {
  const el = document.getElementById('adm-inq-list');
  if (!el) return;
  el.innerHTML = `<div style="padding:20px;color:var(--muted)"><i class="fa-solid fa-spinner fa-spin"></i> Loading...</div>`;
  try {
    const snap = await db.collection(ORDERS).orderBy('createdAt','desc').get();
    if (snap.empty) { el.innerHTML = '<p style="color:var(--muted)">No notes yet.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const o = d.data();
      return `<div class="inq-card"><strong><i class="fa-solid fa-hashtag"></i> ${o.orderId} &mdash; ${o.userName}</strong><p><i class="fa-solid fa-location-dot" style="color:var(--red)"></i> ${o.note}</p></div>`;
    }).join('');
  } catch (e) { el.innerHTML = '<p style="color:var(--muted)">Error loading.</p>'; }
}

/* ============================================================
   SECTION 13: NOTIFICATIONS — Real-time
   ============================================================ */
function listenNotifications() {
  if (notifsUnsub) { notifsUnsub(); notifsUnsub = null; }
  notifsUnsub = db.collection(NOTIFS)
    .where('userId', '==', currentUser.id)
    .onSnapshot(snap => {
      const docs = snap.docs.slice().sort((a, b) => {
        const aTs = a.data().createdAt?.toMillis?.() ?? 0;
        const bTs = b.data().createdAt?.toMillis?.() ?? 0;
        return bTs - aTs;
      });
      const unread = docs.filter(d => !d.data().read).length;
      const badge  = document.getElementById('notif-badge');
      if (badge) { badge.textContent = unread; badge.style.display = unread > 0 ? 'flex' : 'none'; }
      snap.docChanges().forEach(change => {
        if (change.type === 'added' && !change.doc.data().read) {
          const n = change.doc.data();
          const icons = { 'Processing':'<i class="fa-solid fa-rotate"></i>', 'On the Way':'<i class="fa-solid fa-truck"></i>', 'Delivered':'<i class="fa-solid fa-circle-check"></i>', 'Cancelled':'<i class="fa-solid fa-circle-xmark"></i>' };
          showToast((icons[n.status]||'') + ' ' + n.message);
        }
      });
    }, err => {
      console.error(err);
      const badge = document.getElementById('notif-badge');
      if (badge) badge.style.display = 'none';
    });
}

function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  if (panel.classList.contains('open')) { panel.classList.remove('open'); return; }
  panel.classList.add('open');
  renderNotifPanel();
}

function closeNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (panel) panel.classList.remove('open');
}

async function renderNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  const icons = {
    'Processing': '<i class="fa-solid fa-rotate" style="color:#856404"></i>',
    'On the Way': '<i class="fa-solid fa-truck" style="color:#055160"></i>',
    'Delivered':  '<i class="fa-solid fa-circle-check" style="color:var(--green)"></i>',
    'Cancelled':  '<i class="fa-solid fa-circle-xmark" style="color:var(--red)"></i>',
  };
  panel.innerHTML = `
    <div class="notif-header">
      <strong><i class="fa-solid fa-bell"></i> Notifications</strong>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="notif-clear-btn" onclick="clearNotifications()">Clear</button>
        <button onclick="closeNotifPanel()"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>
    <div class="notif-list" id="notif-list-inner"><div style="padding:20px;text-align:center;color:var(--muted)"><i class="fa-solid fa-spinner fa-spin"></i></div></div>`;
  try {
    const snap = await db.collection(NOTIFS).where('userId','==',currentUser.id).get();
    const docs = snap.docs.slice().sort((a, b) => {
      const aTs = a.data().createdAt?.toMillis?.() ?? 0;
      const bTs = b.data().createdAt?.toMillis?.() ?? 0;
      return bTs - aTs;
    });
    docs.forEach(d => { if (!d.data().read) db.collection(NOTIFS).doc(d.id).update({ read: true }); });
    const badge = document.getElementById('notif-badge');
    if (badge) badge.style.display = 'none';
    const inner = document.getElementById('notif-list-inner');
    if (!inner) return;
    if (docs.length === 0) {
      inner.innerHTML = `<div class="notif-empty"><div style="font-size:36px;color:var(--border);margin-bottom:10px"><i class="fa-solid fa-bell-slash"></i></div><p>No notifications yet.</p><small>You'll be notified when your order status changes.</small></div>`;
      return;
    }
    const si = { 'Processing':{icon:'fa-rotate',color:'#856404',bg:'#fff3cd'}, 'On the Way':{icon:'fa-truck',color:'#055160',bg:'#cff4fc'}, 'Delivered':{icon:'fa-circle-check',color:'#0a8a4a',bg:'#e6f5ee'}, 'Cancelled':{icon:'fa-circle-xmark',color:'#d63031',bg:'#fff0f0'} };
    inner.innerHTML = docs.map(d => {
      const n = d.data();
      const s = si[n.status] || { icon:'fa-box', color:'var(--blue)', bg:'var(--blue-l)' };
      return `<div class="notif-item ${!n.read?'unread':''}"><div class="notif-icon" style="background:${s.bg};color:${s.color}"><i class="fa-solid ${s.icon}"></i></div><div class="notif-body"><div class="notif-msg">${n.message}</div><div class="notif-time"><span class="ord-badge ${(n.status||'').toLowerCase().replace(/ /g,'')}" style="font-size:10px;padding:2px 8px">${n.status}</span></div></div></div>`;
    }).join('');
  } catch (e) {
    console.error(e);
    const inner = document.getElementById('notif-list-inner');
    if (inner) inner.innerHTML = `<div class="notif-error"><div style="font-size:28px;color:var(--red);margin-bottom:10px"><i class="fa-solid fa-triangle-exclamation"></i></div><p>Unable to load notifications.</p><small>Try again later.</small></div>`;
  }
}

async function clearNotifications() {
  try {
    const snap = await db.collection(NOTIFS).where('userId','==',currentUser.id).get();
    for (const d of snap.docs) await db.collection(NOTIFS).doc(d.id).delete();
    const badge = document.getElementById('notif-badge');
    if (badge) badge.style.display = 'none';
    closeNotifPanel();
    showToast('Notifications cleared.');
  } catch (e) { console.error(e); }
}

document.addEventListener('click', function(e) {
  const panel = document.getElementById('notif-panel');
  const btn   = document.getElementById('notif-btn');
  if (panel?.classList.contains('open') && !panel.contains(e.target) && !btn?.contains(e.target)) {
    closeNotifPanel();
  }
});

/* ============================================================
   SECTION 14: PARTICLES
   ============================================================ */
function spawnParticles(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const colors = ['rgba(255,215,0,.2)','rgba(255,255,255,.1)','rgba(0,80,200,.25)','rgba(255,215,0,.1)'];
  function makeP() {
    if (!document.getElementById(containerId)) return;
    const p   = document.createElement('div');
    p.className = 'lpar';
    const sz  = 4 + Math.random() * 14;
    p.style.cssText = `width:${sz}px;height:${sz}px;background:${colors[Math.floor(Math.random()*colors.length)]};left:${Math.random()*100}%;animation-duration:${8+Math.random()*10}s;animation-delay:0s;border-radius:${Math.random()>.5?'50%':'30% 70% 70% 30%'}`;
    el.appendChild(p);
    setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, 20000);
  }
  for (let i = 0; i < 15; i++) setTimeout(makeP, i * 150);
  const iv = setInterval(() => { if (!document.getElementById(containerId)) { clearInterval(iv); return; } makeP(); }, 600);
}

/* ============================================================
   SECTION 15: AUTO-LOGIN + INIT
   ============================================================ */
async function initApp() {
  setLoading(true, 'Connecting...');
  spawnParticles('landing-particles');
  try {
    await loadProducts();
    const sess = JSON.parse(localStorage.getItem('pcud_session') || 'null');
    if (sess) {
      // Check if admin session
      if (sess.id === ADMIN_ID && sess.pw === ADMIN_PW) {
        loginUser({ docId: 'admin', id: ADMIN_ID, name: 'Admin', role: 'admin', pw: ADMIN_PW });
        setLoading(false);
        return;
      }
      // Check student session
      const snap = await db.collection(USERS).where('id','==',sess.id).get();
      if (!snap.empty) {
        const u = snap.docs[0].data();
        if (u.pw === sess.pw) {
          loginUser({ docId: snap.docs[0].id, ...u });
          setLoading(false);
          return;
        }
      }
      localStorage.removeItem('pcud_session');
    }
  } catch (e) { console.error('Init error:', e); }
  setLoading(false);
}

initApp();