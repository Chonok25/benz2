/* ============================================================
   LUXE TIME — shared application logic
   - Product catalogue
   - Cart CRUD (Create / Read / Update / Delete) via localStorage
   - Coupon handling
   - Shared render helpers (product cards, watch icon, nav, toast)
   ============================================================ */

/* ---------------- Color tokens used across products ---------------- */
const COLOR_HEX = {
  gold:   "#C9A227",
  silver: "#B9C0C6",
  black:  "#2A2822",
  rose:   "#C98A82",
  brown:  "#6B4A34",
  blue:   "#3A5F7D"
};
const COLOR_TH = {
  gold: "ทอง", silver: "เงิน", black: "ดำ",
  rose: "โรสโกลด์", brown: "น้ำตาล", blue: "น้ำเงิน"
};

/* ---------------- Product catalogue (10 items) ---------------- */
const PRODUCTS = [
  { id:"royal-gold-automatic", name:"Royal Gold Automatic", price:12900,
    colors:["black","gold","silver"], style:"chrono", cardBg:"#20180d",
    desc:"นาฬิกาอัตโนมัติหน้าปัดโครโนกราฟ ตัวเรือนโรสโกลด์" },
  { id:"silver-chronograph-pro", name:"Silver Chronograph Pro", price:8900,
    colors:["silver","black","blue"], style:"chrono", cardBg:"#141414",
    desc:"โครโนกราฟสายสตีลคลาสสิก เข็มคมชัดอ่านง่าย" },
  { id:"rose-elegance-minimal", name:"Rose Elegance Minimal", price:6900,
    colors:["rose","gold","silver"], style:"minimal", cardBg:"#1c1a19",
    desc:"ดีไซน์มินิมอลหน้าปัดเรียบ เหมาะกับทุกโอกาส" },
  { id:"noir-leather-classic", name:"Noir Leather Classic", price:7500,
    colors:["black","brown"], style:"classic", cardBg:"#181410",
    desc:"สายหนังแท้คลาสสิก หน้าปัดวันที่ครบฟังก์ชัน" },
  { id:"dark-force", name:"Dark Force", price:14500,
    colors:["gold","silver","black","rose"], style:"sport", cardBg:"#0d0d0d",
    desc:"สายสตีลทรงสปอร์ต โทนมืดหรูหรา" },
  { id:"gold-luxe", name:"Gold Luxe", price:18900,
    colors:["gold","silver","black","rose"], style:"square", cardBg:"#2a2213",
    desc:"ทรงสี่เหลี่ยมหรูหรา สายสตีลทองคู่สี" },
  { id:"minimalist", name:"Minimalist", price:6500,
    colors:["gold","silver","black","rose"], style:"minimal", cardBg:"#181511",
    desc:"หน้าปัดเรียบสายหนัง เบา สวมใส่สบายทั้งวัน" },
  { id:"diamond-crown", name:"Diamond Crown", price:29900,
    colors:["gold","silver","black","rose"], style:"diamond", cardBg:"#1a1410",
    desc:"ประดับคริสตัลรอบตัวเรือน คอลเลกชันพรีเมียมสุด" },
  { id:"skeleton-steel", name:"Skeleton Steel", price:15900,
    colors:["silver","black","gold"], style:"skeleton", cardBg:"#111111",
    desc:"หน้าปัดโครงเปิดเผยกลไก งานประกอบละเอียด" },
  { id:"aqua-sport-blue", name:"Aqua Sport Blue", price:11200,
    colors:["blue","silver","black"], style:"sport", cardBg:"#0d1a22",
    desc:"ทนน้ำ กันรอยขีดข่วน เหมาะสายลุยทุกกิจกรรม" }
];

const SIZES = ["S (14cm)", "M (16cm)", "L (18cm)"];

const COUPONS = {
  GOLD10: { pct:0.10, label:"ลด 10%" },
  CREAM15:{ pct:0.15, label:"ลด 15%" },
  VIP20:  { pct:0.20, label:"ลด 20%" }
};

/* ---------------- Money format ---------------- */
function thb(n){
  return "฿" + Math.round(n).toLocaleString("en-US");
}

/* ---------------- Watch icon (inline SVG, no external images) ---------------- */
function watchIcon(colorKey, style){
  const hex = COLOR_HEX[colorKey] || COLOR_HEX.gold;
  const face = style === "skeleton" ? "none" : "#F5EFDE";
  const strokeFace = style === "skeleton" ? hex : "#3A3628";
  return `
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="30" fill="${hex}" opacity="0.18"/>
    <rect x="42" y="4" width="16" height="16" rx="3" fill="${hex}"/>
    <rect x="42" y="80" width="16" height="16" rx="3" fill="${hex}"/>
    <circle cx="50" cy="50" r="26" fill="${face}" stroke="${hex}" stroke-width="3"/>
    ${style==="skeleton" ? `<circle cx="50" cy="50" r="16" fill="none" stroke="${hex}" stroke-width="1.5"/>` : ``}
    <circle cx="50" cy="50" r="2.4" fill="${strokeFace}"/>
    <line x1="50" y1="50" x2="50" y2="33" stroke="${strokeFace}" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="50" y1="50" x2="62" y2="55" stroke="${strokeFace}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="26" fill="none" stroke="${hex}" stroke-width="1" opacity=".5"/>
  </svg>`;
}

/* ==================================================================
   CART — CRUD layer, persisted to localStorage
   Each line item: { key, id, name, price, color, size, qty }
   ================================================================== */
const CART_KEY = "luxetime_cart_v1";
const COUPON_KEY = "luxetime_coupon_v1";

function cartRead(){
  try{
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){ return []; }
}
function cartWrite(items){
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartBadge();
}
function lineKey(id,color,size){ return `${id}__${color}__${size}`; }

/* CREATE (or increment if same product+color+size already in cart) */
function cartAdd(product, color, size, qty=1){
  const items = cartRead();
  const key = lineKey(product.id, color, size);
  const existing = items.find(i => i.key === key);
  if(existing){
    existing.qty += qty;
  }else{
    items.push({
      key, id:product.id, name:product.name, price:product.price,
      color, size, qty
    });
  }
  cartWrite(items);
  return items;
}
/* READ */
function cartGet(){ return cartRead(); }
function cartCount(){ return cartRead().reduce((s,i)=>s+i.qty,0); }
function cartSubtotal(items){ return items.reduce((s,i)=>s+i.price*i.qty,0); }

/* UPDATE */
function cartSetQty(key, qty){
  let items = cartRead();
  items = items.map(i => i.key===key ? {...i, qty:Math.max(1,qty)} : i);
  cartWrite(items);
  return items;
}
/* DELETE */
function cartRemove(key){
  const items = cartRead().filter(i => i.key !== key);
  cartWrite(items);
  return items;
}
function cartClear(){
  cartWrite([]);
  localStorage.removeItem(COUPON_KEY);
}

/* Coupon persistence (part of the same CRUD surface) */
function couponRead(){
  try{ return JSON.parse(localStorage.getItem(COUPON_KEY)) || null; }catch(e){ return null; }
}
function couponWrite(code){
  localStorage.setItem(COUPON_KEY, JSON.stringify(code));
}
function couponClear(){ localStorage.removeItem(COUPON_KEY); }

/* ---------------- Badge + toast (shared UI) ---------------- */
function updateCartBadge(){
  document.querySelectorAll("[data-cart-badge]").forEach(el=>{
    const n = cartCount();
    el.textContent = n;
    el.style.display = n > 0 ? "flex" : "none";
  });
}
function showToast(message){
  let toast = document.querySelector(".toast");
  if(!toast){
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<span>✅</span><span>${message}</span>`;
  toast.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(()=> toast.classList.remove("show"), 2200);
}

/* ---------------- Product card builder (used by Home + Products pages) ---------------- */
function buildProductCard(p){
  const card = document.createElement("div");
  card.className = "card";

  const swatches = p.colors.map((c,idx)=>
    `<button type="button" class="swatch ${idx===0?'selected':''}" data-color="${c}"
       style="background:${COLOR_HEX[c]}" aria-label="สี ${COLOR_TH[c]||c}" title="${COLOR_TH[c]||c}"></button>`
  ).join("");

  const sizeOptions = SIZES.map(s => `<option value="${s}">${s}</option>`).join("");

  card.innerHTML = `
    <div class="card-media" style="--card-bg:${p.cardBg}">${watchIcon(p.colors[0], p.style)}</div>
    <div class="card-body">
      <h3>${p.name}</h3>
      <div class="price">${thb(p.price)}</div>
      <div>
        <div class="field-label">เลือกสี</div>
        <div class="swatches">${swatches}</div>
      </div>
      <div>
        <div class="field-label">ขนาดสาย</div>
        <select class="size-select">${sizeOptions}</select>
      </div>
      <button type="button" class="btn btn-gold btn-block add-btn">
        <span>🛍️</span> เพิ่มลงตะกร้า
      </button>
    </div>`;

  const mediaEl = card.querySelector(".card-media");
  let selectedColor = p.colors[0];

  card.querySelectorAll(".swatch").forEach(sw=>{
    sw.addEventListener("click", ()=>{
      card.querySelectorAll(".swatch").forEach(s=>s.classList.remove("selected"));
      sw.classList.add("selected");
      selectedColor = sw.dataset.color;
      mediaEl.innerHTML = watchIcon(selectedColor, p.style);
    });
  });

  card.querySelector(".add-btn").addEventListener("click", ()=>{
    const size = card.querySelector(".size-select").value;
    cartAdd(p, selectedColor, size, 1);
    showToast(`${p.name} เพิ่มลงตะกร้าแล้ว`);
  });

  return card;
}

function renderProductGrid(containerId, products){
  const el = document.getElementById(containerId);
  if(!el) return;
  el.innerHTML = "";
  products.forEach(p => el.appendChild(buildProductCard(p)));
}

/* ---------------- Coupon chips (Home + Products pages) ---------------- */
function wireCouponChips(){
  document.querySelectorAll("[data-coupon-chip]").forEach(chip=>{
    chip.addEventListener("click", ()=>{
      navigator.clipboard?.writeText(chip.dataset.couponChip).catch(()=>{});
      showToast(`คัดลอกโค้ด ${chip.dataset.couponChip} แล้ว ใช้ได้ที่หน้าตะกร้า`);
    });
  });
}

/* ---------------- Mobile nav toggle ---------------- */
function wireNavToggle(){
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if(!toggle || !links) return;
  toggle.addEventListener("click", ()=> links.classList.toggle("open"));
}

/* ---------------- Boot ---------------- */
document.addEventListener("DOMContentLoaded", ()=>{
  updateCartBadge();
  wireNavToggle();
  wireCouponChips();
});
