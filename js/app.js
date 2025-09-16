
// ----- Utilidades -----
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

// ----- Estado y storage -----
const STORAGE_PRODUCTS = 'sim_products_v1';
const STORAGE_CART = 'sim_cart_v1';

let products = loadProducts();
let cart = loadCart();

// ----- Inicialización -----
document.addEventListener('DOMContentLoaded', ()=>{
  renderProducts(products);
  updateSummary();
  bindUI();
});

// ----- Carga/guardado -----
function loadProducts(){
  const raw = localStorage.getItem(STORAGE_PRODUCTS);
  if(raw) return JSON.parse(raw);

  const defaults = [{"id": 1, "name": "Palo de helado", "price": 120.0, "stock": 10}, {"id": 2, "name": "Cono cl\u00e1sico", "price": 250.0, "stock": 8}, {"id": 3, "name": "Sundae peque\u00f1o", "price": 480.5, "stock": 5}, {"id": 4, "name": "Topping caramelo", "price": 60.0, "stock": 20}];
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(defaults));
  return defaults;
}
function saveProducts(){ localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products)); }
function loadCart(){
  const raw = localStorage.getItem(STORAGE_CART);
  return raw ? JSON.parse(raw) : [];
}
function saveCart(){ localStorage.setItem(STORAGE_CART, JSON.stringify(cart)); }

// ----- Renderizado -----
function renderProducts(list){
  const container = $('#productList');
  container.innerHTML = '';
  list.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = p.id;
    card.innerHTML = `
      <h3>${p.name}</h3>
      <p>Precio: $${p.price.toFixed(2)}</p>
      <p>Stock: <span class="stock">${p.stock}</span></p>
      <div class="meta">
        <div>
          <button class="addBtn">Agregar</button>
        </div>
        <small class="muted">ID: ${p.id}</small>
      </div>
    `;
    container.appendChild(card);
  });
  $('#productsCount').textContent = 'Productos: ' + list.length;
}


function bindUI(){
  $('#productList').addEventListener('click', handleProductListClick);
  $('#viewCartBtn').addEventListener('click', toggleCart);
  $('#clearCart').addEventListener('click', clearCart);
  $('#checkout').addEventListener('click', checkout);
  $('#searchInput').addEventListener('input', handleSearch);
  $('#addProductToggle').addEventListener('click', ()=> $('#addProductSection').classList.toggle('hidden'));
  $('#addProductForm').addEventListener('submit', handleAddProduct);
  renderCart();
}

function handleProductListClick(e){
  const addBtn = e.target.closest('.addBtn');
  if(!addBtn) return;
  const card = addBtn.closest('.card');
  const id = Number(card.dataset.id);
  addToCart(id, 1);
}

// ----- Cart logic -----
function addToCart(productId, quantity){
  const prod = products.find(p => p.id === productId);
  if(!prod || prod.stock < quantity){
    appendOutput(`No hay stock suficiente del producto ID ${productId}`);
    return;
  }
  // encontrar en carrito
  const existing = cart.find(item => item.id === productId);
  if(existing){
    if(prod.stock < existing.qty + quantity){
      appendOutput(`No queda stock para aumentar la cantidad de ${prod.name}`);
      return;
    }
    existing.qty += quantity;
  } else {
    cart.push({ id: productId, name: prod.name, price: prod.price, qty: quantity });
  }
  // disminuir stock en productos y persistir
  prod.stock -= quantity;
  saveProducts();
  saveCart();
  renderProducts(products);
  renderCart();
  updateSummary();
  appendOutput(`Se agregó ${quantity} x ${prod.name} al carrito.`);
}

function renderCart(){
  const container = $('#cartItems');
  container.innerHTML = '';
  cart.forEach(item => {
    const node = document.createElement('div');
    node.className = 'cart-item';
    node.dataset.id = item.id;
    node.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <div>Cantidad: <input class="cartQty" type="number" min="1" value="${item.qty}" /></div>
        <div>Precio u.: $${item.price.toFixed(2)}</div>
      </div>
      <div>
        <div>Subtotal: $<span class="subtotal">${(item.price*item.qty).toFixed(2)}</span></div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">
          <button class="removeItem">Eliminar</button>
        </div>
      </div>
    `;
    container.appendChild(node);
  });
  
  container.querySelectorAll('.cartQty').forEach(input=>{
    input.addEventListener('change', (ev)=>{
      const id = Number(ev.target.closest('.cart-item').dataset.id);
      const newQ = Number(ev.target.value);
      updateCartQty(id, newQ);
    });
  });
  container.querySelectorAll('.removeItem').forEach(btn=>{
    btn.addEventListener('click', (ev)=>{
      const id = Number(ev.target.closest('.cart-item').dataset.id);
      removeFromCart(id);
    });
  });
  updateTotals();
}

function updateCartQty(id, newQty){
  if(newQty < 1) return;
  const cartItem = cart.find(c => c.id === id);
  const prod = products.find(p => p.id === id);
  if(!cartItem || !prod) return;
  const available = cartItem.qty + prod.stock; 
  if(newQty > available){
    appendOutput(`Cantidad solicitada (${newQty}) supera stock disponible (${available}).`);
    renderCart(); 
    return;
  }
  // ajustar stock
  const diff = newQty - cartItem.qty;
  cartItem.qty = newQty;
  prod.stock -= diff;
  saveProducts();
  saveCart();
  renderProducts(products);
  renderCart();
  updateSummary();
  appendOutput(`Se actualizó la cantidad de ${cartItem.name} a ${newQty}.`);
}

function removeFromCart(id){
  const idx = cart.findIndex(c => c.id === id);
  if(idx === -1) return;
  const item = cart[idx];
  
  // devolver stock
  const prod = products.find(p => p.id === id);
  if(prod) prod.stock += item.qty;
  cart.splice(idx,1);
  saveProducts();
  saveCart();
  renderProducts(products);
  renderCart();
  updateSummary();
  appendOutput(`Se eliminó ${item.name} del carrito.`);
}

function clearCart(){
  // devolver stock de todos los items
  cart.forEach(item=>{
    const prod = products.find(p => p.id === item.id);
    if(prod) prod.stock += item.qty;
  });
  cart = [];
  saveProducts();
  saveCart();
  renderProducts(products);
  renderCart();
  updateSummary();
  appendOutput('Carrito vaciado.');
}

function checkout(){
  if(cart.length === 0){ appendOutput('Carrito vacío.'); return; }
  const total = cart.reduce((s,i)=> s + i.qty*i.price, 0);
  // Simular proceso: vaciar carrito y registrar "venta" en output
  appendOutput(`Pago simulado: $${total.toFixed(2)}. Gracias por su compra.`);
  cart = [];
  saveCart();
  renderCart();
  updateSummary();
}

// ----- Búsqueda y añadido de productos por usuario -----
function handleSearch(e){
  const q = e.target.value.trim().toLowerCase();
  const filtered = products.filter(p => p.name.toLowerCase().includes(q));
  renderProducts(filtered);
}

function handleAddProduct(e){
  e.preventDefault();
  const f = e.target;
  const formData = new FormData(f);
  const name = formData.get('name').trim();
  const price = Number(formData.get('price'));
  const stock = Number(formData.get('stock'));
  if(!name || price <= 0 || stock < 0) return;
  const newId = products.length ? Math.max(...products.map(p=>p.id))+1 : 1;
  const newProduct = { id:newId, name, price: Number(price), stock: Number(stock) };
  products.push(newProduct);
  saveProducts();
  renderProducts(products);
  f.reset();
  appendOutput(`Producto agregado: ${name} (ID ${newId}).`);
}

// ----- Utilidades visuales -----
function toggleCart(){ $('#cartPanel').classList.toggle('hidden'); updateSummary(); }
function updateSummary(){
  $('#cartCount').textContent = cart.reduce((s,i)=>s+i.qty,0);
  $('#totalItems').textContent = cart.reduce((s,i)=>s+i.qty,0);
}
function updateTotals(){
  const total = cart.reduce((s,i)=>s + i.qty*i.price, 0);
  $('#totalPrice').textContent = total.toFixed(2);
  $('#totalItems').textContent = cart.reduce((s,i)=>s+i.qty,0);
  $('#cartCount').textContent = cart.reduce((s,i)=>s+i.qty,0);
}
function appendOutput(text){
  const out = $('#output');
  const p = document.createElement('p');
  p.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
  out.prepend(p);
}
