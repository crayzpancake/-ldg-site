(() => {
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const plain=x=>String(x??'').replace(/<[^>]*>/g,'');
const text=p=>[p.x,p.q,p.note,p.src?.x].map(plain).join(' ');
const postKey=p=>(p.s||'wb')+':'+p.b;
const url=p=>link(encodeURIComponent(p.b),p.s);
const ref=(p,label='原文')=>p.b?`<a href="${url(p)}" target="_blank" rel="noopener">${esc(label)}</a>`:'';
const stock=n=>`<a href="#stock=${encodeURIComponent(n)}">${esc(n)}</a>`;
const md=d=>d.slice(5).replace('-','/');
const ago=(d,n)=>new Date(Date.parse(d)-n*86400000).toISOString().slice(0,10);
const get=(k,def)=>{try{return JSON.parse(localStorage.getItem('reader.'+k))??def}catch{return def}};
const set=(k,v)=>{try{localStorage.setItem('reader.'+k,JSON.stringify(v))}catch{}};
const node=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n};
const style=node('style','',`
.themebar{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
.brand{margin-right:auto;font-weight:800;font-size:19px;letter-spacing:.04em;color:var(--ink);text-decoration:none;border-left:4px solid var(--red);padding-left:9px}
nav#tabs{display:flex;gap:3px;overflow:auto;scrollbar-width:none;padding:6px 0;border-bottom:1px solid var(--line)}
nav#tabs button{background:none;border:0;border-radius:0;padding:8px 10px;font-size:15px;color:var(--mute)}
nav#tabs button.on{color:var(--red);box-shadow:inset 0 -2px var(--red);font-weight:700}
body:not([data-view=latest]) header>.rd,body:not([data-view=latest]) .upd,.sr-recent:not(:focus-within){display:none}
.srch:focus-within~.sr-recent{display:block}
header{display:flex;flex-direction:column}header>.rd{order:3;margin-bottom:0}
header .srch input{border-radius:8px}header .srch button{border-radius:8px}
#main .feed{padding:0;overflow-wrap:anywhere}.feed .post{font-size:var(--read-size);line-height:1.8;padding:16px}
.feed .post:first-child{border:0}.feed .x,.feed .q{font-size:inherit;line-height:inherit}
.feed .meta{gap:6px;align-items:center;flex-wrap:wrap}.feed .meta strong{color:var(--ink);margin-left:8px}
.feed .rd-btn,.ed button,.ed select,.ed input,.sr-f select{font:inherit;font-size:14px;color:var(--ink);background:var(--card);padding:6px 9px;border:1px solid var(--line);border-radius:7px;max-width:100%}
.ed button,.feed button{cursor:pointer}.feed .rd-btn{padding:4px 0;border:0;background:none;color:var(--mute);font-size:13px}
.ed{line-height:1.7;font-size:var(--read-size);overflow-wrap:anywhere;min-width:0}
.ed h3,.ed h2{margin:10px 0 6px;font-size:1.06em}.ed h2:first-child{margin-top:0}
.ed a,.brief a{color:var(--red);text-decoration:none}.ed small,.brief small{font-size:.86em;color:var(--mute)}
.ed .controls,.controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:9px 0}
.ed button[aria-pressed=true],.ed button:hover{color:var(--red);border-color:var(--red);background:var(--soft)}
.ed .line,.brief{border-top:1px solid var(--line);padding:9px 0}.brief{font-size:.93em}
.ed .line time,.brief time{color:var(--mute);font-size:.9em;font-variant-numeric:tabular-nums;margin-right:7px}
.ed .event{padding-left:12px;border-left:2px solid var(--line);margin:9px 0}.ed .event strong{color:var(--red)}
.ed .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:7px;margin:12px 0}
.ed .metrics button{text-align:left;line-height:1.5}.ed .metrics b{display:block;font-size:21px;font-variant-numeric:tabular-nums}
.ed .matrix{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;font-size:.9em;text-align:right;gap:5px;padding:6px 0;border-bottom:1px solid var(--line)}
.matrix>:first-child{text-align:left}.ed svg{width:100%;display:block;overflow:visible;color:var(--red)}
.ed svg a:focus circle,.ed svg a:hover circle{stroke:var(--ink);stroke-width:3}
.ed .price{display:flex;justify-content:space-between;gap:8px;align-items:center}
.ed .tag{padding:2px 6px;background:var(--chip);font-size:.84em;border-radius:4px}
.ed .tag.fact{color:var(--red)}.ed .tag.guess{border:1px dashed var(--mute)}
.ed .bar{background:var(--chip);height:5px;margin:4px 0 9px}.bar i{display:block;height:100%;background:var(--red)}
.ed summary{cursor:pointer}.ed .line p{margin:3px 0;white-space:pre-wrap}
#main .post,.ed,.feed{scroll-margin-top:65px}.ed button:disabled{opacity:.5}
#main .readbar{margin:0 0 6px}#main .modesw{margin:5px 0}.guide{line-height:1.8}
@media(max-width:760px){.brand{font-size:16px}.themebar button{padding:4px 6px;font-size:11px}
#bottomNav button span{font-size:15px;font-weight:600}#bottomNav button{min-height:43px}
nav#tabs button{font-size:14px;padding:7px 8px}.feed .post{padding:13px}
.ed .matrix{font-size:13px}.ed .metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.sr-f{flex-wrap:wrap}
.ed .price{font-size:14px}#main .daybar{flex-wrap:wrap}#main .daybar select{min-width:0}
}
`);
style.textContent+=`
header .motto,header .hdr-links,body[data-view=latest][data-mode=ig] .rd-stories{display:none}
#main .modesw{align-items:center;flex-wrap:wrap}
#main .modesw .readbar{margin:0}#main .modesw .readbar .cnt{display:none}
#main .modesw button{font-size:13px;padding:5px 9px}
body .rd .rd-line{padding:4px 0;line-height:1.54}
body .rd .brief{padding:6px 0;font-size:.9em;line-height:1.65}
body .rd #rdActions{padding-top:1px}
#main .pos-t .st{white-space:normal}
@media(max-width:760px){
 body #bottomNav{grid-template-columns:repeat(6,minmax(0,1fr));padding-bottom:env(safe-area-inset-bottom,0px)}
 body #bottomNav button{padding:4px 0}body #bottomNav button span{font-size:14px}
 body #tkbtn{display:none!important}body .wrap{padding:10px 11px 82px}body #toTop{bottom:72px}
 #main .pos-t,#main .pos-t tbody,#main .pos-t td{display:block;width:auto;white-space:normal;overflow-wrap:anywhere}
 #main .pos-t tr{display:grid;grid-template-columns:1fr 2fr;border-top:1px solid var(--line)}
 #main .pos-t td{border:none;padding:7px 2px}#main .pos-t td:last-child{grid-column:1/-1}
 #main .pos-t .st small{display:block}
 body .rd{margin-top:5px;padding:8px 11px}header .srch{margin-top:5px}
 .ed input[type=date]{min-width:0}.ed .line{overflow-wrap:anywhere}
}
`;
document.head.append(style);
let positions;
const loadPos=()=>positions ||= getJSON('data/pos.json').catch(e=>{positions=null;throw e});
const originals=new Map();
function indexSources(days){
 for(const d of days)for(const p of d.posts)if(p.b)originals.set(p.b,plain(p.x));
}
const events=p=>p.items.flatMap(i=>i.ev.map(e=>({...e,n:i.n}))).sort((a,b)=>b.d.localeCompare(a.d));
let prevEvents;
window.initEdition=()=>{
 prevEvents=get('evidence',null);
 const search=$('.srch button');if(search)search.textContent='搜索';
};
window.briefPositions=async host=>{
 try{
 const p=await loadPos(), ev=events(p), names=[...new Set(ev.map(e=>e.n))].slice(0,3);
 const changed=prevEvents&&ev.filter(e=>!prevEvents.includes(e.n+e.b+e.x)).length;
 host.append(node('div','brief',`<b>最近仓位线索</b>　<a href="#pos">依据与估算 ›</a> ${changed?'新增 '+changed+' 条':''}`+
 names.map(n=>{
 const time=md(ev.find(e=>e.n===n).d);
 const now=p.items.find(i=>i.n===n).now;
 const lead=now.match(/^(\d+)\/(\d+)\s*/);
 const same=lead&&lead[1].padStart(2,'0')+'/'+lead[2].padStart(2,'0')===time;
 const short=(same?now.slice(lead[0].length):now).replace('；剩余股数不详，未计入估算表','，余量未知').replace('，股数未披露','').replace('最近披露','披露').replace('，12/15 仅提波段意向，最新股数未知','，现未知');
 return `<div><time>${time}</time>${stock(n)}　${esc(short)}</div>`;
 }).join('')));
 if(document.body.dataset.view==='latest')set('evidence',ev.map(e=>e.n+e.b+e.x));
 }catch{host.append('仓位线索暂不可用')}
};
window.editionAlerts=async(h,watch,matches)=>{
 try{
 const days=await archiveDays();indexSources(days);const old=get('sources',null),known=new Set(old),ids=new Set(),added=[];
 for(const d of days)for(const p of d.posts){
 if(!p.b||ids.has(postKey(p)))continue;
 ids.add(postKey(p));if(old&&!known.has(postKey(p)))added.push([d,p]);
 }
 if(document.body.dataset.view!=='latest')return;
 if(added.length){
 const row=node('div','ed'),b=node('button','',`自上次访问新增 ${added.length} 条 · 已核对补录`);
 const newWatch=watch.filter(n=>added.some(([,p])=>matches(p,n)));
 row.append(b);if(newWatch.length)row.append(' 自选更新 · '+newWatch.join('、'));
 const box=node('div','');row.append(box);
 b.onclick=()=>{box.innerHTML=box.childNodes.length?'':added.map(([d,p])=>excerpt(d,p)).join('')};
 $('.rd-head',h).after(row);
 }
 set('sources',[...ids]);
 }catch{}
};
window.feedHTML=d=>`${d.date!==IDX.days[0].date&&d.highlights?.length?`<section class="box ed"><h3>${d.date} · 要点${d.auto?"（自动摘选）":""}</h3>${d.highlights.map(t=>`<div>${rich(t)}</div>`).join("")}</section>`:""}<section class="box feed">${[...d.posts].reverse().map(p=>postHTML(p,d.date)).join('')||'<p class="empty">当日暂无记录</p>'}</section>`;
function wireFeed(host,d){
 const posts=d.posts.slice().reverse();
 host.querySelectorAll('.post').forEach((el,i)=>{
 const p=posts[i];$('.meta span',el).append(node('strong','',esc(p.c||'其他')));
 if(p.b)el.append(window.makeBookmark(d.date,p));
 });
}
window.attachFeed=(m,d)=>{
 wireFeed($('.feed',m),d);
 const list=node('div','ed'),next=node('button','','继续阅读');m.append(list);list.append(next);
 let i=IDX.days.findIndex(x=>x.date===d.date)+1;
 function label(){next.hidden=!IDX.days[i];if(!next.hidden)next.textContent='继续阅读 · '+IDX.days[i].date}
 label();
 next.onclick=async()=>{
 next.disabled=true;try{
 const date=IDX.days[i].date,day=cache[date] ||= await getJSON('data/'+date+'.json');
 const block=node('div','',`<h3><a href="#d${date.replaceAll('-','')}">${date}</a>　<small>${day.posts.length} 条</small></h3>`+feedHTML(day));
 wireFeed(block,day);next.before(block);i++;label();
 }catch{next.textContent='暂时无法读取，点击重试'}finally{next.disabled=false}
 };
};
const kinds={'买入相关':/加仓|买回|买入|建仓|补仓|想买|低吸/,'卖出相关':/卖出|清仓|减仓|止盈|卖了|卖掉/,'挂单与波段':/挂单|被扫|波段|盒饭|做T/,'仓位与现金':/仓位|持仓|股数|仙晶|货鸡|现金/,'理由与估值':/因为|逻辑|估值|市盈率|股息|分红|风险|看好|理由/,'观点变化线索':/改观|改变|调整|转向|原来|以前|不再|重新|改成|买回|放弃/};
window.matchAction=(p,k)=>!k||k==='全部'?true:k==='问答'?!!p.q:kinds[k]?.test(text(p));
window.actionMenu=(v,fn)=>{
 const box=node('label','','内容 '),s=node('select','');
 for(const k of ['全部',...Object.keys(kinds),'问答'])s.add(new Option(k,k,false,k===v));
 s.onchange=()=>fn(s.value);box.append(s);box.title='按关键词筛选，含提问和转述，不代表实际交易';return box;
};
function excerpt(d,p){
 return `<div class="line"><time>${d.date} ${esc(p.t)}</time>${ref(p)}　<a href="#d${d.date.replaceAll('-','')}@${encodeURIComponent(p.b)}">上下文</a>${p.q?'<p><small>问 · '+rich(p.q)+'</small></p>':''}<p>${rich(p.x)}</p>${p.src?'<small>转引 · '+rich(p.src.x)+'</small>':''}${p.note?'<small>整理 · '+rich(p.note)+'</small>':''}</div>`;
}
function evLine(e){
 const fact=originals.get(e.b)?.includes(e.x);
 return `<div class="event"><time>${e.d}</time>　${stock(e.n)}　<span class="tag ${fact?'fact':'guess'}">${fact?'原话':'整理'}</span> ${ref(e)}<div>${esc(e.x)}</div></div>`;
}
window.timeline=async(host,p)=>{
 await archiveDays().then(indexSources).catch(()=>{});
 const ev=events(p);
 host.className='ed';host.innerHTML=`<h3>仓位时间轴</h3><small>按发言日期排序，问句和意向不计作成交。</small><div class="controls"><select aria-label="选择持仓"><option value="">全部持仓</option>${p.items.map(i=>`<option>${esc(i.n)}</option>`).join('')}</select></div><div class="history"></div><div class="compare"></div>`;
 const sel=$('select',host),list=$('.history',host);
 function paint(){
 const rows=ev.filter(e=>!sel.value||e.n===sel.value);
 list.innerHTML=rows.slice(0,4).map(evLine).join('');
 if(rows.length>4){const b=node('button','',`更早的 ${rows.length-4} 条依据`);b.onclick=()=>{b.replaceWith(node('div','',rows.slice(4).map(evLine).join('')))};list.append(b)}
 }
 sel.onchange=paint;paint();set('evidence',ev.map(e=>e.n+e.b+e.x));
 const box=$('.compare',host);
 try{
 const months=(await getJSON('data/ps.json')).months.filter(x=>x.cats&&x.total).sort((a,b)=>a.ym.localeCompare(b.ym));
 const s=node('select','');s.setAttribute('aria-label','选择对比月份');
 months.forEach((m,i)=>{if(i)s.add(new Option(m.ym,i))});s.value=months.length-1;
 const grid=node('div','');box.append(node('h3','','月末仓位对比　<span class="tag guess">整理估算</span>'),s,grid);
 const pct=(m,k)=>Number.isFinite(m.cats[k])?m.cats[k]*100/m.total:null;
 function compare(){
 const a=months[s.value-1],b=months[s.value],fmt=v=>v==null?'—':v.toFixed(1)+'%';
 grid.innerHTML=`<div class="matrix"><b>行业</b><b>${a.ym.slice(5)}月</b><b>${b.ym.slice(5)}月</b><b>百分点</b></div>`+
 [...new Set([...Object.keys(a.cats),...Object.keys(b.cats)])].map(k=>{
 const x=pct(a,k),y=pct(b,k);
 return `<div class="matrix"><span>${esc(k)}</span><span>${fmt(x)}</span><b>${fmt(y)}</b><span>${x==null||y==null?'—':(y>x?'+':'')+(y-x).toFixed(1)}</span></div>`}).join('')+
 `<small>现金类记录（万元） · ${a.cash??'—'} → ${b.cash??'—'}。按月末整理表折算，缺项留空。<a href="#ps">查看月报</a></small>`;
 }
 s.onchange=compare;compare();
 }catch{box.textContent='月末对比暂不可用'}
};
const peers=[['中国神华','中煤能源','陕西煤业','潞安环能'],['云铝股份','神火股份','中孚实业'],['长江电力','内蒙华电','陕西能源','华能国际']];
window.profile=async(host,name,hits,row)=>{
 indexSources(hits.map(([d])=>d));const block=node('div','ed'),cut=ago(IDX.days[0].date,29);
 row.after(block);const words=stockWords(name)||[name];
 block.innerHTML=`<h3>${esc(name)} · 观点档案</h3><small>${words.slice(1).map(esc).join(' / ')}　近 30 天提及 ${hits.filter(([d])=>d.date>=cut).length} 条</small><div class="state"></div><div class="peers"></div>`;
 const controls=node('div','controls'),day=node('input','');day.type='date';day.max=IDX.days[0].date;day.setAttribute('aria-label','回看到指定日期');
 let mode='全部',limit=15;
 const list=node('div',''),update=()=>{
 const rows=hits.filter(([d,p])=>(!day.value||d.date<=day.value)&&matchAction(p,mode)).sort(([a,p],[b,q])=>(b.date+q.t).localeCompare(a.date+p.t));
 list.innerHTML=`<small>匹配 ${rows.length} 条 · 含问答和转引，关键词不代表成交或观点已改变</small>`+rows.slice(0,limit).map(([d,p])=>excerpt(d,p)).join('');
 if(rows.length>limit){const b=node('button','','再看 15 条');b.onclick=()=>{limit+=15;update()};list.append(b)}
 };
 controls.append(actionMenu(mode,v=>{mode=v;limit=15;update()}),'截至',day);day.onchange=()=>{limit=15;update()};
 const cap=$('.cap',host);if(cap){while(cap.nextSibling)cap.nextSibling.remove();cap.replaceWith(controls,list)}else host.append(controls,list);update();
 const group=peers.find(g=>g.includes(name));
 if(group){
 const days=await archiveDays(),recent=days.filter(d=>d.date>=cut).flatMap(d=>d.posts);
 $('.peers',block).innerHTML='<small>同业近 30 天提及数</small>　'+group.map(n=>stock(n)+' '+recent.filter(p=>stockWords(n).some(w=>text(p).includes(w))).length).join('　');
 }
 try{
 const item=(await loadPos()).items.find(i=>i.n===name);
 if(item)$('.state',block).innerHTML=`<div class="line"><span class="tag guess">整理判断</span> ${esc(item.now)}　<a href="#pos">仓位依据</a></div>`+item.ev.slice().sort((a,b)=>b.d.localeCompare(a.d)).slice(0,2).map(e=>evLine({...e,n:name})).join('');
 }catch{}
};
const metrics=[
 ['CCI 5500',/5500大卡\s*(\d{3,4})\b/],['CCI 5000',/5000大卡\s*(\d{3,4})\b/],['CCI 4500',/4500大卡\s*(\d{3,4})\b/],
 ['无锡 A00 铝锭',/A00铝锭\s*无锡\s*(\d{5})\b/],['山西氧化铝',/氧化铝\s*山西\s*(\d{4})\b/],
 ['铝锭现货库存',/铝锭现货库存(?:总量为)?\s*([\d.]+)\s*万吨/,'万吨'],
 ['月度原煤产量',/\d+月原煤产量\s*([\d.]+)\s*亿吨/,'亿吨']
];
function collect(days){
 const sets=metrics.map(()=>new Map());
 for(const d of days)for(const p of d.posts.slice().reverse()){
 const t=plain(p.x),cci=t.match(/(\d{4})年(\d{1,2})月(\d{1,2})日\s*CCI指数/),al=t.match(/A00铝锭\s*无锡\s*\d{5}\s*[-+\d]+\s*(\d\d-\d\d)/);
 metrics.forEach(([,re],i)=>{
 if(i<3&&!t.includes('CCI')||i===5&&!/Mysteel/i.test(t))return;
 const val=Number(t.match(re)?.[1]);if(!Number.isFinite(val))return;
 let date=d.date;
 if(i<3&&cci)date=cci[1]+'-'+cci[2].padStart(2,'0')+'-'+cci[3].padStart(2,'0');
 if((i===3||i===4)&&al)date=d.date.slice(0,5)+al[1];
 if(date>d.date||!Number.isFinite(Date.parse(date))||sets[i].has(date))return;
 sets[i].set(date,{date,val,p});
 });
 }
 return sets.map(m=>[...m.values()].sort((a,b)=>b.date.localeCompare(a.date)));
}
function plot(rows){
 if(!rows.length)return '<p>该时段没有可核对的数值。</p>';
 const vals=rows.map(r=>r.val),lo=Math.min(...vals),hi=Math.max(...vals),start=Date.parse(rows.at(-1).date),end=Date.parse(rows[0].date);
 const xy=rows.map(r=>[start===end?300:14+572*(Date.parse(r.date)-start)/(end-start),hi===lo?90:16+140*(hi-r.val)/(hi-lo)]);
 return `<svg viewBox="0 0 600 180" role="group" aria-label="趋势图，选择圆点查看原文">
 ${[16,86,156].map(y=>`<path d="M0 ${y}H600" stroke="var(--line)"/>`).join('')}
 ${xy.map(([x,y],i)=>i&&ago(rows[i-1].date,1)===rows[i].date?`<path d="M${xy[i-1].join(' ')}L${x} ${y}" stroke="currentColor" stroke-width="2.5"/>`:'').join('')}
 ${xy.map(([x,y],i)=>`<a href="${url(rows[i].p)}" target="_blank" rel="noopener"><title>${rows[i].date} · ${rows[i].val}</title><circle cx="${x}" cy="${y}" r="5" fill="currentColor"/></a>`).join('')}</svg>
 <div class="price"><small>${rows.at(-1).date}</small><small>最低 ${lo} · 最高 ${hi}</small><small>${rows[0].date}</small></div>`;
}
function industry(host,days){
 const all=collect(days);let chosen=0,span=30;
 const tiles=node('div','metrics'),controls=node('div','controls'),chart=node('div',''),context=node('div','');
 host.append(node('h2','','煤炭与电解铝'),node('small','','卡片显示各项最近记录，点选查看走势'),tiles,controls,chart,context);
 metrics.forEach(([name,,unit='元/吨'],i)=>{
 const r=all[i][0],b=node('button','',`${name}<b>${r?.val??'—'}</b><small>${unit}　${r?md(r.date):'未收录'}</small>`);
 b.onclick=()=>{chosen=i;paint()};tiles.append(b);
 });
 for(const n of [7,30,90,0]){
 const b=node('button','',n?'近 '+n+' 天':'全部');b.onclick=()=>{span=n;paint()};b.dataset.n=n;controls.append(b);
 }
 function paint(){
 [...tiles.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===chosen));
 [...controls.children].forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===span));
 const rows=all[chosen].filter(r=>!span||r.date>=ago(days[0].date,span-1)),[name,,unit='元/吨']=metrics[chosen];
 chart.innerHTML=`<h3>${name} · ${unit}</h3><small>${rows.length} 个记录日 · 仅连接连续日期，点击圆点查看来源。${chosen===5?'仅用 Mysteel 口径，周变化对比七天前。':chosen===6?'按发布日展示，统计月份见原文。':''}</small>`+plot(rows);
 const list=node('div','');chart.append(list);
 let limit=8;
 function table(){
 list.innerHTML=rows.slice(0,limit).map((r,i)=>{
 const prev=chosen===5?all[chosen].find(a=>a.date===ago(r.date,7)):rows[i+1];
 const diff=prev?+(r.val-prev.val).toFixed(2):null;
 return `<div class="price line"><time>${r.date}</time><b>${r.val}</b><small>${chosen===5?'较上周':'较前次'} ${diff===null?'—':(diff>0?'+':'')+diff}</small>${ref(r.p)}</div>`;
 }).join('');
 if(limit<rows.length){const more=node('button','','更早数据');more.onclick=()=>{limit+=20;table()};list.append(more)}
 }
 table();
 context.innerHTML='<h3>港口库存、调运与行业供需</h3><small>保留原文口径，区间和描述性数据不计入价格曲线。</small>';
 const related=days.filter(d=>!span||d.date>=ago(days[0].date,span-1)).flatMap(d=>d.posts.filter(p=>/九港|港口.*(?:调入|调出|库存)|原煤产量|电解铝产量|铝锭.*库存|铝.*供需|煤.*供需/.test(plain(p.x))).map(p=>excerpt(d,p)));
 context.insertAdjacentHTML('beforeend',related.join('')||'<p>此期间暂无相关记录。</p>');
 }
 paint();
}
function download(name,body,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportRows(rows,name){
 const cell=v=>{const s=String(v??'');return '"'+(/^[\s\u0000-\u001f]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 download(name+'.csv','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function journal(host,days,p,guide){
 const spreadsheet=()=>[['日期','时间','分类','提问','正文','转引','整理说明','来源'],...days.flatMap(d=>d.posts.map(a=>[d.date,a.t,a.c,plain(a.q),plain(a.x),plain(a.src?.x),plain(a.note),url(a)]))];
 const picker=node('div','controls'),panel=node('div',''),tools=node('div','controls');
 host.append(node('h2','','复盘与语录'),picker,panel,node('h3','','数据备份'),tools,node('small','','Excel 工作表使用 XML 格式，也可下载 CSV。收藏、个人笔记和自选股仅保存在本浏览器，备份文件请自行保管。'));
 const which=node('select','');which.setAttribute('aria-label','回顾日期');for(const d of days)which.add(new Option(d.date,d.date));
 let view='本周';
 for(const k of ['每日','本周','年度','语录']){
 const b=node('button','',k);b.onclick=()=>{view=k;paint()};picker.append(b);
 }
 picker.append(which);which.onchange=paint;
 function paint(){
 for(const b of picker.querySelectorAll('button'))b.setAttribute('aria-pressed',b.textContent===view);
 which.hidden=view==='语录';
 if(which.hidden){
 panel.innerHTML='<small>按原话关键词归类，同一条可能涉及多个主题。</small>';
 const quotes=guide?.quotes||[];
 for(const [label,re] of Object.entries({估值与分红:/估值|股息|分红|红利|收益率/,仓位管理:/仓|现金|波段|买|卖/,行业周期:/周期|供需|行业|煤|铝|价格/,投资心态:/耐心|亏|心|坚持|忍|恐惧|风险/})){
 const q=quotes.filter(x=>re.test(x.x));if(q.length)panel.innerHTML+='<h3>'+label+'</h3>'+q.map(x=>`<div class="line">${rich(x.x)}　${ref(x,x.d)}</div>`).join('');
 }
 if(!panel.querySelector('h3'))panel.append('语录暂不可用');return;
 }
 const end=which.value,start=view==='年度'?end.slice(0,4)+'-01-01':view==='本周'?ago(end,(new Date(end).getUTCDay()+6)%7):end;
 const chosen=days.filter(d=>d.date>=start&&d.date<=end),posts=chosen.flatMap(d=>d.posts),prev=days.find(d=>d.date===ago(end,1));
 const counts=new Map();for(const a of posts)counts.set(a.c||'其他',(counts.get(a.c||'其他')||0)+1);
 const sorted=[...counts].sort((a,b)=>b[1]-a[1]);
 panel.innerHTML=`<h3>${start} — ${end}</h3><small>已收录 ${chosen.length} 天 · ${posts.length} 条，按发言分类统计。${view==='每日'&&prev?'前日 '+prev.posts.length+' 条。':''}</small>`+
 sorted.slice(0,6).map(([k,v])=>`<div class="price">${esc(k)}<b>${v} 条${view==='每日'&&prev?' · 前日 '+prev.posts.filter(x=>x.c===k).length:''}</b></div><div class="bar"><i style="width:${100*v/sorted[0][1]}%"></i></div>`).join('');
 const ev=p?events(p).filter(e=>e.d>=start&&e.d<=end):[];
 panel.innerHTML+='<h3>仓位与操作线索</h3>'+(ev.map(evLine).join('')||'该时段暂无已整理仓位依据。');
 panel.innerHTML+='<h3>行业记录</h3>'+collect(chosen).map((z,i)=>z.length?`<div class="line">${metrics[i][0]}　${ref(z.at(-1).p,z.at(-1).val)}${z.length>1?' → '+ref(z[0].p,z[0].val):''} ${metrics[i][2]||'元/吨'}</div>`:'').join('');
 panel.innerHTML+='<h3>原文回顾</h3>';
 const picks=chosen.flatMap(d=>d.posts.slice().reverse().filter(a=>view==='每日'||a.buy||matchAction(a,'理由与估值')||matchAction(a,'观点变化线索')).map(a=>[d,a]));
 let i=0;const more=node('button','','更多原文');panel.append(more);
 more.onclick=()=>{more.before(node('div','',picks.slice(i,i+8).map(([d,a])=>excerpt(d,a)).join('')));i+=8;more.hidden=i>=picks.length};more.onclick();
 }
 paint();
 for(const [label,fn] of [
 ['Excel 工作表',()=>{
 const table=spreadsheet().map(r=>'<Row>'+r.map(v=>'<Cell><Data ss:Type="String">'+esc(v??'')+'</Data></Cell>').join('')+'</Row>').join('');
 const xml='<?xml version="1.0" encoding="utf-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="微博"><Table><Column ss:Width="85" ss:Span="2"/><Column ss:Width="230"/><Column ss:Width="420"/>'+table+'</Table></Worksheet></Workbook>';
 download('鹿公微博-'+days[0].date+'.xml',xml,'application/vnd.ms-excel');
 }],
 ['全部微博 CSV',()=>exportRows(spreadsheet(),'鹿公微博-'+days[0].date)],
 ['收藏与笔记 CSV',()=>exportRows([['日期','原文','笔记','来源'],...Object.values(get('notes',{})).map(n=>[n.d,plain(n.p.x),n.note,url(n.p)])],'鹿公收藏')],
 ['个人备份 JSON',()=>download('鹿公阅读备份.json',JSON.stringify({notes:get('notes',{}),watch:get('watch',[]),seen:get('seen',[])},null,2),'application/json')]
 ]){const b=node('button','',label);b.onclick=fn;tools.append(b)}
}
window.reportPage=async(m,v)=>{
 const host=node('section','box ed','正在读取归档…');m.replaceChildren(host);
 try{
 const days=await archiveDays();indexSources(days);if(!host.isConnected)return;host.replaceChildren();
 if(v==='industry')industry(host,days);
 else journal(host,days,await loadPos().catch(()=>null),await getJSON('data/guide.json').catch(()=>null));
 }catch{host.textContent='归档暂不可用，请稍后重试。'}
};
})();
