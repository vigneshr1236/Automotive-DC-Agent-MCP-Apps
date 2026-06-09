import { App } from "@modelcontextprotocol/ext-apps";
import { webLightTheme, webDarkTheme } from "@fluentui/tokens";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export {};

const TECH_B64 = ""
const WH_B64 = ""
function applyTheme(theme: string) {
  const tokens = theme === 'dark' ? webDarkTheme : webLightTheme;
  for (const [k, v] of Object.entries(tokens))
    (document.documentElement.style as any).setProperty('--' + k, v);
}

function esc(text: unknown): string {
  const d = document.createElement('div');
  d.textContent = String(text ?? '');
  return d.innerHTML;
}

function vehicleEmoji(v: unknown): string {
  const s = String(v ?? '').toLowerCase();
  return s === 'bike' ? '🏍️' : s === 'scooter' ? '🛵' : '🚗';
}

function stars(r: number): string {
  if (!isFinite(r)) return '';
  return '★'.repeat(Math.floor(r)) + (r % 1 >= 0.5 ? '½' : '');
}

const AVATAR_GRADIENTS: [string, string][] = [
  ['#ff6b2b','#ff9e2b'],
  ['#7c3aed','#c026d3'],
  ['#0369a1','#0ea5e9'],
  ['#be185d','#f43f5e'],
  ['#065f46','#10b981'],
  ['#b45309','#f59e0b'],
];
function avatarGradient(name: string): [string, string] {
  const idx = (name.charCodeAt(0) ?? 0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[idx];
}

function vehicleColor(v: unknown) {
  const s = String(v ?? '').toLowerCase();
  if (s === 'bike')    return { bg: 'linear-gradient(135deg,#f97316,#fb923c)', glow: '#f97316', text: '#fff', label: 'Two-Wheeler' };
  if (s === 'scooter') return { bg: 'linear-gradient(135deg,#0891b2,#22d3ee)', glow: '#0891b2', text: '#fff', label: 'Scooter' };
  return                      { bg: 'linear-gradient(135deg,#4f46e5,#818cf8)', glow: '#4f46e5', text: '#fff', label: 'Four-Wheeler' };
}

const WH_GRADS: [string, string][] = [
  ['#1e40af','#3b82f6'],
  ['#7c3aed','#a855f7'],
  ['#0f766e','#14b8a6'],
  ['#c2410c','#f97316'],
];
const WH_ICONS = ['🔧','🛠️','⚙️','🔩'];

let currentCustomer: any = null;
let currentSelectedTech: any = null;
let currentSelectedWh: any = null;

function renderLoading() {
  document.getElementById('widget-root')!.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <span class="shimmer-text">Locating field resources…</span>
    </div>`;
}

function renderError(msg: string) {
  document.getElementById('widget-root')!.innerHTML = `
    <div class="error-state">
      <span style="font-size:2rem">⚠️</span>
      <div class="error-title">Something went wrong</div>
      <div class="error-hint">${esc(msg)}</div>
      <div class="error-hint">Please try again from the chat.</div>
    </div>`;
}

function showDetailCard(a: any) {
  document.querySelector('.detail-overlay')?.remove();
  const mapPanel = document.querySelector('.map-panel');
  if (!mapPanel) return;
  const [c1, c2] = avatarGradient(a.name);
  const dist      = isFinite(a.distanceKm) ? `${a.distanceKm.toFixed(1)} km`   : '—';
  const eta       = isFinite(a.etaMinutes) ? `${Math.round(a.etaMinutes)} min` : '—';
  const rat       = isFinite(a.rating) ? a.rating.toFixed(1) : '—';
  const ratingPct = isFinite(a.rating) ? `${(a.rating / 5 * 100).toFixed(0)}%` : '0%';
  const photoHtml = a.photo
    ? `<img src="${esc(a.photo)}" alt="${esc(a.name)}" onerror="this.style.display='none'">`
    : esc(a.name.charAt(0).toUpperCase());
  const overlay = document.createElement('div');
  overlay.className = 'detail-overlay';
  overlay.innerHTML = `
    <div class="detail-card">
      <button class="detail-close" aria-label="Close">✕</button>
      <div class="detail-photo-wrap">
        <div class="detail-photo" style="background:linear-gradient(135deg,${c1},${c2})">${photoHtml}</div>
        <div class="detail-photo-ring"></div>
      </div>
      <div class="detail-name">${esc(a.name)}</div>
      <div class="detail-id">ID: ${esc(a.agentId)}</div>
      <div class="detail-chips">
        <span class="sb-available"><span class="sb-dot"></span>Available</span>
        ${isFinite(a.distanceKm) ? `<span class="chip-sm chip-dist">📍 ${esc(dist)}</span>` : ''}
        ${isFinite(a.etaMinutes) ? `<span class="chip-sm chip-eta">⚡ ETA ${esc(eta)}</span>` : ''}
      </div>
      <div class="detail-divider"></div>
      <div class="detail-meta">
        <div class="detail-meta-row">
          <span class="detail-meta-icon">${vehicleEmoji(a.vehicle)}</span>
          <span class="detail-meta-label">Vehicle</span>
          <span class="detail-meta-val">${esc(a.vehicle)}</span>
        </div>
        <div class="detail-meta-row">
          <span class="detail-meta-icon">📞</span>
          <span class="detail-meta-label">Phone</span>
          <span class="detail-meta-val">${esc(a.phone)}</span>
        </div>
        <div class="detail-meta-row detail-rating-row">
          <span class="detail-meta-icon">⭐</span>
          <span class="detail-meta-label">Rating</span>
          <span class="detail-rating-val">${rat}</span>
          <div class="rating-bar"><div class="rating-fill" style="width:${ratingPct}"></div></div>
          <span class="rating-stars">${stars(a.rating)}</span>
        </div>
        ${a.specialization ? `<div class="detail-meta-row">
          <span class="detail-meta-icon">🛠️</span>
          <span class="detail-meta-label">Skills</span>
          <span class="detail-meta-val">${esc(a.specialization)}</span>
        </div>` : ''}
        ${a.jobsToday != null ? `<div class="detail-meta-row">
          <span class="detail-meta-icon">📋</span>
          <span class="detail-meta-label">Jobs Today</span>
          <span class="detail-meta-val">${esc(String(a.jobsToday))} completed</span>
        </div>` : ''}
      </div>
      <button class="detail-dispatch-btn">🚀 Dispatch Now</button>
    </div>`;
  overlay.addEventListener('click', (e: MouseEvent) => { if (e.target === overlay) overlay.remove(); });
  (overlay.querySelector('.detail-close') as HTMLElement).addEventListener('click', () => overlay.remove());
  (overlay.querySelector('.detail-dispatch-btn') as HTMLElement).addEventListener('click', (e: Event) => {
    e.stopPropagation(); overlay.remove(); sendDispatch(a);
  });
  mapPanel.appendChild(overlay);
}

let mapInstance: ReturnType<typeof L.map> | null = null;

function buildMap(customer: any, agents: any[], warehouseList: any[]) {
  const el = document.getElementById('map');
  if (!el) return;
  if (mapInstance) { mapInstance.remove(); mapInstance = null; }

  const map = L.map(el, { attributionControl: false, zoomControl: false }).setView([customer.lat, customer.lng], 14);
  L.control.zoom({ position: 'topright' }).addTo(map);
  mapInstance = map;

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '© <a href="https://openstreetmap.org">OSM</a> © <a href="https://carto.com">CARTO</a>',
    maxZoom: 19
  }).addTo(map);

  const custIcon = L.divIcon({
    className: '',
    html: `<div style="position:relative;width:42px;height:42px;">
      <div style="position:absolute;top:50%;left:50%;width:58px;height:58px;border-radius:50%;background:rgba(14,165,233,0.22);animation:pulseRing 2.2s ease-out infinite;"></div>
      <div style="position:absolute;top:0;left:0;background:linear-gradient(135deg,#0369a1,#0ea5e9);width:42px;height:42px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 18px rgba(3,105,161,0.55);display:flex;align-items:center;justify-content:center;font-size:18px;">
        <span style="transform:rotate(45deg)">🧑‍💼</span>
      </div>
    </div>`,
    iconSize: [42,42], iconAnchor: [21,42], popupAnchor: [0,-46]
  });
  L.marker([customer.lat, customer.lng], { icon: custIcon })
    .addTo(map)
    .bindPopup(`<div><b style="color:#6366f1;font-size:14px">${esc(customer.name)}</b><br><span style="color:#64748b;font-size:12px">📍 ${esc(customer.address)}</span></div>`)
    .openPopup();

  agents.forEach((a: any) => {
    const [c1, c2] = avatarGradient(a.name);
    const vc = vehicleColor(a.vehicle);
    const pulse = `<div style="position:absolute;top:50%;left:50%;width:50px;height:50px;border-radius:50%;background:${c1}30;animation:pulseRing 1.9s ease-out infinite;"></div>`;
    let innerHtml = esc(a.name.charAt(0).toUpperCase());
    if (a.photo) innerHtml = `<img src="${esc(a.photo)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;" onerror="this.style.display='none'" alt="">`;
    const icon = L.divIcon({
      className: '',
      html: `<div style="position:relative;width:36px;height:36px;">${pulse}<div style="position:absolute;top:0;left:0;background:linear-gradient(135deg,${c1},${c2});width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 16px ${c1}70;display:flex;align-items:center;justify-content:center;font-size:15px;overflow:hidden;">${innerHtml}</div></div>`,
      iconSize: [36,36], iconAnchor: [18,18], popupAnchor: [0,-22]
    });
    const dist = isFinite(a.distanceKm) ? `${a.distanceKm.toFixed(1)} km` : '—';
    const eta  = isFinite(a.etaMinutes) ? `${Math.round(a.etaMinutes)} min` : '—';
    const rat  = isFinite(a.rating) ? a.rating.toFixed(1) : '—';
    L.marker([a.lat, a.lng], { icon }).addTo(map)
      .bindPopup(`<div style="min-width:170px"><b style="color:${c1};font-size:14px">${esc(a.name)}</b><span style="float:right;background:rgba(16,185,129,0.12);color:#059669;font-size:11px;font-weight:700;padding:1px 8px;border-radius:7px">✅ Available</span><br><span style="display:inline-flex;align-items:center;gap:4px;margin-top:5px;background:${vc.bg};color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px">${vehicleEmoji(a.vehicle)} ${esc(a.vehicle)} · ${vc.label}</span><br><span style="color:#475569;font-size:12px;margin-top:4px;display:block">📍 ${dist} &nbsp;⚡ ETA ${eta} &nbsp;★ ${rat}</span><span style="color:#64748b;font-size:12px">📞 ${esc(a.phone)}</span></div>`);
    L.polyline([[customer.lat,customer.lng],[a.lat,a.lng]],{color:c1,weight:2,opacity:0.28,dashArray:'5 8'}).addTo(map);
  });

  (warehouseList||[]).forEach((wh: any) => {
    if (!isFinite(wh.lat)||!isFinite(wh.lng)) return;
    const inStock = wh.items.filter((i: any)=>i.available).length;
    const total   = wh.items.length;
    const depotSvg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='%23fff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'/></svg>`;
    const depotIcon = L.divIcon({
      className: '',
      html: `<div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;"><div style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(99,102,241,0.18);animation:pulseRing 2.6s ease-out infinite;"></div><div style="width:34px;height:34px;border-radius:50%;background:#6366f1;border:2.5px solid #fff;box-shadow:0 3px 12px rgba(99,102,241,0.5);display:flex;align-items:center;justify-content:center;"><img src="data:image/svg+xml,${depotSvg}" width="18" height="18"></div></div>`,
      iconSize: [40,40], iconAnchor: [20,20], popupAnchor: [0,-22]
    });
    L.marker([wh.lat,wh.lng],{icon:depotIcon}).addTo(map)
      .bindPopup(`<div style="min-width:170px"><b style="color:#6366f1;font-size:14px">🏢 ${esc(wh.name)}</b><span style="float:right;background:${inStock>0?'rgba(16,185,129,0.1)':'rgba(148,163,184,0.1)'};color:${inStock>0?'#059669':'#94a3b8'};font-size:11px;font-weight:700;padding:1px 8px;border-radius:7px">${inStock}/${total} ready</span>${wh.dist?`<br><span style="color:#94a3b8;font-size:12px">📍 ${esc(wh.dist)} away</span>`:''}<br><div style="margin-top:5px;display:flex;flex-direction:column;gap:2px">${wh.items.map((it: any)=>`<span style="font-size:11px;color:${it.available?'#059669':'#94a3b8'}">${it.available?'✅':'❌'} ${esc(it.name)}</span>`).join('')}</div></div>`);
  });

  const pts: [number,number][] = [
    [customer.lat,customer.lng],
    ...agents.map((a: any)=>[a.lat,a.lng] as [number,number]),
    ...(warehouseList||[]).filter((w: any)=>isFinite(w.lat)&&isFinite(w.lng)).map((w: any)=>[w.lat,w.lng] as [number,number])
  ];
  map.fitBounds(L.latLngBounds(pts),{padding:[44,44]});
}

let routeLayer: any = null;
let routePanelEl: HTMLElement|null = null;
let activeRouteId: string|null = null;
let routeSeq = 0;

const ROUTE_PLACEHOLDER=`<div class="route-info-header"><span>🗺️ Route</span></div><div class="route-loading">Select a technician to see the route.</div>`;
function clearRoute() {
  if (routeLayer&&mapInstance){mapInstance.removeLayer(routeLayer);routeLayer=null;}
  const p=document.getElementById('route-panel');if(p)p.innerHTML=ROUTE_PLACEHOLDER;
  routePanelEl=null;activeRouteId=null;
}

function fmtSecs(s: number){return s<3600?`${Math.round(s/60)} min`:`${(s/3600).toFixed(1)} hr`;}
function fmtMeters(m: number){return m>=1000?`${(m/1000).toFixed(1)} km`:`${Math.round(m)} m`;}
function haverDist(a: {lat:number;lng:number},b: {lat:number;lng:number}){
  const R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLng=(b.lng-a.lng)*Math.PI/180;
  const x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;
  return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}

async function showRoute(agent: any,warehouseList: any[],customer: any,forcedWh: any=null){
  if(!mapInstance)return;
  clearRoute();
  activeRouteId=agent.agentId;
  const mySeq=++routeSeq;
  const panel=document.getElementById('route-panel');
  if(!panel)return;
  panel.innerHTML=`<div class="route-info-header"><span>🗺️ Route</span></div><div class="route-loading"><div class="spinner" style="width:26px;height:26px;margin:0 auto 8px"></div>Calculating route…</div>`;
  routePanelEl=panel;
  const allValidWh=warehouseList.filter((w: any)=>w.lat&&w.lng);
  let wh: any;
  if(forcedWh&&isFinite(forcedWh.lat)&&isFinite(forcedWh.lng)){wh=forcedWh;}
  else{
    const inStockWh=allValidWh.filter((w: any)=>w.items.some((i: any)=>i.available));
    const candidates=inStockWh.length?inStockWh:allValidWh;
    if(!candidates.length){panel.innerHTML=`<div class="route-info-header"><span>🗺️ Route</span></div><div class="route-loading" style="color:#ef4444">No warehouse location available.</div>`;return;}
    wh=candidates.sort((a: any,b: any)=>(haverDist(agent,a)+haverDist(a,customer))-(haverDist(agent,b)+haverDist(b,customer)))[0];
  }
  const coords=`${agent.lng},${agent.lat};${wh.lng},${wh.lat};${customer.lng},${customer.lat}`;
  let route: any,legs: any[];
  try{
    const res=await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false`);
    const json=await res.json();
    if(json.code!=='Ok'||!json.routes?.[0])throw new Error('no route');
    route=json.routes[0];legs=route.legs;
  }catch(_){
    if(mySeq!==routeSeq)return;
    panel.innerHTML=`<div class="route-info-header"><span>🗺️ Route</span></div><div class="route-loading" style="color:#ef4444">Could not fetch route. Check connection.</div>`;
    return;
  }
  if(mySeq!==routeSeq)return;
  const leg1=legs[0],leg2=legs[1];
  const [c1]=avatarGradient(agent.name);
  const group=L.layerGroup();
  L.geoJSON(route.geometry,{style:{color:'#6366f1',weight:5,opacity:0.78,lineCap:'round',lineJoin:'round'}}).addTo(group);
  L.geoJSON(route.geometry,{style:{color:'#818cf8',weight:10,opacity:0.18,lineCap:'round',lineJoin:'round'}}).addTo(group);
  const whIcon=L.divIcon({className:'',html:`<div style="width:36px;height:36px;background:linear-gradient(135deg,#f59e0b,#d97706);border-radius:50%;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 4px 14px rgba(245,158,11,0.55);">📦</div>`,iconSize:[36,36],iconAnchor:[18,18],popupAnchor:[0,-20]});
  const inStockItems=wh.items.filter((i: any)=>i.available).map((i: any)=>i.name).join(', ');
  L.marker([wh.lat,wh.lng],{icon:whIcon}).bindPopup(`<b style="color:#d97706">📦 Pickup Stop</b><br><b>${esc(wh.name)}</b><br><span style="color:#64748b;font-size:12px">Parts: ${esc(inStockItems)}</span><br><span style="color:#059669;font-size:11px">⚡ ${fmtSecs(leg1.duration)} from ${esc(agent.name)}</span>`).addTo(group);
  group.addTo(mapInstance);routeLayer=group;
  try{mapInstance.fitBounds(L.geoJSON(route.geometry).getBounds(),{padding:[50,50]});}catch(_){}
  panel.innerHTML=`
    <div class="route-info-header"><span>🗺️ Route</span></div>
    <div class="route-steps">
      <div class="rs-stop"><div class="rs-left"><div class="rs-dot" style="background:${c1};box-shadow:0 0 0 1.5px ${c1}"></div><div class="rs-line"></div></div><div class="rs-body"><div class="rs-lbl">Technician</div><div class="rs-name">${esc(agent.name)}</div><span class="rs-leg" style="background:rgba(99,102,241,0.1);color:#4338ca">📍 ${fmtMeters(leg1.distance)} &nbsp;⚡ ${fmtSecs(leg1.duration)}</span></div></div>
      <div class="rs-stop"><div class="rs-left"><div class="rs-dot" style="background:#f59e0b;box-shadow:0 0 0 1.5px #f59e0b"></div><div class="rs-line"></div></div><div class="rs-body"><div class="rs-lbl">Parts Pickup</div><div class="rs-name">${esc(wh.name)}</div><span class="rs-leg" style="background:rgba(16,185,129,0.1);color:#059669">📍 ${fmtMeters(leg2.distance)} &nbsp;⚡ ${fmtSecs(leg2.duration)}</span></div></div>
      <div class="rs-stop"><div class="rs-left"><div class="rs-dot" style="background:#6366f1;box-shadow:0 0 0 1.5px #6366f1"></div></div><div class="rs-body"><div class="rs-lbl">Customer</div><div class="rs-name">${esc(customer.name)}</div></div></div>
    </div>
    <div class="route-total">📍 ${fmtMeters(route.distance)} &nbsp;·&nbsp; ⚡ ${fmtSecs(route.duration)}</div>
    <div class="route-dispatch-wrap"><button class="route-dispatch-btn">Dispatch</button></div>`;
  const dispBtn = panel.querySelector('.route-dispatch-btn') as HTMLElement|null;
  if (dispBtn) dispBtn.addEventListener('click', () => sendDispatch(agent));
}
function renderData(data: any) {
  const md=data?.mapData??data;
  if(!md){renderError('No map data found.');return;}
  const cust=md.customer;
  const rawA=Array.isArray(md.nearbyAgents)?md.nearbyAgents:[];
  const rawI=Array.isArray(md.inventory)?md.inventory:[];
  const custLat=parseFloat(cust?.location?.latitude);
  const custLng=parseFloat(cust?.location?.longitude);
  if(!isFinite(custLat)||!isFinite(custLng)){renderError('Customer location is missing or invalid.');return;}
  const customer={lat:custLat,lng:custLng,name:String(cust.name??'Customer'),address:String(cust.location?.address??'')};
  currentCustomer=customer; currentSelectedTech=null; currentSelectedWh=null;
  const agents=rawA.map((a: any)=>({
    agentId:String(a.agentId??''),name:String(a.name??'Agent'),phone:String(a.phone??''),
    photo:a.photo?String(a.photo):null,status:String(a.status??'unknown'),
    distanceKm:parseFloat(a.distanceKm),etaMinutes:parseFloat(a.etaMinutes),
    vehicle:String(a.vehicle??''),rating:parseFloat(a.rating),
    specialization:a.specialization?String(a.specialization):null,
    jobsToday:a.jobsToday!=null?Number(a.jobsToday):null,
    lat:parseFloat(a.location?.latitude),lng:parseFloat(a.location?.longitude)
  })).filter((a: any)=>isFinite(a.lat)&&isFinite(a.lng)&&a.status.toLowerCase()==='available');
  const inventory=rawI.map((i: any)=>({
    id:String(i.id??''),name:String(i.name??'Item'),category:String(i.category??''),
    sku:String(i.sku??''),quantity:Number(i.quantity??0),available:Boolean(i.available),
    warehouse:i.warehouse?String(i.warehouse):null,warehouseDist:i.warehouseDist?String(i.warehouseDist):null,
    note:String(i.note??''),lat:parseFloat(i.location?.latitude),lng:parseFloat(i.location?.longitude)
  })).filter((i: any)=>isFinite(i.lat)&&isFinite(i.lng));

  const techCards=agents.map((a: any,idx: number)=>{
    const isBest=idx===0;
    const [c1,c2]=avatarGradient(a.name);
    const vc=vehicleColor(a.vehicle);
    const dist=isFinite(a.distanceKm)?`${a.distanceKm.toFixed(1)} km`:'—';
    const eta=isFinite(a.etaMinutes)?`${Math.round(a.etaMinutes)} min`:'—';
    const rat=isFinite(a.rating)?a.rating.toFixed(1):'—';
    const jobsLabel=a.jobsToday!=null?`${a.jobsToday} job${a.jobsToday!==1?'s':''} today`:'';
    const avatarEl=a.photo
      ?`<img class="card-avatar-img" src="${esc(a.photo)}" alt="${esc(a.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="card-avatar-fb" style="background:linear-gradient(135deg,${c1},${c2});display:none">${esc(a.name.charAt(0))}</div>`
      :`<div class="card-avatar-fb" style="background:linear-gradient(135deg,${c1},${c2})">${esc(a.name.charAt(0))}</div>`;
    return `<div class="selectable-card-new tc-list-item" data-id="${esc(a.agentId)}">
      ${isBest?`<div class="best-match-banner">⚡ Quickest Route</div>`:''}
      <div class="card-hero-row-new">
        <div class="avatar-frame-new">${avatarEl}</div>
        <div class="hero-meta-new"><span class="hero-title-new">${esc(a.name)}</span><span class="hero-subtitle-new">${esc(a.specialization||'Field Technician')}</span></div>
        <div class="radio-anchor-new"><label class="tc-radio-card" style="cursor:pointer"><input type="radio" name="tech-select" class="tc-radio-input" value="${esc(a.agentId)}" style="position:absolute;opacity:0;width:0;height:0"><span class="custom-radio-new"></span></label></div>
      </div>
      <div class="tc-tag-row">
        <span class="tc-vehicle-tag" style="background:${vc.bg}">${vehicleEmoji(a.vehicle)} ${esc(vc.label)}</span>
        ${jobsLabel?`<span class="tc-jobs-tag">📋 ${esc(jobsLabel)}</span>`:''}
      </div>
      <div class="visual-metrics-grid-new">
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-star-new"><svg fill="currentColor" viewBox="0 0 20 20" width="10" height="10"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg></div><span class="metric-value-new">${rat}</span><span class="metric-label-new">Rating</span></div>
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-time-new"><svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" width="10" height="10"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div><span class="metric-value-new">${eta}</span><span class="metric-label-new">ETA</span></div>
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-dist-new"><svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" width="10" height="10"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg></div><span class="metric-value-new">${dist}</span><span class="metric-label-new">Dist</span></div>
      </div>
    </div>`;
  }).join('');

  const warehouseMap: Record<string,any>={};
  const warehouseList: any[]=[];
  inventory.forEach((item: any)=>{
    const wh=item.warehouse||'Unknown';
    if(!warehouseMap[wh]){
      const idx=warehouseList.length;
      warehouseMap[wh]={name:wh,dist:item.warehouseDist,items:[],lat:item.lat,lng:item.lng,grad:WH_GRADS[idx%WH_GRADS.length],icon:WH_ICONS[idx%WH_ICONS.length]};
      warehouseList.push(warehouseMap[wh]);
    }
    if(item.available){warehouseMap[wh].lat=item.lat;warehouseMap[wh].lng=item.lng;}
    warehouseMap[wh].items.push(item);
  });

  const validWhs=warehouseList.filter((w: any)=>isFinite(w.lat)&&isFinite(w.lng));
  const inStockWhs=validWhs.filter((w: any)=>w.items.some((i: any)=>i.available));
  const whCandidates=inStockWhs.length?inStockWhs:validWhs;
  agents.sort((a: any,b: any)=>{
    const cost=(ag: any)=>{
      if(!isFinite(ag.lat)||!isFinite(ag.lng)||!whCandidates.length)return Infinity;
      return whCandidates.reduce((min: number,w: any)=>{const c=haverDist(ag,w)+haverDist(w,customer);return c<min?c:min;},Infinity);
    };
    return cost(a)-cost(b);
  });
  const refAgent=agents[0];
  warehouseList.sort((a: any,b: any)=>{
    if(!isFinite(a.lat)||!isFinite(a.lng))return 1;
    if(!isFinite(b.lat)||!isFinite(b.lng))return -1;
    if(!refAgent||!isFinite(refAgent.lat))return b.items.filter((i: any)=>i.available).length-a.items.filter((i: any)=>i.available).length;
    return (haverDist(refAgent,a)+haverDist(a,customer))-(haverDist(refAgent,b)+haverDist(b,customer));
  });

  const invCards=warehouseList.map((wh: any,idx: number)=>{
    const isDepotBest=idx===0;
    const [c1,c2]=wh.grad;
    const inStock=wh.items.filter((it: any)=>it.available).length;
    const total=wh.items.length;
    const stockPct=total>0?Math.round((inStock/total)*100):0;
    const stockColor=stockPct>=70?'#10b981':stockPct>=40?'#f59e0b':'#ef4444';
    const stockStatus=stockPct>=70?'Optimal':stockPct>=40?'Limited':'Critical';
    const stockBarGrad=stockPct>=70?'linear-gradient(90deg,#10b981,#34d399)':stockPct>=40?'linear-gradient(90deg,#f59e0b,#fbbf24)':'linear-gradient(90deg,#ef4444,#f87171)';
    const categories=[...new Set(wh.items.map((it: any)=>it.category))].filter(Boolean) as string[];
    const catLabel=categories.slice(0,2).join(' · ')||'General';
    const pillsHtml=wh.items.slice(0,3).map((it: any)=>`<span class="interactive-badge-new" style="background:${it.available?'#e6f4ea':'#fef2f2'};color:${it.available?'#059669':'#dc2626'}">${it.available?'✅':'❌'} ${esc(it.name)}${it.available?` ×${it.quantity}`:''}</span>`).join('');
    return `<div class="selectable-card-new wh-card-new" data-wh="${esc(wh.name)}">
      ${isDepotBest?`<div class="best-match-banner">⚡ Best Route</div>`:''}
      <div class="card-hero-row-new">
        <div class="avatar-frame-new"><div class="wh-icon-avatar-new" style="background:linear-gradient(135deg,${c1},${c2})">${wh.icon}</div></div>
        <div class="hero-meta-new"><span class="hero-title-new">${esc(wh.name)}</span><span class="hero-subtitle-new">${wh.dist?`📍 ${esc(wh.dist)} away`:`🏷️ ${esc(catLabel)}`}</span></div>
        <div class="radio-anchor-new"><label class="wh-radio-card" style="cursor:pointer"><input type="radio" name="wh-select" class="wh-radio-input" value="${esc(wh.name)}" style="position:absolute;opacity:0;width:0;height:0"><span class="custom-radio-new wh-rdot"></span></label></div>
      </div>
      <div class="tc-tag-row">${categories.slice(0,2).map((c: string)=>`<span class="tc-jobs-tag">🏷️ ${esc(c)}</span>`).join('')}<span class="tc-status-tag" style="background:${stockColor}18;color:${stockColor}">${stockStatus}</span></div>
      <div class="visual-metrics-grid-new">
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-bay-new"><svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" width="10" height="10"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg></div><span class="metric-value-new">${inStock}</span><span class="metric-label-new">In Stock</span></div>
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-dist-new"><svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" width="10" height="10"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg></div><span class="metric-value-new">${total-inStock}</span><span class="metric-label-new">Out Stock</span></div>
        <div class="metric-pill-box-new"><div class="metric-icon-wrapper-new icon-check-new"><svg fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" width="10" height="10"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div><span class="metric-value-new">${stockPct}%</span><span class="metric-label-new">Fill Rate</span></div>
      </div>
      <div class="stock-level-panel-new"><div class="stock-bar-track-new"><div class="stock-bar-fill-new" style="width:${stockPct}%;background:${stockBarGrad}"></div></div></div>
      <div class="visual-tags-container-new">${pillsHtml}</div>
    </div>`;
  }).join('');

  const circlesHtml=agents.map((a: any)=>{
    const [c1,c2]=avatarGradient(a.name);
    const eta=isFinite(a.etaMinutes)?`${Math.round(a.etaMinutes)}m`:'';
    const circleInner=a.photo?`<img src="${esc(a.photo)}" alt="${esc(a.name)}" onerror="this.style.display='none'">`:esc(a.name.charAt(0).toUpperCase());
    return `<button class="tc-circle" data-id="${esc(a.agentId)}" style="background:linear-gradient(135deg,${c1},${c2});box-shadow:0 3px 14px ${c1}80" aria-label="${esc(a.name)}"><span class="tc-circle-tip">${esc(a.name)} · ${vehicleEmoji(a.vehicle)} ${esc(a.vehicle)}</span>${circleInner}${eta?`<span class="tc-circle-eta">${eta}</span>`:''}</button>`;
  }).join('');

  const insightsMsg=(()=>{
    const nearest=agents.slice().sort((a: any,b: any)=>(a.etaMinutes??99)-(b.etaMinutes??99))[0];
    if(nearest)return `${esc(nearest.name)} is nearest — ETA ${Math.round(nearest.etaMinutes??0)} min via ${esc(nearest.vehicle)}`;
    return 'Select a technician to see route insights';
  })();

  document.getElementById('widget-root')!.innerHTML=`
    <div class="main-row">
      <div class="map-panel">
        <div id="map"></div>
        <div class="tech-circles-bar">${circlesHtml}</div>
        <div class="right-col">
          <div class="route-info-panel" id="route-panel">${ROUTE_PLACEHOLDER}</div>
          <div class="panels-row">
            <div class="tech-panel" id="tech-panel">
              <div class="tech-header" id="tech-header" style="cursor:pointer" title="Click to collapse/expand">
                <div class="tech-header-icon"><img src="data:image/png;base64,${TECH_B64}" alt="Technician"></div>
                <div style="flex:1;min-width:0"><div class="tech-header-label">Field Technicians</div></div>
                <button class="collapse-btn" aria-label="Toggle technicians"><span class="chevron">▾</span></button>
              </div>
              <div class="tc-list">${techCards||'<div style="padding:20px;text-align:center;font-size:0.8rem;color:#94a3b8">No available technicians</div>'}</div>
            </div>
            <div class="inv-panel" id="inv-panel">
              <div class="inv-header" id="inv-header" style="cursor:pointer" title="Click to collapse/expand">
                <div class="inv-header-icon"><img src="data:image/png;base64,${WH_B64}" alt="Warehouse"></div>
                <div style="flex:1;min-width:0"><div class="inv-header-label">Parts &amp; Tools Depots</div></div>
                <button class="collapse-btn" aria-label="Toggle warehouse"><span class="chevron">▾</span></button>
              </div>
              <div class="wh-list">${invCards||'<div style="padding:12px;text-align:center;font-size:0.78rem;color:#94a3b8">No inventory data</div>'}</div>
            </div>
          </div>
          <div class="smart-bar">
            <div class="smart-ico">🤖</div>
            <div class="smart-txt"><div class="smart-ttl">Smart Insights</div><div class="smart-sub">${insightsMsg}</div></div>
            <button class="smart-det">Details</button>
            <button class="smart-opt">⚡ Optimize</button>
          </div>
        </div>
      </div>
    </div>`;

  document.querySelectorAll('.tc-circle').forEach((btn: Element)=>{
    const agent=agents.find((a: any)=>a.agentId===(btn as HTMLElement).dataset.id);
    if(agent)btn.addEventListener('click',()=>showDetailCard(agent));
  });
  document.querySelectorAll('.tc-list-item').forEach((card: Element)=>{
    card.addEventListener('click',()=>{
      const radio=card.querySelector('.tc-radio-input') as HTMLInputElement|null;
      if(radio){radio.checked=true;radio.dispatchEvent(new Event('change'));}
    });
  });

  document.querySelectorAll('.tc-radio-input').forEach((radio: Element)=>{
    radio.addEventListener('change',()=>{
      const r=radio as HTMLInputElement;
      if(!r.checked)return;
      currentSelectedTech=agents.find((a: any)=>a.agentId===r.value)??null;
      document.querySelectorAll('.tc-list-item').forEach((c: Element)=>{c.classList.remove('tc-selected');c.querySelector('.custom-radio-new')?.classList.remove('checked-new');});
      r.closest('.tc-list-item')?.classList.add('tc-selected');
      if(currentSelectedTech)showRoute(currentSelectedTech,warehouseList,customer,currentSelectedWh??null);
    });
  });
  document.querySelectorAll('.wh-radio-input').forEach((radio: Element)=>{
    radio.addEventListener('change',()=>{
      const r=radio as HTMLInputElement;
      if(!r.checked)return;
      currentSelectedWh=warehouseList.find((w: any)=>w.name===r.value)??null;
      document.querySelectorAll('.wh-card-new').forEach((c: Element)=>{c.classList.remove('wh-selected');c.querySelector('.custom-radio-new')?.classList.remove('checked-new');});
      r.closest('.wh-card-new')?.classList.add('wh-selected');
      if(currentSelectedTech)showRoute(currentSelectedTech,warehouseList,customer,currentSelectedWh);
    });
  });
  document.querySelectorAll('.wh-card-new').forEach((card: Element)=>{
    card.addEventListener('click',()=>{
      const radio=card.querySelector('.wh-radio-input') as HTMLInputElement|null;
      if(radio){radio.checked=true;radio.dispatchEvent(new Event('change'));}
    });
  });
  document.getElementById('tech-header')?.addEventListener('click',(e: Event)=>{
    if((e.target as HTMLElement).closest('.tech-sort-btn'))return;
    document.getElementById('tech-panel')?.classList.toggle('collapsed');
  });
  document.getElementById('inv-header')?.addEventListener('click',()=>{document.getElementById('inv-panel')?.classList.toggle('collapsed');});

  buildMap(customer,agents,warehouseList);

  setTimeout(()=>{
    const firstTechRadio=document.querySelector('.tc-radio-input') as HTMLInputElement|null;
    if(firstTechRadio){firstTechRadio.checked=true;firstTechRadio.dispatchEvent(new Event('change'));}
    const whRadios=document.querySelectorAll('.wh-radio-input');
    if(whRadios[0]){(whRadios[0] as HTMLInputElement).checked=true;whRadios[0].dispatchEvent(new Event('change'));}
  },600);
}

function sendDispatch(agent: any) {
  if (!agent) return;
  showDispatchPopup(true, { message: `${agent.name} has been dispatched successfully.` });
}

function showDispatchLoading() {
  document.querySelector('.dispatch-popup-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'dispatch-popup-overlay';
  overlay.innerHTML = `<div class="dispatch-popup"><div class="dispatch-spinner"></div><div class="dispatch-popup-title">Creating appointment…</div><div class="dispatch-popup-sub">Please wait</div></div>`;
  document.getElementById('widget-root')?.appendChild(overlay);
}

function showDispatchPopup(success: boolean, data: any) {
  document.querySelector('.dispatch-popup-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'dispatch-popup-overlay';
  if (success) {
    overlay.innerHTML = `<div class="dispatch-popup dispatch-success">
      <div class="dispatch-popup-icon">✅</div>
      <div class="dispatch-popup-title">Appointment Created</div>
      ${data.message ? `<div class="dispatch-popup-msg">${esc(data.message)}</div>` : ''}
      <button class="dispatch-popup-close">Close</button>
    </div>`;
  } else {
    overlay.innerHTML = `<div class="dispatch-popup dispatch-error">
      <div class="dispatch-popup-icon">❌</div>
      <div class="dispatch-popup-title">Dispatch Failed</div>
      <div class="dispatch-popup-body">${esc(data.error || 'An unexpected error occurred.')}</div>
      <button class="dispatch-popup-close">Close</button>
    </div>`;
  }
  overlay.querySelector('.dispatch-popup-close')?.addEventListener('click', () => overlay.remove());
  document.getElementById('widget-root')?.appendChild(overlay);
}

const MOCK_DATA={mapData:{customer:{id:'CUST1001',name:'James Mitchell',location:{latitude:30.2672,longitude:-97.7431,address:'400 W 6th St, Austin, TX 78701'}},nearbyAgents:[{agentId:'AGT2001',name:'Tyler Brooks',phone:'+1-512-555-0182',status:'available',distanceKm:1.2,etaMinutes:5,vehicle:'Bike',rating:4.8,photo:'https://i.pravatar.cc/100?img=11',specialization:'Engine Specialist',jobsToday:3,location:{latitude:30.2741,longitude:-97.7380}},{agentId:'AGT2003',name:'Marcus Webb',phone:'+1-512-555-0247',status:'available',distanceKm:3.1,etaMinutes:12,vehicle:'Car',rating:4.9,photo:'https://i.pravatar.cc/100?img=67',specialization:'Auto Electrician',jobsToday:5,location:{latitude:30.2810,longitude:-97.7510}},{agentId:'AGT2004',name:'Sara Nguyen',phone:'+1-512-555-0364',status:'available',distanceKm:1.8,etaMinutes:7,vehicle:'Bike',rating:4.7,photo:'https://i.pravatar.cc/100?img=47',specialization:'Brake & Suspension',jobsToday:2,location:{latitude:30.2558,longitude:-97.7312}}],inventory:[{id:'INV001',name:'Engine Oil Filter',category:'Engine',sku:'ENG-OIL-04',quantity:8,available:true,warehouse:'South Lamar Depot',warehouseDist:'0.9 mi',note:'',location:{latitude:30.2554,longitude:-97.7502}},{id:'INV002',name:'Alternator Belt',category:'Electrical',sku:'EL-ALT-12',quantity:0,available:false,warehouse:'East Riverside Store',warehouseDist:'2.3 mi',note:'Restocking in 2 days',location:{latitude:30.2438,longitude:-97.7290}},{id:'INV003',name:'Brake Pad Set',category:'Brakes',sku:'BRK-PAD-07',quantity:15,available:true,warehouse:'South Lamar Depot',warehouseDist:'0.9 mi',note:'',location:{latitude:30.2571,longitude:-97.7518}},{id:'INV004',name:'Spark Plug Kit',category:'Engine',sku:'ENG-SPK-5U',quantity:3,available:true,warehouse:'Mueller Tech Hub',warehouseDist:'3.8 mi',note:'Low stock — reorder soon',location:{latitude:30.2934,longitude:-97.7063}}]}};

function useMockData(){renderData(MOCK_DATA);}

async function requestFullscreenIfSupported(){
  const ctx=app.getHostContext();
  if(ctx?.availableDisplayModes?.includes('fullscreen')&&ctx.displayMode!=='fullscreen'){
    await(app as any).requestDisplayMode({mode:'fullscreen'}).catch(()=>{});
  }
  if(ctx?.displayMode==='fullscreen')document.body.classList.add('mode-fullscreen');
  if(ctx?.theme)applyTheme(ctx.theme);
}

renderLoading();
const app=new App({name:'customer-agents-map',version:'1.0.0'},{},{autoResize:true});

app.ontoolresult=(result: any)=>{
  if(result.isError){
    const code=result.error?.code??result.structuredContent?.code;
    if(code===-32601){useMockData();}
    else{renderError(result.error?.message??'Tool returned an error.');}
    return;
  }
  const data=result.structuredContent;
  if(data?.dispatchResult){showDispatchPopup(!!data.dispatchResult.success,data.dispatchResult);return;}
  data?renderData(data):renderError('No data received from the tool.');
};

app.onhostcontextchanged=(ctx: any)=>{
  if(ctx.theme)applyTheme(ctx.theme);
  if(ctx.displayMode)document.body.classList.toggle('mode-fullscreen',ctx.displayMode==='fullscreen');
};
app.onteardown=()=>({});

try{
  await app.connect();
  await requestFullscreenIfSupported();
}catch(e: any){
  const code=e?.code??e?.data?.code;
  if(code===-32601){useMockData();}
  else{renderError(e?.message??'Failed to connect to the tool.');}
}