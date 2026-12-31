// 🎯 实时仓位预测（推测）：仓位图下方摘要与历史依据
(function () {
  const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wl = b => `https://weibo.com/3962719063/${b}`;
  const md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
  const TAG = {
    add: ["🟢▲", "加仓", "#1a9a4a"], cut: ["🔴▼", "减仓", "#d00"], swing: ["🔄", "波段", "#2f6fd6"],
    new: ["🆕", "新建仓", "#1a9a4a"], clear: ["❌", "清仓", "#888"], note: ["💬", "说明", "#999"], hold: ["⏸", "未动", "#999"]
  };
  const css = document.createElement("style");
  css.textContent = `
.posbar{margin:12px 0 8px;padding:8px 12px;border-radius:12px;border:2px solid var(--red,#d00);background:var(--card,#fff);cursor:pointer}
.posbar .pt{font-weight:800;font-size:15px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.posbar .pt small{font-weight:400;color:var(--mute);font-size:12px}
.posbar .pt .go{margin-left:auto;color:var(--red,#d00);font-size:13px;font-weight:700}
.posbar .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.pchip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:3px 10px;font-size:13.5px;font-weight:600;background:var(--chip,#f3f0ea);white-space:nowrap}
.pchip i{font-style:normal;font-weight:400;font-size:12px;opacity:.8}
.pos-t{width:100%;border-collapse:collapse;font-size:14px}
.pos-t td{border-top:1px solid var(--line,#eee);padding:9px 6px;vertical-align:top}
.pos-t .nm{font-weight:800;white-space:nowrap}.pos-t .nm small{display:block;font-weight:400;color:var(--mute);font-size:12px}
.pos-t .st{white-space:nowrap;font-weight:800}
@media(max-width:620px){.pos-t{table-layout:fixed}.pos-t td{overflow-wrap:anywhere}.pos-t .nm,.pos-t .st{white-space:normal;width:23%}.pos-t .st small{display:block}}
.pos-ev{margin:2px 0;line-height:1.55}.pos-ev .d{color:var(--mute);font-size:12px;margin-right:4px}
.pos-cash{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.pos-cash div{background:var(--chip,#f3f0ea);border-radius:10px;padding:8px 12px}
.pos-cash b{font-size:22px;color:var(--red,#d00)}
.pos-leg{font-size:12.5px;color:var(--mute);margin:6px 0}
.mk-t td.mm{text-align:center;font-weight:700}.mk-t tr.mk-chg td{background:#fffbe6}.mk-t tr.mk-gone td{color:#999!important;text-decoration:line-through}.mk-t tr.mk-gone td.mm{text-decoration:none}
.pos-cat{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 4px}.pos-cat div{background:var(--chip,#f3f0ea);border-radius:10px;padding:6px 8px;font-size:12.5px}.pos-cat b{display:block;font-size:18px}.pos-cat i{font-style:normal;font-size:12px}.pos-cat i.u{color:#d00}.pos-cat i.d{color:#1a7a3a}
.pos-guess{margin:10px 0 4px;padding:8px 10px;border-radius:10px;border:1.5px dashed #2f6fd6;font-size:13.5px;line-height:1.6}.pos-guess b{color:#2f6fd6}.pos-guess div{font-size:12.5px;color:var(--mute);margin-top:2px}
.pos-lk{border:1px solid var(--line,#ddd);background:var(--chip,#f3f0ea);color:var(--ink,#222);border-radius:999px;padding:6px 12px;font-size:13.5px;cursor:pointer}
.pos-warn{background:#fff6e5;border:1px solid #f3d9a4;border-radius:10px;padding:8px 10px;font-size:13px;margin:6px 0}
@media (prefers-color-scheme:dark){.mk-t td.mm{text-align:center;font-weight:700}.mk-t tr.mk-chg td{background:#fffbe6}.mk-t tr.mk-gone td{color:#999!important;text-decoration:line-through}.mk-t tr.mk-gone td.mm{text-decoration:none}
.pos-warn{background:#3a2f1a;border-color:#5a4520}}`;
  css.textContent += `
#pos-mock .mk-t th,#pos-mock .mk-t td{padding-inline:3px}
#pos-mock .mk-weight{font-weight:700;font-variant-numeric:tabular-nums}
#pos-mock .mk-t .mk-gone .mk-weight{text-decoration:none}
`;
  document.head.appendChild(css);
  let P = null;
  let pending;
  const load = () => P || (pending ||= fetch("data/pos.json",{cache:"no-cache"}).then(r=>r.json()).then(j=>P=j).catch(()=>{pending=null;return null}));
  const latest=p=>[p.asof,p.disclosure?.d,...p.items.flatMap(i=>i.ev.map(e=>e.d))].filter(Boolean).sort().at(-1);
  function disclosure(v) {
    if (!v) return "";
    if (v.yearEnd) return `<div class="rd-cash">
      <b>${md(v.d)} 游戏仓年终总结 · 本人披露</b>
      <div>年末总资产 <strong>${(v.total/10000).toFixed(2)} 万元</strong> · 现金及货基 <strong>413 万元（${v.cashPct}%）</strong></div>
      <div>全年盈利约 ${v.profit} 万元（+${v.rate}%），待券商结算。</div>
      <div style="margin-top:6px">${esc(v.note)}</div></div>`;
    const source = (b,label) => `<a href="${wl(encodeURIComponent(b))}" target="_blank" rel="noopener">${label}</a>`;
    return `<div class="rd-cash">
      <b>${md(v.d)} 本人披露 · 前三大单股</b>　${source(v.b,"原文及评论")}
      ${v.ranks.map(([name,pct],i)=>`<div style="display:flex;justify-content:space-between;gap:6px;margin:4px 0"><span>${i+1}. ${esc(name)}</span><strong>${esc(pct)}</strong></div>`).join("")}
      <div>${esc(v.other)}，仙晶（现金）<strong>${esc(v.cashPct)}%</strong>。</div>
      <div style="margin-top:6px">${esc(v.note)}</div>
      ${v.ev.filter(e=>e.featured).map(e=>`<div>${esc(e.t)} ${source(e.b,e.comment?"评论":"微博")} “${esc(e.x)}”</div>`).join("")}
    </div>`;
  }
  const chip = it => { const t = TAG[it.st] || TAG.hold; return `<span class="pchip" style="color:${t[2]}">${t[0]} ${esc(it.n)}<i>${esc(it.now || t[1])}</i></span>`; };

  function activeInference(p) {
    const v = p.inferences?.[0];
    return v && v.asof === p.asof && v.d >= latest(p) ? v : null;
  }

  function reasoning(v, current = false) {
    const links = v.links.map(([label,id]) => {
      const href = id === "#ps" ? id : wl(encodeURIComponent(id));
      return `<a href="${href}" target="_blank" rel="noopener">${esc(label)}</a>`;
    });
    const split = Object.entries(v.targets).map(([q,n]) => `${esc(v.names[q])} ${n}%`).join(" · ");
    return `<article class="pos-guess"><b>${esc(v.d)} ${v.revised ? "（" + md(v.revised) + " 修订）" : ""} · ${current === true ? "推测基准（已计入上表）" : "历史推测"}</b>
      <strong style="display:block">${esc(v.title)}</strong>
      <div>${split}</div>
      ${v.why.map(x=>`<p style="margin:5px 0">${esc(x)}</p>`).join("")}
      <div>${esc(v.method)}</div><div>${links.join("　")}</div></article>`;
  }

  function insertSummary(m,p) {
    const history = m.querySelector("#pos-history");
    const el = document.createElement("div"); el.className = "posbar";
    el.innerHTML = `<div class="pt">🎯 实时仓位预测 <small>基准 ${md(p.asof)} · 最新线索 ${md(latest(p))}</small><span class="go">看详情 ›</span></div>
      <div class="chips">${p.items.map(chip).join("")}${p.disclosure ? `<span class="pchip">仙晶 ${esc(p.disclosure.cashPct)}%<i>${md(p.disclosure.d)} 本人披露</i></span>` : p.cash ? `<span class="pchip">仙晶约 ${p.mock?.xj ?? p.cash.v}万<i>推算值</i></span>` : ""}</div>`;
    el.setAttribute("role","button");
    el.tabIndex = 0;
    el.onclick = () => history.scrollIntoView({block:"start"});
    el.onkeydown = e => {
      if(e.key==="Enter" || e.key===" "){e.preventDefault();el.click();}
    };
    history.before(el);
  }

  window.renderPos = async function (m) {
    m.innerHTML = `<div class="empty">读取中…</div>`;
    const p = await load(); if (location.hash!=="#pos")return; if (!p) { m.innerHTML = `<div class="empty">读取失败，请刷新</div>`; return; }
    const rows = p.items.map(it => {
      const t = TAG[it.st] || TAG.hold;
      return `<tr><td class="nm"><a href="#stock=${encodeURIComponent(it.n)}">${esc(it.n)}</a><small>${esc(it.cat || "")}</small></td>
        <td class="st" style="color:${t[2]}">${t[0]} ${t[1]}<div style="font-weight:400;font-size:12px;color:var(--mute)">整理者把握度：${esc(it.sure || "—")}</div><small>${it.ev.at(-1)?.b==="Rv7gxrELs"?"本人披露股数":"整理推断"}</small></td>
        <td><div style="font-size:12.5px;color:var(--mute)">此前：${esc(it.base || "—")} → 最近记录：<b style="color:var(--ink,#222)">${esc(it.now || "")}</b></div>
        ${it.ev.slice().reverse().map(e => { const k = TAG[e.a] || TAG.note; return `<div class="pos-ev"><span class="d">${md(e.d)}</span><span style="color:${k[2]}">${k[0]}</span> “${esc(e.x)}” <a href="${wl(e.b)}" target="_blank" rel="noopener">原文</a></div>`; }).join("")}</td></tr>`;
    }).join("");
    m.innerHTML = `<section class="box"><h2>🎯 实时仓位预测 <small>月末基准 ${md(p.asof)} · 最新线索 ${md(latest(p))}</small></h2>
      <div class="pos-warn">⚠️ 9月以后他不再晒真实持仓截图，这里是<b>根据他公开说过的话推测</b>的，不是真实持仓；表内股数和个股分配均为估算，不代表实际交易。仅供了解，<b>不构成投资建议</b>，请勿据此照抄。${p.self ? `<br>他本人对网友推算持仓的评价：“${esc(p.self.x.replace(/^（[^）]*）/, ""))}”（${md(p.self.d)} <a href="${wl(p.self.b)}" target="_blank" rel="noopener">原文</a>）——所以这里只当参考。` : ""}</div>
      ${disclosure(p.disclosure)}
      ${p.cash && p.mock && !p.disclosure ? window.cashTrail(p) : ""}
      ${p.mock ? `<div id="pos-mock"><div class="empty">正在拉实时行情…</div></div>` : ""}
      <h3 id="pos-history" style="scroll-margin-top:100px;margin:14px 0 4px;font-size:15px">📌 历史变动与依据（含整理说明）</h3>
      ${disclosure(p.previousDisclosure)}
      ${(p.inferences || []).filter(v=>v!==activeInference(p)).map(reasoning).join("")}
      ${p.inferences?.length ? '<div class="cap">历史估算 · 以下金额不代表当前余额。</div>' : ""}
      ${!p.disclosure?.yearEnd && p.disclosure && p.mock && p.cash ? (p.baseline ? `<div class="cap">${esc(p.mock.guess?.why || "")} 回笼额按月末价模拟，不再叠加至12/29现金。</div>` : window.cashTrail(p)) : ""}
      ${p.cash?.b ? `<div class="pos-cash"><div>💰 游戏仓仙晶（现金）<br><b>${p.cash.v}万</b> <a href="${wl(p.cash.b)}" target="_blank" rel="noopener">原文</a><br><small style="color:var(--mute)">${md(p.cash.d)} 按披露比例折算 · ${esc(p.cash.prevNote || "")}</small></div></div>` : ""}
      ${p.note && p.cash?.d!=="2026-11-30" ? `<div class="cap" style="margin:4px 0 8px">${esc(p.note)}</div>` : ""}
      <div class="pos-leg">图例：🟢▲加仓　🔴▼减仓　🔄波段（减了又买回）　🆕新建仓　❌清仓</div>
      <table class="pos-t">${rows}</table>
      ${p.hold && p.hold.length ? `<h3 style="margin:14px 0 4px;font-size:15px">⏸ 其余推测持仓（未确认最新股数）</h3><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">${p.hold.map(n => `<span class="pchip" style="color:var(--mute)">${esc(n)}</span>`).join("")}</div><div class="cap" style="margin-top:6px">以月末基准估算，未披露的交易无法核实。</div>` : ""}
      <div class="cap" style="margin-top:10px">起点：${md(p.asof)} 月度校准。每月1号会出一张完整的月底持仓推测图，作为下个月的新起点。</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="pos-lk" data-v="ops">📝 操作日志（他说过的每笔买卖）</button><button type="button" class="pos-lk" data-v="ps">🗂 历史持仓PS图</button></div></section>`;
    m.querySelectorAll(".pos-lk").forEach(b => b.onclick = () => { window.__go && window.__go(b.dataset.v); scrollTo({ top: 0 }); });
    insertSummary(m,p);
    if (p.mock) mock(m.querySelector("#pos-mock"), p);
  };

  const f = (n, d = 3) => Number(n).toFixed(d);
  const MK = { add: "▲加", cut: "▼减", swing: "🔄T", new: "🆕新", clear: "❌清" };
  async function mock(host, p) {
    const k = p.mock, codes = [k.yh.q, ...k.a.map(r => r.q), ...k.hk.map(r => r.q)];
    let QC = {}; try { QC = JSON.parse(localStorage.getItem("ldg_qcache") || "{}"); } catch (e) {}
    const hasCache = codes.some(c => QC[c] && QC[c].px > 0);
    if (hasCache) drawMock(host, p, QC, "cache");
    let Q = {};
    try { const j = await window.marketFetch("/api/quote?s=" + codes.join(","), { cache: "no-store" }).then(r => r.json()); Q = j.q || {}; if (Object.keys(Q).length) { try { const c = JSON.parse(localStorage.getItem("ldg_qcache") || "{}"); Object.assign(c, Q); localStorage.setItem("ldg_qcache", JSON.stringify(c)); } catch (e) {} } } catch (e) {}
    if (Object.keys(Q).length) drawMock(host, p, Q, "live"); else if (!hasCache) drawMock(host, p, {}, "fail");
  }
  function drawMock(host, p, Q, mode) {
    const model = activeInference(p);
    const project = r => ({ ...r, s: model.shares[r.q] ?? r.s, p0: model.prices[r.q] ?? r.p0 });
    const k = model ? { ...p.mock, a:p.mock.a.map(project), hk:p.mock.hk.map(project),
      yh:project(p.mock.yh), xj:model.cash / 1e4, guess:null } : p.mock;
    const combined = !!p.disclosure?.yearEnd;
    const hist = p.baseline;
    const day = hist ? md(hist.date) : "历史";
    const prior = r => {
      const row = hist?.rows[r.q];
      return row ? `<td>${row[0]}</td><td>${(100 * row[0] * row[1] / hist.total).toFixed(2)}%</td>` : "<td>—</td><td>—</td>";
    };
    let t = "", hkTime = "", missing = 0, smv = 0;
    const value = (r, rate) => {
      const q = Q[r.q], quoted = Number.isFinite(q?.px) && q.px > 0;
      if (quoted) { if(r.q.startsWith("hk")) hkTime ||= q.t; else t ||= q.t; } else if(r.s) missing++;
      const price = quoted ? q.px : r.p0, mv = r.s * price * rate;
      smv += mv;
      return { ...r, p:price, mv, mark: !quoted && mode !== "fail" ? "*" : "" };
    };
    const A = k.a.map(r=>value(r,1)), yh = value(k.yh,1), ymv = yh.mv;
    const H = k.hk.filter(r=>r.s>0).map(r=>value(r,k.rate));
    if(hkTime && hkTime!==t)t = (t ? "A股 " + t + " · " : "") + "港股 " + hkTime;
    const cash = model ? model.cash - k.yh.s * k.yh.p0 : k.xj * 1e4 - ymv, total = smv + cash;
    const weight = mv => total > 0 ? (mv / total * 100).toFixed(2) + "%" : "—";

    const mm = r => r.m ? `<td class="mm" title="${esc(r.w || "")}">${MK[r.m] || ""}</td>` : `<td class="mm" style="color:#bbb">—</td>`;
    const rowsA = [yh, ...A].filter(r=>r.s>0).sort((a, b) => b.mv - a.mv)
      .map(r => `<tr class="${r.m ? " mk-chg" : ""}">${mm(r)}<td>${r.code}</td><td>${r.name}</td><td>${r.s}</td><td>—</td><td>${f(r.p)}${r.mark}</td><td>${f(r.mv)}</td><td class="mk-weight">${weight(r.mv)}</td>${prior(r)}<td>${r.q.startsWith("sh") ? "上海A股" : "深圳A股"}</td></tr>`).join("")
      + (k.gone || []).map(g => `<tr class="mk-gone"><td class="mm">${MK[g.m] || ""}</td><td>——</td><td>${g.name}</td><td colspan="4" style="text-align:left;white-space:normal">${esc(g.w)}</td><td class="mk-weight">0.00%</td><td colspan="3"></td></tr>`).join("");
    const rowsH = H.map(r => `<tr class="${r.m ? " mk-chg" : ""}">${mm(r)}<td>${r.name}</td><td>${r.code}</td><td>${r.s}</td><td>${f(r.p)}${r.mark}</td><td>${f(r.mv)}</td><td class="mk-weight">${weight(r.mv)}</td>${prior(r)}</tr>`).join("");
    const CAT = { "神火股份": "电解铝", "云铝股份": "电解铝", "中孚实业": "电解铝", "长江电力": "水电", "陕西能源": "火电", "华能国际电力股份": "火电", "潞安环能": "煤炭", "陕西煤业": "煤炭", "山煤国际": "煤炭", "中煤能源": "煤炭", "紫金矿业": "其他", "宝丰能源": "其他", "新城发展": "其他", "中国海洋石油": "其他" };
    const OCT = { "电解铝": 35.0, "煤炭": 17.2, "火电": 15.2, "水电": 0, "其他": 12.9, "现金(仙晶)": 19.7 };
    const cs = {}; [...A, ...H].forEach(r => { const c = CAT[r.name] || "其他"; cs[c] = (cs[c] || 0) + r.mv; }); cs["现金(仙晶)"] = cash + ymv;
    const catHTML = Object.keys(OCT).map(c => { const v = (cs[c] || 0) / total * 100, d = +(v - OCT[c]).toFixed(2); return `<div><span>${c}</span><b>${v.toFixed(2)}%</b><i class="${d >= 0 ? "u" : "d"}">${d === 0 ? "持平" : (d > 0 ? "▲" : "▼") + Math.abs(d).toFixed(2)}</i></div>`; }).join("");
    const chg = [...k.a, ...k.hk].filter(r => r.m).map(r => `${MK[r.m]} ${r.name}：${r.w}`);
    host.innerHTML = `<div class="mk-wrap"><div class="mk-cap">↓ 按交易软件截图样式还原的<b>${model ? "实时预测持仓 · 按 " + md(model.d) + " 推测股数计算" : p.disclosure?"实时预测持仓 · 沿用月末估算股数及已记录调整":"实时预测持仓"}</b>（${mode === "live" ? "行情 " + esc(t || "时间未知") : mode === "cache" ? "先按上次价格显示（" + esc(t) + "）· 正在刷新" : model ? "暂用推测日参考价" : "行情获取失败，暂用月末参考价"}）· 黄底=有公开变动记录 · 点表格放大</div>
      ${model ? `<div class="cap">按${md(model.d)}推测，电解铝合计约 <b>${Object.values(model.targets).reduce((a,b)=>a+b,0)}%</b>（${Object.entries(model.targets).map(([q,n])=>esc(model.names[q])+n+"%").join("、")}）。${combined ? "火电仅一只，暂按陕西能源13.5%模拟。华能国际H未计入，清仓未确认。" : "前三大个股名称均未确认。"}<br>按表内行情重算，电解铝合计 <b>${weight(cs["电解铝"])}</b>。</div>` : ""}
      ${combined && !model ? '<div class="cap">年末估算仅计陕西能源，华能国际H清仓未确认。</div>' : ""}
      <div class="cap"><b>当前成本未核实，暂不计算浮盈亏。</b>${hist ? `右侧为 <a href="#ps">${esc(hist.date)} 估算股数及占比</a>，横线表示无数据。` : ""}${missing && mode !== "fail" ? " * 暂用基准价。" : ""}</div>
      <div class="mk-scroll"><div class="mk">
       <div class="mk-tab">人民币</div>
       <div class="mk-sum"><div><span>${combined?"现金及货基":"资金余额"}</span><b>${f(cash, 2)}</b><span>可取金额</span><b>未知</b><em>${model ? "推测基准 " + esc(model.d) : "月末基准 " + p.asof}</em></div>
        <div><span>冻结金额</span><b>未知</b><span>参考股票市值(含港股通)</span><b>${f(smv, 2)}</b></div>
        <div><span>可用金额</span><b>未知</b><span>参考总资产(含港股通)</span><b>${f(total, 2)}</b><i>模拟数据</i></div>
        <div class="mk-warn">提示：本表为根据他公开发言推算的预测持仓，并非真实截图；${combined ? "现金类合并计算，未另计银华日利" : "仙晶估算约 " + f((cash + ymv)/1e4,2) + " 万（资金余额＋银华日利）"}</div></div>
       <table class="mk-t"><tr><th>本月</th><th>证券代码</th><th>证券名称</th><th>估算股数</th><th>当前成本</th><th>市价</th><th>市值</th><th>占总仓位</th><th>${day}股数</th><th>${day}占比</th><th>交易市场</th></tr>${rowsA}</table>
       <div class="mk-tab" style="margin-top:10px">港股通持仓</div>
       <table class="mk-t"><tr><th>本月</th><th>证券名称</th><th>证券代码</th><th>估算股数</th><th>市价(港币)</th><th>最新市值(人民币)</th><th>占总仓位</th><th>${day}股数</th><th>${day}占比</th></tr>${rowsH}</table>
       <div class="mk-wm">${Array.from({ length: 60 }, () => "<span>非真实截图</span>").join("")}</div>
      </div></div>
      <div class="cap">占总仓位＝该证券人民币市值 ÷ 参考总资产（含现金）。${combined?"现金及货基占":"模拟资金余额占"} ${weight(cash)}。<a href="${wl("RvTHjvPdI")}" target="_blank" rel="noopener">12/14 本人解释</a>的年内收益以年初为起点，不能倒推持仓成本。</div>
      ${model ? reasoning(model,true) : ""}
      ${k.guess ? `<div class="pos-guess">🔍 <b>${esc(k.guess.t)}</b><div>${esc(k.guess.why)}</div></div>` : ""}<div class="pos-cat">${catHTML}</div><div class="cap" style="margin:-2px 0 6px">↑ 按上表推算的各类仓位占比，箭头＝与11/30占比相差的百分点（现金含银华日利）</div>
      <div class="cap">已披露变动：${chg.map(esc).join("；")}。${model ? "股数为模拟值，不代表实际成交；" : "股数按月末基准估算；"}港股按固定估算汇率1港币≈${k.rate}人民币换算。</div></div>`;
    const fit = () => host.querySelectorAll(".mk-scroll").forEach(w => { if (w.classList.contains("big")) return; const mk = w.firstElementChild; const z = Math.min(1, w.clientWidth / Math.max(mk.offsetWidth, mk.scrollWidth)); mk.style.transform = `scale(${z})`; w.style.height = (mk.offsetHeight * z) + "px"; });
    fit(); host._fitObserver?.disconnect();
    host._fitObserver = new ResizeObserver(fit); host._fitObserver.observe(host);
    host.querySelectorAll(".mk-scroll").forEach(w => w.onclick = () => { w.classList.toggle("big"); if (!w.classList.contains("big")) fit(); });
  }
})();
