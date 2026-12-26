const categoryMap = {
  events:{label:"今日大事"},
  agreements:{label:"已达成"},
  todos:{label:"待办坑"},
  preferences:{label:"偏好雷达"},
  topics:{label:"热门话题"},
  highlights:{label:"高光时刻"},
  conflicts:{label:"互喷现场"}
};

let report;
let records=[];
let active="all";
let visible=18;

const fmt=n=>new Intl.NumberFormat("zh-CN").format(n||0);
const displayText=value=>String(value==null?"":value).replace(/“我”/g,"灿哥");
const esc=value=>{const el=document.createElement("div");el.textContent=displayText(value);return el.innerHTML};
function timeOf(r){return r.occurredTime||r.occurredAt||r.plannedTime||r.discussionTime||r.time||null}
function dateOf(v){if(!v)return "";const d=new Date(v*1000);if(Number.isNaN(d.getTime()))return "";return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")}`}

function initRecords(){
  records=Object.keys(categoryMap).flatMap(key=>(report[key]||[]).map(r=>({...r,__category:key})));
}

function renderStats(){
  const s=report.statistics||{};
  document.getElementById("totalMessages").textContent=fmt(s.total);
  document.getElementById("incomingMessages").textContent=fmt(s.incoming);
  document.getElementById("recordCount").textContent=fmt(s.extractionTotal||records.length);
  document.getElementById("monthCount").textContent=fmt((report.timeline||[]).length);
}

function renderTimeline(){
  const track=document.getElementById("timelineTrack");
  track.innerHTML=(report.timeline||[]).map(item=>`
    <article class="timeline-card">
      <time>${esc(dateOf(item.time)||"某一天")}</time>
      <h3>${esc(item.title||"群聊又发生了事")}</h3>
      <p>${esc(item.summary||"")}</p>
    </article>
  `).join("");
}

function renderFilters(){
  const el=document.getElementById("filters");
  const keys=[["all","全部"],...Object.keys(categoryMap).filter(k=>(report[k]||[]).length).map(k=>[k,categoryMap[k].label])];
  el.innerHTML=keys.map(([k,label])=>`<button class="filter ${active===k?"active":""}" data-category="${k}">${esc(label)}</button>`).join("");
  el.querySelectorAll(".filter").forEach(btn=>btn.onclick=()=>{active=btn.dataset.category;visible=18;renderFilters();renderMemories()});
}

function filtered(){
  const q=document.getElementById("searchInput").value.trim().toLowerCase();
  return records.filter(r=>{
    if(active!=="all"&&r.__category!==active)return false;
    if(!q)return true;
    return [r.title,r.summary,...(r.persons||[])].join(" ").toLowerCase().includes(q);
  });
}

function renderMemories(){
  const rows=filtered();
  const shown=rows.slice(0,visible);
  document.getElementById("memeGrid").innerHTML=shown.map(r=>`
    <article class="meme-card">
      <div class="meme-top">
        <span class="meme-category">${esc(categoryMap[r.__category]?.label||"群聊档案")}</span>
        <span>${esc(dateOf(timeOf(r)))}</span>
      </div>
      <h3>${esc(r.title||"无题爆梗")}</h3>
      <p>${esc(r.summary||"")}</p>
      ${(r.persons||[]).length?`<div class="meme-persons">登场：${esc(r.persons.join(" · "))}</div>`:""}
    </article>
  `).join("");
  document.getElementById("resultCount").textContent=`翻到 ${Math.min(visible,rows.length)} / ${rows.length} 条`;
  document.getElementById("loadMore").hidden=visible>=rows.length;
}

async function init(){
  const res=await fetch("./data/report.json");
  if(!res.ok)throw new Error(`报告加载失败：${res.status}`);
  report=await res.json();
  initRecords();
  renderStats();
  renderTimeline();
  renderFilters();
  renderMemories();
  document.getElementById("searchInput").oninput=()=>{visible=18;renderMemories()};
  document.getElementById("loadMore").onclick=()=>{visible+=18;renderMemories()};
}

init().catch(error=>{
  document.body.innerHTML=`<main style="padding:40px;font-family:sans-serif"><h1>页面打不开啦</h1><p>${esc(error.message)}</p><p>请通过本地静态服务器打开。</p></main>`;
});
