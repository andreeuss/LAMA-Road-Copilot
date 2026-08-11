const ROUTE = {origin:'Neiva, Huila, Colombia', destination:'Villavicencio, Meta, Colombia'};
const checklistData = [
  'Presión y estado de llantas','Frenos','Luces y direccionales','Aceite / refrigerante','Cadena o transmisión','Combustible',
  'Casco y protecciones','Impermeable','Documentos','Celular cargado / energía',
  'Ruta y punto de encuentro confirmados','Road Captain / cierre identificados','Contactos de emergencia','Ubicación compartida con el grupo'
];
let deferredPrompt=null; let rating=Number(localStorage.getItem('lama_rating')||0);
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];

function showPanel(id){$$('.panel').forEach(p=>p.classList.add('hidden')); $('#'+id).classList.remove('hidden'); $('#'+id).scrollIntoView({behavior:'smooth',block:'start'});}
$$('[data-section]').forEach(el=>el.addEventListener('click',()=>showPanel(el.dataset.section)));
$$('.close').forEach(b=>b.addEventListener('click',()=>b.closest('.panel').classList.add('hidden')));
$('#sosCard').addEventListener('click',()=>showPanel('sos'));

function googleRoute(){return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(ROUTE.origin)}&destination=${encodeURIComponent(ROUTE.destination)}&travelmode=driving`;}
function wazeRoute(){return `https://www.waze.com/ul?q=${encodeURIComponent(ROUTE.destination)}&navigate=yes`;}
$$('[data-open="google"]').forEach(b=>b.addEventListener('click',()=>window.open(googleRoute(),'_blank')));
$$('[data-open="waze"]').forEach(b=>b.addEventListener('click',()=>window.open(wazeRoute(),'_blank')));

function generateBriefing(){
  const note=localStorage.getItem('lama_road_note');
  const items=[
    ['Salida','Realicen el checklist completo antes de mover el grupo y definan Road Captain, cierre y punto de reagrupación.'],
    ['Combustible','No esperen a llegar a reserva. La prueba prioriza autonomía segura y paradas coordinadas del grupo.'],
    ['Clima','Antes de salir debe validarse el pronóstico por tramos; en moto importa más el cambio de condiciones sobre la ruta que el clima del destino.'],
    ['Servicios','Usen búsquedas sobre la ruta para combustible, alimentación, taller/montallantas, hospital y hospedaje.'],
    ['Estado vial','Validen novedades oficiales inmediatamente antes de la salida y nuevamente durante una parada si cambia la movilidad.'],
    ['Navegación','LAMA Road Copilot organiza la decisión; Google Maps o Waze continúan siendo el navegador en esta prueba.']
  ];
  if(note) items.unshift(['Novedad registrada por el grupo',note]);
  $('#briefingOutput').innerHTML=items.map(([t,d])=>`<div class="briefing-item"><b>${t}</b><span>${d}</span></div>`).join('');
}
$('#refreshBriefing').addEventListener('click',generateBriefing); generateBriefing();

function renderChecklist(){
  const saved=JSON.parse(localStorage.getItem('lama_checklist')||'{}');
  $('#checklistItems').innerHTML=checklistData.map((x,i)=>`<label class="check-item"><input type="checkbox" data-check="${i}" ${saved[i]?'checked':''}><span>${x}</span></label>`).join('');
  $$('[data-check]').forEach(c=>c.addEventListener('change',()=>{const s={};$$('[data-check]').forEach(x=>s[x.dataset.check]=x.checked);localStorage.setItem('lama_checklist',JSON.stringify(s));updateProgress();}));
  updateProgress();
}
function updateProgress(){const total=checklistData.length, done=$$('[data-check]:checked').length, pct=Math.round(done/total*100);$('#progressBar').style.width=pct+'%';$('#progressText').textContent=`${done} de ${total} verificados · ${pct}%`;}
$('#resetChecklist').addEventListener('click',()=>{localStorage.removeItem('lama_checklist');renderChecklist();});renderChecklist();

$$('[data-search]').forEach(b=>b.addEventListener('click',()=>{
  const q=`${b.dataset.search} along route ${ROUTE.origin} to ${ROUTE.destination}`;
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,'_blank');
}));

$('#roadNote').value=localStorage.getItem('lama_road_note')||'';
$('#saveRoadNote').addEventListener('click',()=>{localStorage.setItem('lama_road_note',$('#roadNote').value.trim());generateBriefing();$('#saveRoadNote').textContent='Guardado';setTimeout(()=>$('#saveRoadNote').textContent='Guardar nota local',1200);});

$('#generateSOS').addEventListener('click',()=>{
  $('#sosStatus').textContent='Obteniendo ubicación…';
  if(!navigator.geolocation){$('#sosStatus').textContent='Este dispositivo no permite obtener ubicación.';return;}
  navigator.geolocation.getCurrentPosition(pos=>{
    const {latitude,longitude}=pos.coords; const maps=`https://maps.google.com/?q=${latitude},${longitude}`; const now=new Date().toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'});
    const msg=`EMERGENCIA MOTOCICLISTA\nNecesito asistencia.\nRuta: Neiva → Villavicencio\nUbicación: ${maps}\nHora: ${now}`;
    $('#sosMessage').value=msg;$('#shareSOS').disabled=false;$('#sosStatus').textContent='Ubicación obtenida. Verifica y comparte el mensaje.';
  },err=>{$('#sosStatus').textContent='No fue posible obtener la ubicación. Revisa el permiso de ubicación del navegador.';},{enableHighAccuracy:true,timeout:10000,maximumAge:0});
});
$('#shareSOS').addEventListener('click',async()=>{const text=$('#sosMessage').value;if(navigator.share){try{await navigator.share({title:'Emergencia motociclista',text});}catch(e){}}else{await navigator.clipboard.writeText(text);alert('Mensaje copiado. Puedes pegarlo en WhatsApp.');}});

function paintRating(){$$('[data-rate]').forEach(b=>b.classList.toggle('active',Number(b.dataset.rate)<=rating));}
$$('[data-rate]').forEach(b=>b.addEventListener('click',()=>{rating=Number(b.dataset.rate);localStorage.setItem('lama_rating',rating);paintRating();}));paintRating();
$('#feedbackText').value=localStorage.getItem('lama_feedback')||'';
$('#feedbackText').addEventListener('input',e=>localStorage.setItem('lama_feedback',e.target.value));
$('#shareFeedback').addEventListener('click',async()=>{const text=`LAMA Road Copilot v0.1 — prueba Neiva → Villavicencio\nUtilidad: ${rating||'Sin calificar'}/5\nComentario: ${$('#feedbackText').value||'Sin comentario'}`;if(navigator.share){try{await navigator.share({title:'Retroalimentación LAMA Road Copilot',text});}catch(e){}}else{await navigator.clipboard.writeText(text);alert('Retroalimentación copiada.');}});

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#installBtn').classList.remove('hidden');});
$('#installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('#installBtn').classList.add('hidden');});
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
