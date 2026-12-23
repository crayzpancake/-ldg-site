// 在线人数统计（只有管理员能看）
// POST /api/ping {sid}       访客页面每 5 分钟报一次（仅页面在前台时）
// GET  /api/online           需 header x-admin-key == 环境变量 ADMIN_KEY
// 用随机浏览器编号去重，交互只接受固定代码。
import { getStore } from "@netlify/blobs";

export const config = { path: ["/api/ping", "/api/online", "/api/hit"] };

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const MIN = 60000;
const bj = t => new Date(t + 8 * 3600e3).toISOString(); // 北京时间
const day = t => bj(t).slice(0, 10);

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore({ name: "presence", consistency: "strong" });
  const now = Date.now(), m = Math.floor(now / MIN);

  if (url.pathname === "/api/hit") {
    if (req.method !== "POST") return J({ ok: false }, 405);
    let b = {}; try { b = await req.json(); } catch (e) {}
    if (!b || typeof b !== "object") return J({ok:false},400);
    if ("event" in b) {
      const {sid,event} = b;
      if (typeof sid !== "string" || !/^[a-z0-9]{8,24}$/i.test(sid) ||
          typeof event !== "string" || !/^(open|poll|vote[0359]|survey|want[0-4]|trial|suggest|library|resume|(tabs|guide|mobile|more)-(charts|watch|changes|pictures|home|pos|ps|day|now|start|track|review|stock|search|more|ops|mind|method|gloss|news|talk|app)|source|copy|font|theme|talk|search|ask|summary|date|text|ig|weeks|month|top)$/.test(event)) return J({ok:false},400);
      await store.set(`c/${day(now)}/${sid}/${now}-${Math.random().toString(36).slice(2,9)}/${event}`,"1");
      if(Math.random()<0.01){
        const cut=day(now-29*86400e3);
        for await(const page of store.list({prefix:"c/",paginate:true})){
          await Promise.all(page.blobs.filter(x=>x.key.split("/")[1]<cut).slice(0,200).map(x=>store.delete(x.key)));
          break;
        }
      }
      return J({ok:true});
    }
    const v = String(b.v || "").replace(/[^a-z]/g, "").slice(0, 12);
    if (!v) return J({ ok: false }, 400);
    await store.set(`h/${day(now)}/${v}/${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, "1");
    if (Math.random() < 0.02) {
      const old = day(now - 15 * 86400e3);
      const { blobs } = await store.list({ prefix: "h/" });
      await Promise.all(blobs.filter(x => x.key.split("/")[1] < old).slice(0, 300).map(x => store.delete(x.key)));
    }
    return J({ ok: true });
  }

  if (url.pathname === "/api/ping") {
    if (req.method !== "POST") return J({ ok: false }, 405);
    let b = {}; try { b = await req.json(); } catch (e) {}
    const sid = String(b?.sid || "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
    if (sid.length < 8) return J({ ok: false }, 400);
    const app = b.app ? 1 : 0;
    await Promise.all([
      store.set(`m/${m}/${sid}`, String(app)),
      store.set(`d/${day(now)}/${sid}`, "1"),
    ]);
    // 偶尔清理 20 分钟以前的在线记录
    if (Math.random() < 0.05) {
      const { blobs } = await store.list({ prefix: "m/" });
      await Promise.all(blobs.filter(x => +x.key.split("/")[1] < m - 20).slice(0, 300).map(x => store.delete(x.key)));
    }
    return J({ ok: true });
  }

  // /api/online
  const key = Netlify.env.get("ADMIN_KEY");
  if (!key) return J({ error: "还没在 Netlify 设置 ADMIN_KEY" }, 500);
  if (req.headers.get("x-admin-key") !== key) return J({ error: "密码不对" }, 403);
  const { blobs } = await store.list({ prefix: "m/" });
  const on = new Set(), on5 = new Set(), app = new Set();
  for (const x of blobs) {
    const [, mm, sid] = x.key.split("/");
    if (+mm >= m - 6) on.add(sid);          // 最近 7 分钟有心跳 = 在线（心跳已放宽到 5 分钟一次）
    if (+mm >= m - 14) on5.add(sid); // 近 15 分钟
  }
  for (const x of blobs) { const [, mm, sid] = x.key.split("/"); if (+mm >= m - 6 && on.has(sid)) { const v = await store.get(x.key); if (v === "1") app.add(sid); } }
  const days = Array.from({length:30},(_,i)=>({d:day(now-i*86400e3),uv:0,pv:0,clicks:0}));
  const byDate = new Map(days.map(x=>[x.d,x]));
  const all = new Set(), week = new Set(), month = new Set();
  let since="", visits=0, tracking="";
  for await(const page of store.list({prefix:"d/",paginate:true})){
    for(const {key} of page.blobs){
      const [,d,id]=key.split("/");
      if(!since || d<since) since=d;
      all.add(id); visits++;
      if(byDate.has(d)){byDate.get(d).uv++; month.add(id);}
      if(d>=days[6].d) week.add(id);
    }
  }
  const views=Object.create(null);
  for await(const page of store.list({prefix:"h/",paginate:true})){
    for(const {key} of page.blobs){
      const [,d,v]=key.split("/");
      if(d<days[6].d) continue;
      const counts=views[v] ||= [0,0];
      if(d===days[0].d) counts[0]++;
      counts[1]++;
    }
  }
  const ranges=[1,7,30].map(n=>({n,actions:new Map(),seen:new Set(),votes:new Map(),shown:new Set(),choices:new Map(),pv:0}));
  for await(const page of store.list({prefix:"c/",paginate:true})){
    for(const {key} of page.blobs){
      const [,d,id,t,event]=key.split("/");
      const row=byDate.get(d);
      if(!row) continue;
      if(!tracking || d<tracking) tracking=d;
      if(event==="open") row.pv++;
      else if(!/^(poll|survey|vote|want)/.test(event)) row.clicks++;
      for(const r of ranges){
        if(d<days[r.n-1].d) continue;
        if(event==="open") r.pv++;
        else if(event==="survey") r.shown.add(id);
        else if(event.startsWith("want")){
          if(!r.choices.has(id)||r.choices.get(id).t<t) r.choices.set(id,{t,event});
        }
        else if(event==="poll") r.seen.add(id);
        else if(event.startsWith("vote")){
          if(!r.votes.has(id)||r.votes.get(id).t<t) r.votes.set(id,{t,event});
        }else{
          if(!r.actions.has(event)) r.actions.set(event,{count:0,users:new Set()});
          const a=r.actions.get(event); a.count++; a.users.add(id);
        }
      }
    }
  }
  const reports=ranges.map(r=>{
    const wants=[0,0,0,0,0];
    for(const v of r.choices.values()) wants[Number(v.event.slice(4))]++;
    const votes={vote0:0,vote3:0,vote5:0,vote9:0};
    for(const v of r.votes.values()) votes[v.event]++;
    const actions=Array.from(r.actions,([name,a])=>({name,count:a.count,users:a.users.size}));
    return {n:r.n,pv:r.pv,shown:r.shown.size,wants,seen:r.seen.size,votes,actions};
  });
  return J({now:bj(now).slice(11,16),online:on.size,online5:on5.size,app:app.size,days,views,
    since,visits,uv:all.size,week:week.size,month:month.size,tracking,reports});
};
