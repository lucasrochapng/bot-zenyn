const API_DEFAULT = "";
const DEMO_EVENTS = [
  {id:"world-boss",name:"World Boss",start_at:new Date(Date.now()+42*60000).toISOString(),category:"Chefe mundial"},
  {id:"monster-invasion",name:"Invasão de monstros",start_at:new Date(Date.now()+95*60000).toISOString(),category:"Invasão"},
  {id:"arena",name:"Arena",start_at:new Date(Date.now()+155*60000).toISOString(),category:"Competição"},
  {id:"double-exp",name:"Experiência em dobro",start_at:new Date(Date.now()+260*60000).toISOString(),category:"Bônus"}
];
const state={apiUrl:localStorage.getItem("ken_api_url")||API_DEFAULT,apiKey:localStorage.getItem("ken_api_key")||"",events:[],config:{enabled_events:[],lead_times:[5,15,30],channel_id:"",everyone:true,message_template:"{everyone} **{event_name}** começará em **{minutes} minutos**! Preparem seus personagens. (Início: {start_time})"},channels:[],connected:false};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function api(path,options={}){if(!state.apiUrl)throw new Error("Configure a URL da API primeiro.");return fetch(state.apiUrl.replace(/\/$/,"")+path,{...options,headers:{"Content-Type":"application/json","Authorization":"Bearer "+state.apiKey,...options.headers}}).then(async r=>{const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||`Erro HTTP ${r.status}`);return data})}
function eventTimestamp(v){
  if(v===null||v===undefined||v==="")return NaN;
  if(typeof v==="number"||(typeof v==="string"&&/^\d+(\.\d+)?$/.test(v))){const n=Number(v);return n<1e12?n*1000:n;}
  return new Date(v).getTime();
}
function formatDate(v){const ms=eventTimestamp(v);const d=new Date(ms);return !Number.isFinite(ms)||isNaN(d)?"Horário não informado":d.toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}
function timeUntil(v){const ms=eventTimestamp(v);if(!Number.isFinite(ms))return "sem horário";const n=Math.max(0,Math.round((ms-Date.now())/60000));return n<60?`em ${n} min`:`em ${Math.floor(n/60)}h ${n%60}min`}
function sortedEvents(events){return events.map((event,index)=>({event,index,ms:eventTimestamp(event.start_at)})).sort((a,b)=>{const aFuture=Number.isFinite(a.ms)&&a.ms>Date.now();const bFuture=Number.isFinite(b.ms)&&b.ms>Date.now();if(aFuture!==bFuture)return aFuture?-1:1;if(aFuture&&bFuture)return a.ms-b.ms;return a.index-b.index;}).map(x=>x.event)}
function eventIcon(event){const file=window.EVENT_IMAGES?.[String(event.id)];if(!file)return '<div class="event-icon event-icon-fallback">✦</div>';const safeFile=String(file).split('/').map(encodeURIComponent).join('/');return `<div class="event-icon event-icon-image"><img src="assets/events/${safeFile}" alt="" loading="lazy" onerror="this.closest('.event-icon').classList.add('image-failed');this.remove()"><span>✦</span></div>`}
function enabled(id){return state.config.enabled_events.includes(id)}
function renderEvents(){
  const q=( $("#event-search")?.value||"").toLowerCase();
  const ordered=sortedEvents(state.events);
  const filtered=ordered.filter(e=>String(e.name||"").toLowerCase().includes(q));
  $("#event-count").textContent=`${filtered.length} eventos`;
  $("#events-list").innerHTML=filtered.length?filtered.map(e=>`<div class="event-row">${eventIcon(e)}<div class="event-info"><strong>${esc(e.name)}</strong><small>${esc(e.category||"Evento Kakele")} · ${formatDate(e.start_at)}</small></div><div class="event-time">${timeUntil(e.start_at)}</div><div class="event-controls"><label class="switch"><input type="checkbox" data-event="${esc(e.id)}" ${enabled(e.id)?"checked":""}><i></i></label></div></div>`).join(""):`<div class="empty-state">Nenhum evento encontrado.</div>`;
  $("#stat-events").textContent=state.events.length;
  $("#stat-active").textContent=state.config.enabled_events.length;
  $("#stat-lead").textContent=state.config.lead_times.length;
  $("#upcoming-list").innerHTML=ordered.slice(0,4).map(e=>`<div class="event-row">${eventIcon(e)}<div class="event-info"><strong>${esc(e.name)}</strong><small>${formatDate(e.start_at)}</small></div><div class="event-time">${timeUntil(e.start_at)}</div></div>`).join("")||'<div class="empty-state">Nenhum evento disponível.</div>';
}
function renderSettings(){document.querySelectorAll('#lead-choices input').forEach(i=>i.checked=state.config.lead_times.includes(Number(i.value)));$("#everyone-toggle").checked=!!state.config.everyone;$("#message-template").value=state.config.message_template;$("#channel-select").value=state.config.channel_id||"";renderPreview();renderChannels()}
function renderChannels(){const select=$("#channel-select");if(!state.channels.length){select.innerHTML='<option value="">Conecte o bot para carregar os canais</option>';return}select.innerHTML='<option value="">Selecione um canal…</option>'+state.channels.map(c=>`<option value="${esc(c.id)}"># ${esc(c.name)}</option>`).join("");select.value=state.config.channel_id||""}
function renderPreview(){const tpl=$("#message-template").value||state.config.message_template;$("#message-preview").textContent=tpl.replaceAll("{everyone}",$("#everyone-toggle").checked?"@everyone":"").replaceAll("{event_name}","World Boss").replaceAll("{minutes}","15").replaceAll("{start_time}","21:30")}
function persistLocal(){localStorage.setItem("ken_api_url",state.apiUrl);localStorage.setItem("ken_api_key",state.apiKey)}
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-link").forEach(a=>a.classList.toggle("active",a.dataset.view===name));const titles={overview:"Visão geral",events:"Eventos",settings:"Configurações",connection:"Conexão do bot"};$("#page-title").textContent=titles[name]||"Painel"}
async function loadData(){try{const [ev,cfg,ch]=await Promise.all([api("/api/events"),api("/api/config"),api("/api/discord/channels")]);state.events=ev.events||[];state.config={...state.config,...cfg};state.channels=ch.channels||[];state.connected=true;$("#connection-label").textContent="Bot conectado";$("#connection-sub").textContent="Configurações sincronizadas";$("#channel-note").textContent="Canais carregados do seu servidor Discord."}catch(err){state.events=DEMO_EVENTS;state.connected=false;$("#connection-label").textContent="Modo demonstração";$("#connection-sub").textContent="Não foi possível sincronizar";$("#channel-note").textContent="Não conectado. A lista de canais aparecerá após conectar o bot."}renderEvents();renderSettings()}
async function saveConfig(){const lead_times=[...document.querySelectorAll('#lead-choices input:checked')].map(i=>Number(i.value));const next={...state.config,enabled_events:state.config.enabled_events,lead_times,channel_id:$("#channel-select").value,everyone:$("#everyone-toggle").checked,message_template:$("#message-template").value};if(!lead_times.length){toast("Selecione ao menos uma antecedência.");return}state.config=next;try{await api("/api/config",{method:"PUT",body:JSON.stringify(next)});$("#save-status").textContent="Configurações salvas no bot.";toast("Configurações salvas!")}catch(e){$("#save-status").textContent="Não foi possível salvar no servidor. Conecte o bot.";toast(e.message)}renderEvents()}
$("#events-list").addEventListener("change",e=>{const id=e.target.dataset.event;if(!id)return;state.config.enabled_events=e.target.checked?[...new Set([...state.config.enabled_events,id])]:state.config.enabled_events.filter(x=>x!==id);$("#stat-active").textContent=state.config.enabled_events.length;$("#save-status").textContent="Há alterações não salvas.";});
$("#event-search").addEventListener("input",renderEvents);
$("#enable-all").addEventListener("click",()=>{state.config.enabled_events=state.events.map(e=>e.id);renderEvents()});
$("#disable-all").addEventListener("click",()=>{state.config.enabled_events=[];renderEvents()});
$("#save-btn").addEventListener("click",saveConfig);
$("#message-template").addEventListener("input",renderPreview);$("#everyone-toggle").addEventListener("change",renderPreview);
$("#refresh-btn").addEventListener("click",loadData);
$("#connect-btn").addEventListener("click",async()=>{state.apiUrl=$("#api-url").value.trim();state.apiKey=$("#api-key").value.trim();persistLocal();$("#connection-result").textContent="Testando…";try{await loadData();if(!state.connected)throw new Error("A API não respondeu corretamente.");$("#connection-result").textContent="Conexão estabelecida e dados sincronizados.";$("#connection-result").className="result-message ok";toast("Bot conectado!")}catch(e){$("#connection-result").textContent=e.message;$("#connection-result").className="result-message error"}});
$("#disconnect-btn").addEventListener("click",()=>{state.apiUrl="";state.apiKey="";state.connected=false;persistLocal();$("#api-url").value="";$("#api-key").value="";$("#connection-label").textContent="Modo demonstração";$("#connection-sub").textContent="Conecte seu bot para sincronizar";toast("Conexão removida.")});
document.querySelectorAll("[data-view]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();showView(a.dataset.view)}));document.querySelectorAll("[data-goto]").forEach(a=>a.addEventListener("click",()=>showView(a.dataset.goto)));
$("#api-url").value=state.apiUrl;$("#api-key").value=state.apiKey;
loadData();