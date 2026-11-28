(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const boot = $('boot'), bootLog = $('boot-log'), bootFill = $('boot-fill'), bootSkip = $('boot-skip');
  const desktop = $('desktop'), wallpaper = $('wallpaper'), iconsEl = $('desktop-icons'), windowsEl = $('windows');
  const startMenu = $('start-menu'), startBtn = $('start-btn'), startApps = $('start-apps'), startSearch = $('start-search');
  const taskbarApps = $('taskbar-apps'), trayClock = $('tray-clock'), toastWrap = $('toast-wrap');

  // ---------- Utilities ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    toastWrap.appendChild(t); setTimeout(() => t.remove(), 3200);
  }
  function uid() { return 'w' + Math.random().toString(36).slice(2,9); }

  // ---------- Notifications ----------
  const notifications = [];
  const notifBtn = $('notif-btn'), notifPanel = $('notif-panel'), notifList = $('notif-list'), notifClear = $('notif-clear');
  function pushNotif(msg) {
    notifications.unshift({ msg, t: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) });
    if (notifications.length > 30) notifications.pop();
    renderNotifs();
    toast(msg);
  }
  function renderNotifs() {
    if (!notifList) return;
    notifList.innerHTML = notifications.length ? notifications.map(n => `<div class="notif-item"><div>${esc(n.msg)}</div><div class="t">${esc(n.t)}</div></div>`).join('') : '<div class="muted" style="font-size:.8rem">No notifications yet.</div>';
  }
  notifBtn?.addEventListener('click', (e) => { e.stopPropagation(); notifPanel.classList.toggle('hidden'); $('calendar-panel').classList.add('hidden'); renderNotifs(); });
  notifClear?.addEventListener('click', () => { notifications.length = 0; renderNotifs(); });

  // ---------- Calendar ----------
  const calPanel = $('calendar-panel'), calBody = $('cal-body'), calTitle = $('cal-title');
  function renderCalendar() {
    const d = new Date(); const y=d.getFullYear(), m=d.getMonth(), today=d.getDate();
    const first = new Date(y,m,1).getDay(); const days = new Date(y,m+1,0).getDate();
    const prev = new Date(y,m,0).getDate();
    calTitle.textContent = d.toLocaleDateString([], {month:'long', year:'numeric'});
    const heads = ['Su','Mo','Tu','We','Th','Fr','Sa'].map(h=>`<div class="hd">${h}</div>`).join('');
    let cells = '';
    for (let i=0;i<first;i++) cells += `<div class="d muted">${prev-first+1+i}</div>`;
    for (let i=1;i<=days;i++) cells += `<div class="d ${i===today?'today':''}">${i}</div>`;
    const total = first + days; const rem = (7 - total%7)%7;
    for (let i=1;i<=rem;i++) cells += `<div class="d muted">${i}</div>`;
    calBody.innerHTML = `<div style="font-size:.85rem;margin-bottom:.6rem;color:var(--muted)">${esc(d.toLocaleDateString([], {weekday:'long', month:'long', day:'numeric', year:'numeric'}))}</div><div class="cal-grid">${heads}${cells}</div>`;
  }
  trayClock?.addEventListener('click', (e) => { e.stopPropagation(); renderCalendar(); calPanel.classList.toggle('hidden'); notifPanel.classList.add('hidden'); });

  // ---------- Context menu ----------
  const ctxMenu = $('ctx-menu');
  function showCtx(x,y,items) {
    ctxMenu.innerHTML = items.map(it => it.sep ? '<div class="ctx-sep"></div>' : `<button class="ctx-item" data-act="${esc(it.act||'')}">${esc(it.label)}</button>`).join('');
    ctxMenu.classList.remove('hidden');
    const r = ctxMenu.getBoundingClientRect();
    ctxMenu.style.left = Math.min(x, window.innerWidth - 220) + 'px';
    ctxMenu.style.top = Math.min(y, window.innerHeight - 280) + 'px';
    ctxMenu.querySelectorAll('.ctx-item').forEach(btn => btn.addEventListener('click', () => { hideCtx(); const act=btn.dataset.act; const item=items.find(i=>i.act===act); item?.fn?.(); }));
  }
  function hideCtx() { ctxMenu.classList.add('hidden'); }
  document.addEventListener('click', hideCtx);
  window.addEventListener('resize', hideCtx);

  // ---------- Boot ----------
  const bootLines = [
    ['POST', 'Nexus BIOS 0.1 ... ok'],
    ['INIT', 'memory map ... 1024 MB virtual'],
    ['INIT', 'framebuffer 1920x1080 ... ok'],
    ['LOAD', 'nexus-shell ... ok'],
    ['LOAD', 'nexus-core gateway ... ok'],
    ['LOAD', 'nxcall bridge (emulated) ... ok'],
    ['AUTH', 'local session service ... ok'],
    ['SRV ', 'workspace state ... ok'],
    ['SRV ', 'notifications bus ... ok'],
    ['SRV ', 'app registry ... 13 apps'],
    ['DONE', 'desktop ready']
  ];
  let bootDone = false;
  function finishBoot() {
    if (bootDone) return; bootDone = true;
    boot.classList.add('hidden'); desktop.classList.remove('hidden');
    initDesktop(); toast('Nexus OS emulation ready');
  }
  async function runBoot() {
    for (let i=0;i<bootLines.length;i++) {
      if (bootDone) return;
      const [k,m] = bootLines[i];
      const d = document.createElement('div');
      d.innerHTML = `<span class="ok">[${esc(k)}]</span> ${esc(m)}`;
      bootLog.appendChild(d); bootLog.scrollTop = bootLog.scrollHeight;
      bootFill.style.width = ((i+1)/bootLines.length*100)+'%';
      await new Promise(r => setTimeout(r, 120 + Math.random()*120));
    }
    await new Promise(r => setTimeout(r, 250));
    finishBoot();
  }
  bootSkip.addEventListener('click', finishBoot);
  window.addEventListener('keydown', (e) => { if (!bootDone && e.key === 'Escape') finishBoot(); });
  runBoot();

  // ---------- Wallpaper ----------
  const wctx = wallpaper.getContext('2d');
  let W=0,H=0, t0=0;
  function resizeWallpaper() {
    W = wallpaper.width = window.innerWidth; H = wallpaper.height = window.innerHeight;
  }
  function drawWallpaper(ts) {
    if (!t0) t0 = ts;
    const perf = document.body.classList.contains('perf');
    const t = perf ? 0 : (ts-t0)*0.00025;
    const g = wctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#0b1320'); g.addColorStop(0.5,'#101a2a'); g.addColorStop(1,'#090f18');
    wctx.fillStyle = g; wctx.fillRect(0,0,W,H);
    for (let i=0;i<(perf?3:5);i++) {
      const x = W*(0.15 + i*0.18) + Math.sin(t+i)*W*0.04;
      const y = H*(0.25 + (i%3)*0.2) + Math.cos(t*0.8+i)*H*0.05;
      const r = Math.min(W,H)*(0.12 + i*0.03);
      const rg = wctx.createRadialGradient(x,y,0,x,y,r);
      const c = i%2? '110,231,200':'124,184,255';
      rg.addColorStop(0, `rgba(${c},${perf?0.08:0.14})`); rg.addColorStop(1, `rgba(${c},0)`);
      wctx.fillStyle = rg; wctx.fillRect(0,0,W,H);
    }
    wctx.strokeStyle = 'rgba(255,255,255,0.025)'; wctx.lineWidth = 1;
    const step = 80;
    for (let x=0;x<W;x+=step) { wctx.beginPath(); wctx.moveTo(x,0); wctx.lineTo(x,H); wctx.stroke(); }
    for (let y=0;y<H;y+=step) { wctx.beginPath(); wctx.moveTo(0,y); wctx.lineTo(W,y); wctx.stroke(); }
    if (!perf) requestAnimationFrame(drawWallpaper);
    else setTimeout(() => requestAnimationFrame(drawWallpaper), 500);
  }
  window.addEventListener('resize', resizeWallpaper);

  // ---------- Extra Apps ----------
  function renderCalculator(body) {
    body.innerHTML = `<div class="calc"><div class="calc-display" id="cdisp">0</div>
      ${['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','⌫','='].map(k=>`<button class="${'/ * - +'.includes(' '+k)?'op':''} ${k==='='?'eq':''}" data-k="${k}">${k}</button>`).join('')}
    </div>`;
    const disp = body.querySelector('#cdisp');
    let cur = '0';
    const upd = () => disp.textContent = cur;
    body.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k==='C') cur='0';
      else if (k==='⌫') cur = cur.length>1 ? cur.slice(0,-1) : '0';
      else if (k==='=') {
        try { if (!/^[0-9+\-*/().\s]+$/.test(cur)) throw 0; const v = Function('"use strict";return ('+cur+')')(); cur = Number.isFinite(v)? String(+v.toFixed(10)) : 'Error'; }
        catch { cur='Error'; }
      } else cur = cur==='0' && /[0-9.]/.test(k) ? k : cur==='Error' ? k : cur+k;
      upd();
    }));
  }

  function renderGame(body) {
    const symbols = ['◈','✦','⬡','◉','▣','✎','⚙','☀'];
    let cards = [...symbols,...symbols].sort(()=>Math.random()-0.5).map((s,i)=>({s,i,open:false,done:false}));
    let first=null, lock=false, moves=0, found=0;
    body.innerHTML = `<div class="game-box"><div class="muted" style="font-size:.82rem">Memory Match — find all pairs. Calm focus game.</div><div class="kv" id="gstat">Moves: 0 · Found: 0/8</div><div class="game-grid" id="ggrid"></div><button class="btn-sm" id="greset">New Game</button></div>`;
    const grid = body.querySelector('#ggrid'); const stat = body.querySelector('#gstat');
    function draw() {
      stat.textContent = `Moves: ${moves} · Found: ${found}/8`;
      grid.innerHTML = cards.map((c,i)=>`<button class="game-tile ${c.open||c.done?'on':''}" data-i="${i}">${c.open||c.done?c.s:''}</button>`).join('');
      grid.querySelectorAll('.game-tile').forEach(b=>b.addEventListener('click',()=>pick(+b.dataset.i)));
    }
    function pick(i){
      const c=cards[i]; if(lock||c.open||c.done) return;
      c.open=true; draw();
      if(first===null){ first=i; return; }
      moves++;
      if(cards[first].s===c.s){ cards[first].done=c.done=true; found++; first=null; draw(); if(found===8) pushNotif('Memory Match complete! Great focus.'); }
      else { lock=true; setTimeout(()=>{ cards[first].open=false; c.open=false; first=null; lock=false; draw(); }, 650); }
    }
    body.querySelector('#greset').addEventListener('click', ()=>renderGame(body));
    draw();
  }

  function renderAssistant(body) {
    body.innerHTML = `<div class="chat"><div class="muted" style="font-size:.78rem">Nexus Intelligence — local demo assistant (safe, offline, knowledge-based).</div><div class="chat-log" id="chat-log"></div><div class="chat-row"><input class="input" id="chat-in" placeholder="Ask about Nexus OS..." autocomplete="off"><button class="btn-sm" id="chat-send">Send</button></div></div>`;
    const log = body.querySelector('#chat-log'); const inp = body.querySelector('#chat-in');
    function add(text, cls){ const d=document.createElement('div'); d.className='msg '+cls; d.textContent=text; log.appendChild(d); log.scrollTop=log.scrollHeight; }
    add('Hello! I am Nexus Intelligence (demo). Ask me about Nexus OS architecture, shell, core, kernel, security, roadmap, or services.', 'ai');
    const KB = [
      {k:['shell','desktop','window','compositor'], a:'Nexus Shell is the graphical plane: compositor, window manager, app registry, start menu, taskbar, notifications, settings, file manager, terminal. It can run in browser today and natively on the kernel later.'},
      {k:['core','api','backend','service','gateway'], a:'Nexus Core is the backend services plane: one gateway (/api + /ws), auth/sessions, workspace state, files, PTY, media, audio, games, assistant, notifications. It owns state and authority.'},
      {k:['kernel','nyx','boot','memory','scheduler','syscall'], a:'Nyx Kernel is the hard kernel plane: boot, GDT/IDT/TSS, PMM/VMM, processes, scheduler, syscalls, VFS, IPC, drivers, networking, security. It grows behind a stable Bridge API.'},
      {k:['security','capability','safe','trust'], a:'Nexus OS follows capabilities over trust: apps receive only declared capabilities. Shell↔Core uses token/origin checks; Core↔Bridge uses peer credentials and audit; kernel enforces W^X, process isolation, and syscall filtering in the real design.'},
      {k:['roadmap','phase','plan'], a:'Roadmap: Phase 1 Shell becomes client, Phase 2 Core foundation, Phase 3 Kernel foundations, Phase 4 Service expansion, Phase 5 Product and monetization. This demo represents the vision safely.'},
      {k:['service','studio','media','terminal','game','assistant'], a:'Planned services include Nexus Studio, Nexus Media, Nexus Terminal, Nexus Games, and Nexus Assistant — all built on the same OS contract with health, events, and capability sets.'},
      {k:['hello','hi','hey'], a:'Hello! I can explain Nexus OS vision, architecture, security model, roadmap, or services.'},
    ];
    function answer(q){
      const s=q.toLowerCase();
      let best=null,score=0;
      for(const item of KB){ let sc=0; for(const kw of item.k) if(s.includes(kw)) sc++; if(sc>score){score=sc;best=item;} }
      return score>0 ? best.a : 'I can answer Nexus OS demo questions about shell, core, kernel, security, roadmap, or services. This is a safe local knowledge demo.';
    }
    function send(){
      const q=inp.value.trim(); if(!q) return; inp.value=''; add(q,'user');
      setTimeout(()=>add(answer(q),'ai'), 250);
    }
    body.querySelector('#chat-send').addEventListener('click', send);
    inp.addEventListener('keydown', e=>{ if(e.key==='Enter') send(); });
  }

  function renderTaskManager(body) {
    function rows(){
      const list = [...wins.values()].map(w=>({name:w.app.name, state:w.min?'minimized':'running', mem: (20+Math.floor(Math.random()*60))+' MB'}));
      if(!list.length) return '<div class="muted" style="padding:.5rem">No apps running.</div>';
      return `<div class="tm-row tm-head"><span>App</span><span>State</span><span>Memory</span></div>` + list.map(r=>`<div class="tm-row"><span>${esc(r.name)}</span><span class="kv">${esc(r.state)}</span><span class="kv">${r.mem}</span></div>`).join('');
    }
    body.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem"><div class="h1" style="margin:0;font-size:1.1rem">Task Manager</div><button class="btn-sm" id="tm-ref">Refresh</button></div><div id="tm-body">${rows()}</div><p class="muted" style="font-size:.75rem;margin-top:.75rem">Demo process view. Real Nexus OS would show Core/Kernel process data.</p>`;
    body.querySelector('#tm-ref').addEventListener('click', ()=>{ body.querySelector('#tm-body').innerHTML=rows(); });
  }

  function renderBrowser(body) {
    body.innerHTML = `<div class="browser-bar"><input class="input" id="br-url" value="nexus://home" aria-label="Address"><button class="btn-sm" id="br-go">Go</button></div><div class="browser-view" id="br-view"></div><p class="muted" style="font-size:.75rem;margin-top:.6rem">Safe demo browser. Only internal nexus:// pages are rendered.</p>`;
    const view=body.querySelector('#br-view'); const url=body.querySelector('#br-url');
    const pages={
      'nexus://home': `<h3 style="margin-bottom:.5rem">Nexus Home</h3><p class="p">Welcome to the Nexus OS safe demo browser.</p><div class="list"><div class="list-item"><span>nexus://architecture</span><span class="kv">open</span></div><div class="list-item"><span>nexus://services</span><span class="kv">open</span></div><div class="list-item"><span>nexus://security</span><span class="kv">open</span></div></div>`,
      'nexus://architecture': `<h3>Architecture</h3><p class="p">Shell → Core → Kernel, connected by /api, /ws, and nxcall bridge.</p>`,
      'nexus://services': `<h3>Services</h3><p class="p">Studio, Media, Terminal, Games, Assistant — all capability-scoped.</p>`,
      'nexus://security': `<h3>Security</h3><p class="p">Capabilities over trust. No simulated security in real product. Audit, isolation, least privilege.</p>`,
    };
    function go(){ const u=url.value.trim().toLowerCase(); view.innerHTML = pages[u] || `<p class="muted">Blocked or unknown page in safe demo. Try nexus://home</p>`; }
    body.querySelector('#br-go').addEventListener('click', go);
    url.addEventListener('keydown', e=>{ if(e.key==='Enter') go(); });
    go();
  }

  function renderMedia(body) {
    body.innerHTML = `<div class="h1">Media</div><p class="p">Demo media center. In Nexus OS, this connects to Core catalog/stream services with signed URLs and resume.</p>
      <div class="grid2">
        <div class="card"><h4>Now Playing</h4><p>Ambient Focus — demo track</p><div style="margin-top:.6rem;height:6px;background:rgba(255,255,255,0.08);border-radius:999px"><div style="width:35%;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));border-radius:999px"></div></div></div>
        <div class="card"><h4>Library</h4><p>Cloud DVD · Audio presets · Podcasts · Recordings</p></div>
      </div><p class="muted" style="font-size:.75rem;margin-top:.75rem">Safe demo: no external streams loaded.</p>`;
  }

  // ---------- App Registry ----------
  const APPS = [
    { id:'about', name:'About Nexus', icon:'◈', desc:'Vision & architecture', w:720, h:520, render: renderAbout },
    { id:'intelligence', name:'Nexus Intelligence', icon:'✦', desc:'Local knowledge assistant', w:620, h:520, render: renderAssistant },
    { id:'terminal', name:'Terminal', icon:'▣', desc:'Safe simulated shell', w:720, h:460, render: renderTerminal },
    { id:'files', name:'Files', icon:'▤', desc:'Simulated VFS browser', w:680, h:460, render: renderFiles },
    { id:'notes', name:'Notes', icon:'✎', desc:'Local notes', w:560, h:420, render: renderNotes },
    { id:'calculator', name:'Calculator', icon:'=', desc:'Quick calculations', w:360, h:480, render: renderCalculator },
    { id:'browser', name:'Browser', icon:'◎', desc:'Safe nexus:// browser', w:760, h:520, render: renderBrowser },
    { id:'media', name:'Media', icon:'♫', desc:'Demo media center', w:680, h:460, render: renderMedia },
    { id:'game', name:'Memory Match', icon:'▦', desc:'Calm focus game', w:460, h:520, render: renderGame },
    { id:'tasks', name:'Task Manager', icon:'☰', desc:'Running apps', w:560, h:420, render: renderTaskManager },
    { id:'settings', name:'Settings', icon:'⚙', desc:'System preferences', w:560, h:440, render: renderSettings },
    { id:'architecture', name:'Architecture', icon:'⬡', desc:'Shell · Core · Kernel', w:760, h:520, render: renderArch },
    { id:'services', name:'Services', icon:'◉', desc:'Planned service map', w:720, h:500, render: renderServices },
  ];
  const appById = Object.fromEntries(APPS.map(a => [a.id, a]));

  // ---------- Window Manager ----------
  let zTop = 10;
  const wins = new Map(); // id -> {el, app, min, max}
  function focusWin(id) {
    const w = wins.get(id); if (!w) return;
    zTop++; w.el.style.zIndex = zTop;
    wins.forEach((v,k) => v.el.classList.toggle('focused', k===id));
    document.querySelectorAll('.task-btn').forEach(b => b.classList.toggle('active', b.dataset.id===id));
  }
  function closeWin(id) {
    const w = wins.get(id); if (!w) return;
    w.el.remove(); wins.delete(id);
    const tb = taskbarApps.querySelector(`[data-id="${id}"]`); if (tb) tb.remove();
  }
  function minimizeWin(id) {
    const w = wins.get(id); if (!w) return;
    w.min = !w.min; w.el.style.display = w.min ? 'none' : 'flex';
    if (!w.min) focusWin(id);
  }
  function maximizeWin(id) {
    const w = wins.get(id); if (!w) return;
    w.max = !w.max; w.el.classList.toggle('max', w.max);
    focusWin(id);
  }
  function openApp(appId) {
    const app = appById[appId]; if (!app) return;
    // single instance: focus if exists
    for (const [id,w] of wins) { if (w.app.id===appId) { w.min=false; w.el.style.display='flex'; focusWin(id); return; } }
    const id = uid();
    const el = document.createElement('section');
    el.className = 'win';
    const vw = window.innerWidth, vh = window.innerHeight - 60;
    const ww = Math.min(app.w, vw-24), wh = Math.min(app.h, vh-24);
    const offset = wins.size * 26;
    el.style.width = ww+'px'; el.style.height = wh+'px';
    el.style.left = Math.max(12, (vw-ww)/2 + offset) + 'px';
    el.style.top = Math.max(12, (vh-wh)/2 + offset*0.5) + 'px';
    el.style.zIndex = ++zTop;
    el.innerHTML = `
      <div class="win-head">
        <div class="win-title"><span>${app.icon}</span><span>${esc(app.name)}</span></div>
        <div class="win-controls">
          <button class="win-btn min" aria-label="Minimize">–</button>
          <button class="win-btn max" aria-label="Maximize">□</button>
          <button class="win-btn close" aria-label="Close">×</button>
        </div>
      </div>
      <div class="win-body"></div>`;
    windowsEl.appendChild(el);
    const body = el.querySelector('.win-body');
    app.render(body, { openApp, toast });
    wins.set(id, { el, app, min:false, max:false });

    el.addEventListener('mousedown', () => focusWin(id));
    el.querySelector('.close').addEventListener('click', (e) => { e.stopPropagation(); closeWin(id); });
    el.querySelector('.min').addEventListener('click', (e) => { e.stopPropagation(); minimizeWin(id); });
    el.querySelector('.max').addEventListener('click', (e) => { e.stopPropagation(); maximizeWin(id); });
    makeDraggable(el, el.querySelector('.win-head'), id);

    const tb = document.createElement('button');
    tb.className = 'task-btn active'; tb.dataset.id = id; tb.textContent = `${app.icon} ${app.name}`;
    tb.addEventListener('click', () => { const w=wins.get(id); if(!w) return; if(w.min||w.el.style.zIndex!=zTop){ w.min=false; w.el.style.display='flex'; focusWin(id);} else minimizeWin(id); });
    taskbarApps.appendChild(tb);
    focusWin(id);
    startMenu.classList.add('hidden'); startBtn.classList.remove('active');
  }

  function makeDraggable(winEl, handle, id) {
    let sx=0,sy=0,sl=0,st=0,drag=false;
    handle.addEventListener('mousedown', (e) => {
      if (e.target.closest('.win-btn')) return;
      const w=wins.get(id); if(w?.max) return;
      drag=true; sx=e.clientX; sy=e.clientY;
      const r=winEl.getBoundingClientRect(); sl=r.left; st=r.top;
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if(!drag) return;
      const nl = Math.max(0, Math.min(window.innerWidth-120, sl + e.clientX-sx));
      const nt = Math.max(0, Math.min(window.innerHeight-100, st + e.clientY-sy));
      winEl.style.left = nl+'px'; winEl.style.top = nt+'px';
    });
    window.addEventListener('mouseup', () => drag=false);
  }

  // ---------- App Renderers ----------
  function renderAbout(body) {
    body.innerHTML = `
      <div class="h1">Nexus OS</div>
      <p class="p">A safe interactive emulation showcasing the Nexus OS vision: <strong>one graphical shell</strong>, <strong>one core service layer</strong>, and <strong>one real kernel</strong> — unified into a coherent, local-first system.</p>
      <div class="grid2">
        <div class="card"><h4>Shell</h4><p>Windows, compositor, taskbar, start menu, notifications, and app registry. Runs in browser today, native later.</p></div>
        <div class="card"><h4>Core</h4><p>Auth, workspace state, files, PTY, media, audio, games, assistant — one documented API gateway.</p></div>
        <div class="card"><h4>Kernel</h4><p>Boot, memory, processes, scheduler, syscalls, VFS, drivers, and framebuffer bridge to the shell.</p></div>
        <div class="card"><h4>Principle</h4><p>Real over simulated. Capabilities over trust. Local-first. Simple, auditable, and expandable.</p></div>
      </div>
      <p class="p muted" style="margin-top:1rem;font-size:.8rem">This page is a <strong>visual emulation demo</strong> for collaborators and clients. It does not expose kernel internals, real shell access, or exploitable services.</p>`;
  }

  function renderArch(body) {
    body.innerHTML = `
      <div class="h1">Architecture</div>
      <p class="p">Three planes, one system. The Shell is usable today; Core owns state; Kernel grows behind a stable bridge.</p>
      <div class="list">
        <div class="card"><h4>Plane 1 — Nexus Shell</h4><p>Compositor → Window manager → App registry → Apps. Keyboard/mouse/touch input. <span class="kv">[web/native client]</span></p></div>
        <div class="card"><h4>Plane 2 — Nexus Core</h4><p>Gateway /api + /ws. Auth, sessions, workspace, files, PTY, media, audio, games, assistant, notifications. <span class="kv">[service layer]</span></p></div>
        <div class="card"><h4>Plane 3 — Nyx Kernel</h4><p>Boot, GDT/IDT, PMM/VMM, processes, scheduler, syscalls, VFS, IPC, drivers, framebuffer/input bridge. <span class="kv">[hard kernel]</span></p></div>
      </div>
      <div class="card" style="margin-top:.75rem"><h4>Key Flow</h4><p class="mono" style="font-size:.76rem;color:#cfe0f5;line-height:1.8">User action → Shell registry/capability check → Core /api or /ws → Bridge nxcall → Kernel service → event back to Shell</p></div>`;
  }

  function renderServices(body) {
    body.innerHTML = `
      <div class="h1">Service Map</div>
      <p class="p">Planned services built on the same OS contract. Only safe, product-facing capabilities are shown in this demo.</p>
      <div class="grid2">
        <div class="card"><h4>Nexus Studio</h4><p>3D/audio/interactive experiences for clients.</p></div>
        <div class="card"><h4>Nexus Media</h4><p>Catalog, signed streams, playback progress.</p></div>
        <div class="card"><h4>Nexus Terminal</h4><p>Managed PTY workspace with audit and policy.</p></div>
        <div class="card"><h4>Nexus Games</h4><p>Saves, leaderboards, telemetry, events.</p></div>
        <div class="card"><h4>Nexus Assistant</h4><p>Local-first retrieval, optional model proxy.</p></div>
        <div class="card"><h4>Nexus Files</h4><p>Capability-scoped VFS, previews, sync.</p></div>
      </div>`;
  }

  function renderTerminal(body) {
    body.innerHTML = `
      <div class="term">
        <div class="term-out" id="term-out"></div>
        <div class="term-row"><span class="term-ps">nexus@demo:~$</span><input class="term-in" id="term-in" autocomplete="off" spellcheck="false" aria-label="Terminal input"></div>
      </div>`;
    const out = body.querySelector('#term-out');
    const inp = body.querySelector('#term-in');
    const print = (text, cls='') => { const d=document.createElement('div'); if(cls) d.className=cls; d.textContent=text; out.appendChild(d); out.scrollTop=out.scrollHeight; };
    const printHtml = (html) => { const d=document.createElement('div'); d.innerHTML=html; out.appendChild(d); out.scrollTop=out.scrollHeight; };
    print('Nexus OS emulation terminal (safe demo)', 'dim');
    print('Type "help" for available commands. No real system commands are executed.', 'dim');
    const cmds = {
      help() { print('Commands: help, about, uname, date, whoami, ls, cat <file>, ps, clear, apps, open <app>, echo <text>'); },
      about() { print('Nexus OS — unified Shell/Core/Kernel vision. This is a safe front-end emulation.'); },
      uname() { print('NexusOS 0.1.0-emulation x86_64 (browser)'); },
      date() { print(new Date().toString()); },
      whoami() { print('demo-user'); },
      ls() { print('Desktop  Documents  Notes  Media  system.log  roadmap.md'); },
      ps() { print('PID  NAME            STATE\n1    init            running\n2    nexus-core      running\n3    nx-bridge       emulated\n7    nexus-shell     running'); },
      clear() { out.innerHTML=''; },
      apps() { print(APPS.map(a=>`${a.id.padEnd(12)} ${a.name}`).join('\n')); },
      echo(args) { print(args.join(' ')); },
      cat(args) {
        const f = (args[0]||'').toLower();
        const files = {
          'system.log':'[OK] boot complete\n[OK] workspace loaded\n[OK] notification bus ready\n[INFO] emulation mode: no real kernel calls',
          'roadmap.md':'# Nexus OS\n- Phase 1: Shell client\n- Phase 2: Core services\n- Phase 3: Kernel foundations\n- Phase 4: Service expansion',
          'readme':'Nexus OS demo. Safe emulation only.'
        };
        if (files[f]) print(files[f]); else print(`cat: ${args[0]||''}: no such file in demo`, 'err');
      },
      open(args) {
        const id = (args[0]||'').toLower();
        if (appById[id]) { openApp(id); print(`Opened ${id}.`); }
        else print(`open: unknown app "${args[0]||''}"`, 'err');
      }
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const raw = inp.value; inp.value = '';
      printHtml(`<span class="cmd">nexus@demo:~$</span> ${esc(raw)}`);
      const parts = raw.trim().split(/\s+/).filter(Boolean);
      const cmd = (parts[0]||'').toLowerCase();
      const args = parts.slice(1);
      if (!cmd) return;
      if (cmds[cmd]) cmds[cmd](args);
      else print(`${cmd}: command not available in safe demo`, 'err');
    });
    setTimeout(() => inp.focus(), 50);
  }

  function renderFiles(body) {
    const fs = {
      '/': [{n:'Desktop',t:'dir'},{n:'Documents',t:'dir'},{n:'Media',t:'dir'},{n:'system.log',t:'file',s:'2 KB'},{n:'roadmap.md',t:'file',s:'1 KB'}],
      '/Desktop': [{n:'About Nexus.url',t:'file',s:'1 KB'},{n:'demo.txt',t:'file',s:'1 KB'}],
      '/Documents': [{n:'SPEC',t:'dir'},{n:'notes.md',t:'file',s:'3 KB'}],
      '/Documents/SPEC': [{n:'00-vision.md',t:'file',s:'4 KB'},{n:'01-architecture.md',t:'file',s:'6 KB'},{n:'03-kernel.md',t:'file',s:'8 KB'}],
      '/Media': [{n:'wallpapers',t:'dir'},{n:'audio',t:'dir'}],
      '/Media/wallpapers': [{n:'aurora.proc',t:'file',s:'—'},{n:'grid.proc',t:'file',s:'—'}],
      '/Media/audio': [{n:'demo.wav',t:'file',s:'—'}],
    };
    let cwd = '/';
    body.innerHTML = `<div class="fm"><div class="fm-bar"><button class="btn-sm" id="fm-up">Up</button><div class="fm-path" id="fm-path"></div></div><div class="fm-list" id="fm-list"></div><div class="muted" style="font-size:.75rem">Simulated VFS for demo. No real filesystem access.</div></div>`;
    const pathEl = body.querySelector('#fm-path');
    const listEl = body.querySelector('#fm-list');
    function render() {
      pathEl.textContent = cwd;
      const items = fs[cwd] || [];
      listEl.innerHTML = items.map(it => `<div class="fm-item" data-n="${esc(it.n)}" data-t="${it.t}"><span>${it.t==='dir'?'📁':'📄'}</span><span>${esc(it.n)}</span><span class="sz">${esc(it.s||'')}</span></div>`).join('') || '<div class="muted">Empty folder</div>';
      listEl.querySelectorAll('.fm-item').forEach(el => el.addEventListener('click', () => {
        const n = el.dataset.n, t = el.dataset.t;
        if (t==='dir') { cwd = cwd === '/' ? '/'+n : cwd+'/'+n; render(); }
        else toast(`Preview: ${n} (simulated)`);
      }));
    }
    body.querySelector('#fm-up').addEventListener('click', () => {
      if (cwd === '/') return;
      const parts = cwd.split('/').filter(Boolean); parts.pop();
      cwd = '/' + parts.join('/'); if (cwd==='//') cwd='/'; render();
    });
    render();
  }

  function renderNotes(body) {
    const key = 'nexus-demo-notes';
    const saved = localStorage.getItem(key) || '# Nexus OS Notes\n\n- Build a coherent shell/core/kernel story\n- Keep demos safe and honest\n- Attract collaborators with clear architecture\n';
    body.innerHTML = `<div class="notes"><div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem"><div class="muted" style="font-size:.78rem">Local demo notes</div><button class="btn-sm" id="notes-save">Save</button></div><textarea class="notes-area" id="notes-area" spellcheck="false"></textarea></div>`;
    const area = body.querySelector('#notes-area');
    area.value = saved;
    body.querySelector('#notes-save').addEventListener('click', () => { localStorage.setItem(key, area.value); toast('Notes saved locally'); });
  }

  function renderSettings(body) {
    body.innerHTML = `
      <div class="settings">
        <div class="setting-row"><div><div class="label">Performance mode</div><div class="hint">Reduce wallpaper effects</div></div><button class="toggle" id="set-perf" aria-label="Performance mode"></button></div>
        <div class="setting-row"><div><div class="label">Notifications</div><div class="hint">Show demo toasts</div></div><button class="toggle on" id="set-notif" aria-label="Notifications"></button></div>
        <div class="setting-row"><div><div class="label">About this demo</div><div class="hint">Safe visual emulation. No real kernel/shell access.</div></div><span class="kv">v0.1</span></div>
        <div class="card"><h4>System</h4><p>Nexus OS Emulation Demo<br>Shell: browser client<br>Core: simulated<br>Kernel: concept visualization<br><br>Built to present the Nexus OS vision to collaborators and clients.</p></div>
      </div>`;
    const perf = body.querySelector('#set-perf');
    const notif = body.querySelector('#set-notif');
    let perfOn = false, notifOn = true;
    perf.addEventListener('click', () => { perfOn=!perfOn; perf.classList.toggle('on', perfOn); document.body.classList.toggle('perf', perfOn); toast(perfOn?'Performance mode on':'Performance mode off'); });
    notif.addEventListener('click', () => { notifOn=!notifOn; notif.classList.toggle('on', notifOn); toast(notifOn?'Notifications enabled':'Notifications disabled'); });
  }

  // ---------- Desktop init ----------
  function initDesktop() {
    resizeWallpaper(); requestAnimationFrame(drawWallpaper);

    // icons
    function renderIcons() {
      iconsEl.innerHTML = APPS.map(a => `<button class="desk-icon" data-app="${a.id}"><span class="ico">${a.icon}</span><span class="lbl">${esc(a.name)}</span></button>`).join('');
      iconsEl.querySelectorAll('.desk-icon').forEach(btn => {
        const id = btn.dataset.app;
        btn.addEventListener('dblclick', () => openApp(id));
        btn.addEventListener('click', () => { if (window.matchMedia('(max-width:700px)').matches) openApp(id); });
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault(); e.stopPropagation();
          const app = appById[id];
          showCtx(e.clientX, e.clientY, [
            { label: 'Open', act:'open', fn: () => openApp(id) },
            { label: 'Open in new window (demo)', act:'new', fn: () => { openApp(id); pushNotif(`${app.name} focused`); } },
            { sep:true },
            { label: 'App info', act:'info', fn: () => pushNotif(`${app.name}: ${app.desc}`) },
          ]);
        });
      });
    }
    renderIcons();

    // desktop context menu
    desktop.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.win') || e.target.closest('.taskbar') || e.target.closest('.start-menu') || e.target.closest('.panel') || e.target.closest('.ctx-menu')) return;
      e.preventDefault();
      showCtx(e.clientX, e.clientY, [
        { label: 'Refresh desktop', act:'refresh', fn: () => { renderIcons(); pushNotif('Desktop refreshed'); } },
        { label: 'Change wallpaper mood', act:'wall', fn: () => { document.body.classList.toggle('perf'); pushNotif(document.body.classList.contains('perf')?'Performance wallpaper mode':'Dynamic wallpaper mode'); } },
        { sep:true },
        { label: 'Open Terminal', act:'term', fn: () => openApp('terminal') },
        { label: 'Open Files', act:'files', fn: () => openApp('files') },
        { label: 'Open Settings', act:'set', fn: () => openApp('settings') },
        { sep:true },
        { label: 'About Nexus OS', act:'about', fn: () => openApp('about') },
      ]);
    });

    // start menu
    function renderStart(filter='') {
      const q = filter.toLowerCase();
      const list = APPS.filter(a => !q || a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q));
      startApps.innerHTML = list.map(a => `<button class="start-app" data-app="${a.id}"><span class="ico">${a.icon}</span><div><div class="name">${esc(a.name)}</div><div class="desc">${esc(a.desc)}</div></div></button>`).join('');
      startApps.querySelectorAll('.start-app').forEach(b => b.addEventListener('click', () => openApp(b.dataset.app)));
    }
    renderStart();
    startBtn.addEventListener('click', (e) => { e.stopPropagation(); startMenu.classList.toggle('hidden'); startBtn.classList.toggle('active'); startSearch.value=''; renderStart(); startSearch.focus(); });
    startSearch.addEventListener('input', () => renderStart(startSearch.value));
    document.addEventListener('click', (e) => {
      if (!startMenu.contains(e.target) && e.target !== startBtn) { startMenu.classList.add('hidden'); startBtn.classList.remove('active'); }
      if (!notifPanel.contains(e.target) && e.target !== notifBtn) notifPanel.classList.add('hidden');
      if (!calPanel.contains(e.target) && e.target !== trayClock) calPanel.classList.add('hidden');
    });
    $('lock-btn').addEventListener('click', () => { startMenu.classList.add('hidden'); pushNotif('Screen lock (demo) — session preserved'); });

    // clock
    function tick() { const d=new Date(); trayClock.textContent = d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }
    tick(); setInterval(tick, 10000);

    // keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') { e.preventDefault(); startMenu.classList.remove('hidden'); startBtn.classList.add('active'); startSearch.focus(); }
      if (e.key === 'Escape') { hideCtx(); startMenu.classList.add('hidden'); startBtn.classList.remove('active'); notifPanel.classList.add('hidden'); calPanel.classList.add('hidden'); }
    });

    pushNotif('Welcome to Nexus OS emulation. Right-click desktop for quick actions.');
    openApp('about');
  }
})();
