(() => {
  const annual = [9.12,13.60,28.37,-10.11,40.16,8.78,36.84,41.67,44.03,38.61,19.47,2.92];
  const start = 2015, last = start + annual.length - 1;
  const pct = n => n.toFixed(2) + "%";
  const signed = n => n > 0 ? "+" : "";
  const amount = n => signed(n) + n.toLocaleString("zh-CN",{maximumFractionDigits:2});
  const style = document.createElement("style");
  style.textContent = `
  .rc{--gain:#c42e36;--loss:#007d64;--tint:#fceced;--mint:#e2f5ee;padding:clamp(13px,3vw,24px);font-variant-numeric:tabular-nums}
  .rc .rc-line{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
  .rc .rc-title{font-size:1.17rem;font-weight:750;margin:0}
  .rc .rc-label,.rc footer{color:var(--mute);font-size:.8rem;line-height:1.7}
  .rc button,.rc select{font:inherit;cursor:pointer;color:inherit;border:0;background:transparent;padding:0}
  .rc button:focus-visible,.rc select:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
  .rc .rc-bar{margin:16px 0 13px}
  .rc .rc-tabs{display:flex;gap:18px}
  .rc .rc-tabs button{color:var(--mute);padding:5px 1px;border-bottom:3px solid transparent;font-size:1.07rem}
  .rc .rc-tabs [aria-pressed=true]{font-weight:750;color:var(--ink);border-color:#df343b}
  .rc .rc-switch{display:flex;padding:3px;background:var(--chip);border-radius:30px;font-size:.87rem}
  .rc .rc-switch button{border-radius:22px;padding:5px 11px}
  .rc .rc-switch [aria-pressed=true]{background:var(--card);box-shadow:0 1px 4px #0001;font-weight:650}
  .rc select{background:var(--card);font-size:.9rem}
  .rc .rc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(6px,1.4vw,12px)}
  .rc .rc-cell{background:var(--tint);border-radius:10px;min-height:clamp(75px,18vw,102px);display:grid;align-content:center;justify-items:center;gap:5px;color:#282327;font-size:.93rem}
  .rc .rc-cell b{font-size:clamp(16px,4.4vw,23px);line-height:1.25;letter-spacing:-.03em;color:var(--gain)}
  .rc .rc-cell.neg{background:var(--mint)}
  .rc .neg b{color:var(--loss)}
  .rc .rc-cell[aria-pressed=true]{background:#dc3038;color:white}
  .rc .neg[aria-pressed=true]{background:#008368}
  .rc .rc-cell[aria-pressed=true] b{color:white}
  .rc .rc-cell:disabled{background:var(--chip);color:var(--mute);cursor:default}
  .rc .rc-cell:disabled b{color:inherit;font-weight:400;font-size:.77rem}
  .rc .rc-total{margin:14px 0 10px;background:color-mix(in srgb,var(--chip) 54%,var(--card));padding:13px;border-radius:10px;font-size:.94rem}
  .rc .rc-total strong{color:var(--red);font-size:1.18rem}
  .rc .rc-total strong.neg{color:#119a7b}
  .rc footer{padding:0;border:0;background:none;text-align:left;margin:0}
  @media(max-width:400px){.rc .rc-cell b{font-size:15px}.rc .rc-cell{font-size:14px}.rc .rc-switch button{padding:6px 8px}}
  `;
  document.head.append(style);
  window.renderReturns = (host,getJSON) => {
    host.innerHTML='<section class="box rc"></section>';
    const root=host.firstElementChild;
    let monthly=false, money=false, year=last, index=last-start, month=0, months=[], error=false;
    const toggle=(key,label,on)=>`<button type="button" data-action="${key}" aria-pressed="${on}">${label}</button>`;
    const records=()=>months.filter(m=>m.ym.startsWith(year+"-"));
    function draw(focus) {
      const data=records();
      const active=monthly?month:index;
      const years=[...new Set(months.map(m=>Number(m.ym.slice(0,4))))].reverse();
      const options=years.map(y=>`<option ${y===year?"selected":""} value="${y}">${y}年</option>`).join("");
      let html=`<div class="rc-line"><h2 class="rc-title">收益日历</h2><span class="rc-label">${monthly?'游戏仓 · 月度记录':'全部账户 · 截图记录'}</span></div>
        <div class="rc-line rc-bar"><div class="rc-tabs">${toggle('month','月',monthly)}${toggle('year','年',!monthly)}</div>
        ${monthly&&years.length?'<select aria-label="选择年份">'+options+'</select>':''}
        <div class="rc-switch">${toggle('amount',monthly?'收益':'每万元收益',money)}${toggle('rate','收益率',!money)}</div></div>`;
      if(monthly&&!months.length)html+=error?'月度记录暂时无法加载，请刷新重试。':'正在读取月度记录…';
      else {
        html+='<div class="rc-grid">';
        for(let i=0;i<12;i++){
          const rec=data.find(m=>Number(m.ym.slice(5))===i+1);
          const value=monthly?(money?rec?.pl:rec?.rate):annual[i];
          const empty=!Number.isFinite(value);
          const num=empty?'未收录':money?(monthly?amount(value)+'万':amount(Math.round(value*100))+'元'):pct(value);
          html+=`<button type="button" class="rc-cell ${value<0?'neg':''}" data-action="${i}" aria-pressed="${active===i&&!empty}" ${empty?'disabled':''}><span>${monthly?(i+1)+'月':(start+i)+'年'}</span><b>${num}</b></button>`;
        }
        html+='</div>';
        if(!monthly){
          const calc=(annual.slice(0,index+1).reduce((x,y)=>x*(1+y/100),1)-1)*100;
          const full=index===annual.length-1;
          const total=money?calc*100:full?937.86:calc;
          html+=`<div class="rc-total rc-line" aria-live="polite"><span>${index?'2015–'+(start+index):start}年${money?'模拟累计收益':'累计收益率'}</span><strong>${signed(total)}${money?Math.round(total).toLocaleString('zh-CN')+'元':pct(total)}</strong></div>
          <footer>${money?'每格按该年年初投入 1 万元单独计算。累计值从 2015 年初投入 1 万元连续复利模拟。':full?'截图原值为 +937.86%，按图中保留两位小数的年收益率复算为 +937.83%。':'点选年份可查看从 2015 年起至该年的复利收益率。'} 2026 年为截图当时的记录，未标明截止日。</footer>`;
        } else {
          const rec=data.find(m=>Number(m.ym.slice(5))===month+1);
          if(rec)html+=`<div class="rc-total rc-line" aria-live="polite"><span>${year}年${month+1}月收益</span><strong class="${rec.pl<0?'neg':''}">${amount(rec.pl)}万元</strong>${Number.isFinite(rec.rate)?'<span>'+(rec.est?'约 ':'')+pct(rec.rate)+'</span>':''}</div>`;
          html+='<footer>来自<a href="#ps">游戏仓月末记录</a>，与全部账户分开统计。2026 年 10、11 月收益率按月盈亏除以上月末资产估算。未收录的月份不计为零。</footer>';
        }
      }
      root.innerHTML=html;
      if(focus)root.querySelector(focus)?.focus({preventScroll:true});
    }
    function latest(){month=Math.max(...records().map(m=>Number(m.ym.slice(5))-1));}
    root.onclick=e=>{
      const key=e.target.closest('button')?.dataset.action;
      if(!key)return;
      if(key==='month'||key==='year')monthly=key==='month';
      else if(key==='rate'||key==='amount')money=key==='amount';
      else if(monthly)month=Number(key);else index=Number(key);
      draw('[data-action="'+key+'"]');
    };
    root.onchange=e=>{year=Number(e.target.value);latest();draw('select');};
    draw();
    getJSON('data/ps.json').then(d=>{
      months=d.months.map((m,i)=>{
        const hit=m.text?.match(/本月(?:盈利|亏损)(?:比例)?([\d.]+)%/);
        const rate=hit?Math.sign(m.pl)*Number(hit[1]):m.est&&i?100*m.pl/d.months[i-1].total:null;
        return {ym:m.ym,pl:m.pl,rate,est:!hit};
      });
      year=Number(months.at(-1).ym.slice(0,4));latest();if(monthly)draw();
    }).catch(()=>{error=true;if(monthly)draw();});
  };
})();
