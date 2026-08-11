const STORAGE = {
  trip: 'lama_v02_trip',
  checklist: 'lama_v02_checklist',
  roadNote: 'lama_v02_road_note',
  rating: 'lama_v02_rating',
  feedback: 'lama_v02_feedback',
  used: 'lama_v02_used_features'
};

const checklistGroups = [
  { title: 'MOTO', items: ['Presión de llantas','Estado de llantas','Frenos','Luces y direccionales','Aceite / refrigerante','Cadena o transmisión','Combustible'] },
  { title: 'PILOTO', items: ['Casco','Guantes y protecciones','Impermeable','Documentos','Celular cargado','Cargador / powerbank'] },
  { title: 'RODADA', items: ['Ruta confirmada','Punto de encuentro','Road Captain identificado','Cierre de grupo identificado','Contactos de emergencia','Ubicación compartida'] }
];

let deferredPrompt = null;
let currentPosition = null;
let holdTimer = null;
let rating = Number(localStorage.getItem(STORAGE.rating) || 0);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function getTrip(){
  try { return JSON.parse(localStorage.getItem(STORAGE.trip) || 'null'); }
  catch { return null; }
}

function saveTrip(trip){ localStorage.setItem(STORAGE.trip, JSON.stringify(trip)); }

function routeOriginValue(trip){
  if(!trip) return '';
  if(trip.originCoords) return `${trip.originCoords.lat},${trip.originCoords.lng}`;
  return trip.origin || '';
}

function googleRouteUrl(){
  const trip = getTrip();
  if(!trip?.destination) return null;
  const origin = routeOriginValue(trip);
  const params = new URLSearchParams({api:'1',destination:trip.destination,travelmode:'driving'});
  if(origin) params.set('origin',origin);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function wazeRouteUrl(){
  const trip = getTrip();
  if(!trip?.destination) return null;
  return `https://www.waze.com/ul?q=${encodeURIComponent(trip.destination)}&navigate=yes`;
}

function openExternal(url){
  if(!url){ showPlannerMessage('Primero configura origen y destino.'); return; }
  window.open(url,'_blank','noopener');
}

function showPlannerMessage(text){
  const el = $('#plannerMessage'); el.textContent = text; el.classList.remove('hidden');
}
function hidePlannerMessage(){ $('#plannerMessage').classList.add('hidden'); }

function formatTripDate(value){
  if(!value) return '';
  const d = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);
}

function populateTripUI(){
  const trip = getTrip();
  if(!trip) return;
  $('#originInput').value = trip.origin || '';
  $('#destinationInput').value = trip.destination || '';
  $('#tripDateInput').value = trip.date || '';
  if(trip.originCoords) {
    currentPosition = trip.originCoords;
    $('#originHint').textContent = 'Ubicación GPS guardada como origen para la navegación.';
  }
  renderTripSummary();
}

function renderTripSummary(){
  const trip = getTrip();
  if(!trip?.destination){ $('#tripSummary').classList.add('hidden'); return; }
  const originLabel = trip.origin || (trip.originCoords ? 'Mi ubicación' : 'Origen');
  $('#tripRouteTitle').textContent = `${originLabel} → ${trip.destination}`;
  $('#tripMeta').textContent = trip.date ? `Fecha de referencia: ${formatTripDate(trip.date)}` : 'Sin fecha definida · puedes usar esta rodada cuando lo necesites.';
  $('#routeModeDestination').textContent = trip.destination;
  $('#tripSummary').classList.remove('hidden');
}

$('#useLocationBtn').addEventListener('click',()=>{
  hidePlannerMessage();
  if(!navigator.geolocation){ showPlannerMessage('Este dispositivo no permite obtener la ubicación.'); return; }
  $('#originHint').textContent = 'Obteniendo ubicación actual…';
  navigator.geolocation.getCurrentPosition(pos=>{
    currentPosition = {lat:pos.coords.latitude,lng:pos.coords.longitude};
    $('#originInput').value = 'Mi ubicación actual';
    $('#originHint').textContent = 'Ubicación GPS lista para usar como origen.';
  },()=>{
    currentPosition = null;
    $('#originHint').textContent = 'No fue posible obtener la ubicación. Revisa el permiso del navegador.';
  },{enableHighAccuracy:true,timeout:10000,maximumAge:15000});
});

$('#prepareTripBtn').addEventListener('click',()=>{
  hidePlannerMessage();
  const origin = $('#originInput').value.trim();
  const destination = $('#destinationInput').value.trim();
  const date = $('#tripDateInput').value;
  if(!destination){ showPlannerMessage('Escribe un destino para preparar la rodada.'); $('#destinationInput').focus(); return; }
  const usesGps = origin.toLowerCase() === 'mi ubicación actual' && currentPosition;
  const trip = { origin: origin || 'Mi ubicación', destination, date, originCoords: usesGps ? currentPosition : null, updatedAt:new Date().toISOString() };
  saveTrip(trip); renderTripSummary(); generateBriefing();
  $('#tripSummary').scrollIntoView({behavior:'smooth',block:'start'});
});

$('#clearTripBtn').addEventListener('click',()=>{
  localStorage.removeItem(STORAGE.trip); currentPosition=null;
  $('#originInput').value=''; $('#destinationInput').value=''; $('#tripDateInput').value='';
  $('#originHint').textContent='Puedes escribir el origen o usar la ubicación actual.';
  $('#tripSummary').classList.add('hidden'); $('#routeModeDestination').textContent='Configura tu rodada'; hidePlannerMessage(); generateBriefing();
});

$$('[data-open="google"]').forEach(b=>b.addEventListener('click',()=>openExternal(googleRouteUrl())));
$$('[data-open="waze"]').forEach(b=>b.addEventListener('click',()=>openExternal(wazeRouteUrl())));

function showPanel(id){
  $$('.panel').forEach(p=>p.classList.add('hidden'));
  const panel = $('#'+id); if(!panel) return;
  panel.classList.remove('hidden');
  panel.scrollIntoView({behavior:'smooth',block:'start'});
}
$$('[data-section]').forEach(el=>{
  const open=()=>showPanel(el.dataset.section);
  el.addEventListener('click',open);
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
});
$$('.close').forEach(b=>b.addEventListener('click',()=>b.closest('.panel').classList.add('hidden')));
$('#sosCard').addEventListener('click',()=>showPanel('sos'));

function checklistState(){
  try { return JSON.parse(localStorage.getItem(STORAGE.checklist)||'{}'); } catch { return {}; }
}
function renderChecklist(){
  const saved=checklistState(); let idx=0; let html='';
  checklistGroups.forEach(group=>{
    html += `<div class="check-category">${group.title}</div>`;
    group.items.forEach(item=>{
      const i=idx++;
      html += `<label class="check-item"><input type="checkbox" data-check="${i}" ${saved[i]?'checked':''}><span>${item}</span></label>`;
    });
  });
  $('#checklistItems').innerHTML=html;
  $$('[data-check]').forEach(c=>c.addEventListener('change',()=>{
    const s={}; $$('[data-check]').forEach(x=>s[x.dataset.check]=x.checked);
    localStorage.setItem(STORAGE.checklist,JSON.stringify(s)); updateProgress(); generateBriefing();
  }));
  updateProgress();
}
function updateProgress(){
  const total=$$('[data-check]').length, done=$$('[data-check]:checked').length, pct=total?Math.round(done/total*100):0;
  $('#progressBar').style.width=pct+'%'; $('#progressText').textContent=`${done} de ${total} verificados · ${pct}%`;
}
$('#resetChecklist').addEventListener('click',()=>{localStorage.removeItem(STORAGE.checklist);renderChecklist();generateBriefing();});

function generateBriefing(){
  const trip=getTrip(); const total=$$('[data-check]').length || checklistGroups.reduce((a,g)=>a+g.items.length,0); const saved=checklistState(); const done=Object.values(saved).filter(Boolean).length; const note=(localStorage.getItem(STORAGE.roadNote)||'').trim();
  const items=[];
  if(!trip?.destination) items.push({title:'Configura la rodada',text:'Define el destino para que Barcino pueda contextualizar navegación, servicios y el mensaje SOS.',type:'warning'});
  else items.push({title:'Ruta preparada',text:`Destino configurado: ${trip.destination}. Antes de iniciar, valida navegación y novedades del corredor vial.`,type:''});
  if(total && done<total) items.push({title:'Checklist pendiente',text:`Tienes ${total-done} verificación${total-done===1?'':'es'} pendiente${total-done===1?'':'s'} antes de salir.`,type:done===0?'danger':'warning'});
  else if(total) items.push({title:'Checklist completo',text:'La revisión previa está marcada al 100 %. Mantén criterio propio y verifica cualquier condición que haya cambiado.',type:''});
  items.push({title:'Clima',text:'La v0.2 aún no trae pronóstico automático. Verifica lluvia, temperatura y viento antes de iniciar y durante paradas seguras.',type:'warning'});
  if(note) items.push({title:'Novedad vial registrada',text:note,type:'warning'}); else items.push({title:'Estado vial',text:'Consulta INVÍAS/ANI y registra cualquier novedad conocida por el grupo antes de salir.',type:''});
  if(trip?.originCoords) items.push({title:'Ubicación disponible',text:'La app tiene un origen GPS guardado, útil para navegación y para preparar el SOS.',type:''});
  $('#briefingOutput').innerHTML=items.map(i=>`<div class="briefing-item ${i.type}"><b>${i.title}</b><span>${escapeHtml(i.text)}</span></div>`).join('');
}
$('#refreshBriefing').addEventListener('click',generateBriefing);

function escapeHtml(str=''){ return str.replace(/[&<>'"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch])); }

$$('[data-search]').forEach(b=>b.addEventListener('click',()=>{
  const trip=getTrip();
  const query = trip?.destination ? `${b.dataset.search} cerca de mi ruta hacia ${trip.destination}` : `${b.dataset.search} cerca de mí`;
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,'_blank','noopener');
}));

$('#roadNote').value=localStorage.getItem(STORAGE.roadNote)||'';
$('#saveRoadNote').addEventListener('click',()=>{
  localStorage.setItem(STORAGE.roadNote,$('#roadNote').value.trim()); generateBriefing();
  const btn=$('#saveRoadNote'); const old=btn.textContent; btn.textContent='Guardado'; setTimeout(()=>btn.textContent=old,1200);
});

function startSOSHold(){
  $('#generateSOS').classList.add('holding');
  holdTimer=setTimeout(()=>{ $('#generateSOS').classList.remove('holding'); $('#sosConfirm').classList.remove('hidden'); holdTimer=null; },3000);
}
function cancelSOSHold(){ if(holdTimer){clearTimeout(holdTimer);holdTimer=null;} $('#generateSOS').classList.remove('holding'); }
$('#generateSOS').addEventListener('pointerdown',e=>{e.preventDefault();startSOSHold();});
['pointerup','pointercancel','pointerleave'].forEach(evt=>$('#generateSOS').addEventListener(evt,cancelSOSHold));
$('#generateSOS').addEventListener('contextmenu',e=>e.preventDefault());
$('#cancelSOS').addEventListener('click',()=>$('#sosConfirm').classList.add('hidden'));

$('#confirmSOS').addEventListener('click',()=>{
  $('#sosConfirm').classList.add('hidden'); $('#sosStatus').textContent='Obteniendo ubicación…';
  if(!navigator.geolocation){$('#sosStatus').textContent='Este dispositivo no permite obtener ubicación.';return;}
  navigator.geolocation.getCurrentPosition(pos=>{
    const {latitude,longitude}=pos.coords; const maps=`https://maps.google.com/?q=${latitude},${longitude}`; const now=new Date().toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'}); const trip=getTrip();
    const route=trip?.destination ? `${trip.origin||'Mi ubicación'} → ${trip.destination}` : 'Ruta no configurada';
    const msg=`SOS · L.A.M.A. Road Copilot\nNecesito asistencia.\nRuta: ${route}\nUbicación: ${maps}\nHora: ${now}`;
    $('#sosMessage').value=msg; $('#shareSOS').disabled=false; $('#sosStatus').textContent='Ubicación obtenida. Verifica el mensaje y compártelo.';
  },()=>{$('#sosStatus').textContent='No fue posible obtener la ubicación. Revisa el permiso de ubicación del navegador.';},{enableHighAccuracy:true,timeout:10000,maximumAge:0});
});
$('#shareSOS').addEventListener('click',async()=>{
  const text=$('#sosMessage').value; if(!text)return;
  if(navigator.share){try{await navigator.share({title:'SOS L.A.M.A. Road Copilot',text});}catch{}}
  else {try{await navigator.clipboard.writeText(text);alert('Mensaje copiado. Puedes pegarlo en WhatsApp.');}catch{alert(text);}}
});

$('#shareTripBtn').addEventListener('click',async()=>{
  const trip=getTrip(); if(!trip?.destination){showPlannerMessage('Primero configura la rodada.');return;}
  const route=`${trip.origin||'Mi ubicación'} → ${trip.destination}`; const date=trip.date?`\nFecha: ${formatTripDate(trip.date)}`:''; const text=`Rodada L.A.M.A. Neiva\n${route}${date}\nPreparada con L.A.M.A. Road Copilot\n${location.href}`;
  if(navigator.share){try{await navigator.share({title:'Rodada L.A.M.A. Neiva',text});}catch{}}
  else {try{await navigator.clipboard.writeText(text);alert('Información de la rodada copiada.');}catch{}}
});

function paintRating(){ $$('[data-rate]').forEach(b=>b.classList.toggle('active',Number(b.dataset.rate)<=rating)); }
$$('[data-rate]').forEach(b=>b.addEventListener('click',()=>{rating=Number(b.dataset.rate);localStorage.setItem(STORAGE.rating,rating);paintRating();}));
$('#feedbackText').value=localStorage.getItem(STORAGE.feedback)||'';
$('#feedbackText').addEventListener('input',e=>localStorage.setItem(STORAGE.feedback,e.target.value));
const usedSaved=JSON.parse(localStorage.getItem(STORAGE.used)||'[]');
$$('.feedback-options input').forEach(i=>{i.checked=usedSaved.includes(i.value);i.addEventListener('change',()=>{const arr=$$('.feedback-options input:checked').map(x=>x.value);localStorage.setItem(STORAGE.used,JSON.stringify(arr));});});
$('#shareFeedback').addEventListener('click',async()=>{
  const used=$$('.feedback-options input:checked').map(x=>x.value).join(', ')||'No indicado'; const trip=getTrip(); const route=trip?.destination?`${trip.origin||'Mi ubicación'} → ${trip.destination}`:'Sin ruta configurada';
  const text=`L.A.M.A. Road Copilot v0.2\nRuta de prueba: ${route}\nUtilidad: ${rating||'Sin calificar'}/5\nFunciones utilizadas: ${used}\nComentario: ${$('#feedbackText').value||'Sin comentario'}`;
  if(navigator.share){try{await navigator.share({title:'Retroalimentación L.A.M.A. Road Copilot',text});}catch{}}
  else {try{await navigator.clipboard.writeText(text);alert('Retroalimentación copiada.');}catch{}}
});

function enterRouteMode(){ const trip=getTrip(); if(!trip?.destination){showPlannerMessage('Configura una rodada antes de usar Modo Ruta.'); $('#planner').scrollIntoView({behavior:'smooth'}); return;} $('#routeMode').classList.remove('hidden'); $('#routeMode').setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
function exitRouteMode(){ $('#routeMode').classList.add('hidden'); $('#routeMode').setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
$('#routeModeBtn').addEventListener('click',enterRouteMode); $('#exitRouteMode').addEventListener('click',exitRouteMode);
$$('[data-route-open]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.routeOpen;exitRouteMode();showPanel(id);}));

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#installBtn').classList.remove('hidden');});
$('#installBtn').addEventListener('click',async()=>{
  if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;return;}
  const isiOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  alert(isiOS?'En iPhone/iPad: abre esta página en Safari → Compartir → Añadir a pantalla de inicio.':'Si no aparece la instalación automática, abre el menú del navegador y elige “Instalar aplicación” o “Añadir a pantalla de inicio”.');
});
window.addEventListener('appinstalled',()=>{$('#installBtn').textContent='Instalada';$('#installBtn').disabled=true;});

$('#aboutBtn').addEventListener('click',()=>$('#aboutDialog').showModal()); $('#closeAbout').addEventListener('click',()=>$('#aboutDialog').close());

if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));

populateTripUI(); renderChecklist(); paintRating(); generateBriefing();
