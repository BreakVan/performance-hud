(() => {
  'use strict';
  if (globalThis.stopPerformanceHud) return globalThis.stopPerformanceHud();

  const language = (globalThis.chrome?.i18n?.getUILanguage?.() || navigator.language).slice(0,2);
  const words = {
    en: ['Page load','First byte','First paint (FCP)','Resources','Reported transfer','Long tasks','Longest task','Move to next corner','Compact view','Close','ms','Frame rate over 30 seconds'],
    ru: ['Загрузка','Первый байт','Отрисовка (FCP)','Ресурсы','Учтённый трафик','Долгие задачи','Макс. задача','Сменить угол','Свернуть','Закрыть','мс','Частота кадров за 30 секунд'],
    be: ['Загрузка','Першы байт','Адлюстраванне (FCP)','Рэсурсы','Улічаны трафік','Доўгія задачы','Найдаўжэйшая','Змяніць кут','Згарнуць','Закрыць','мс','Частата кадраў за 30 секунд']
  };
  const labels = words[language] || words.en;
  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;position:fixed!important;z-index:2147483647!important;display:block!important;color-scheme:dark!important';
  const root = host.attachShadow({mode:'closed'});
  const css = new CSSStyleSheet();
  css.replaceSync(`
    section{font:13px/1.45 "Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#f5f7ff;
      width:min(268px,92vw);max-height:92vh;overflow:auto;background:#111626f7;border:1px solid #ffffff24;
      box-shadow:0 12px 35px #06102644;border-radius:17px;box-sizing:border-box;padding:14px 16px}
    header,article,footer,div{display:flex;align-items:center}
    header{gap:4px} strong{font-size:14px;margin-right:auto;letter-spacing:-.3px}
    i{background:#5ff4c3;width:7px;height:7px;border-radius:50%;margin-right:5px}
    button{border:0;border-radius:7px;background:#ffffff0b;color:#cdd5e9;font:17px/26px "Segoe UI",sans-serif;width:26px;padding:0;cursor:pointer}
    button:hover{background:#ffffff25;color:white}
    article{margin:12px 0;gap:14px;color:#68f0cb}
    b{font-size:32px;line-height:1.1;letter-spacing:-1px}
    small{display:block;color:#aab8d2;font-size:10px;font-weight:600;letter-spacing:1.5px}
    canvas{flex:1;min-width:0;height:52px;width:144px}
    div{justify-content:space-between;color:#b9c3d9;padding:4px 0}
    output{color:#fff;font-weight:600}
    main,footer{border-top:1px solid #ffffff1a;padding-top:7px}
    footer{margin-top:7px;color:#b6a7ff;gap:7px;font-size:11px}
    .mini main,.mini footer,.mini canvas,.mini strong{display:none}
    .mini{display:flex;align-items:center;justify-content:space-between;width:min(218px,92vw);padding:8px 12px}
    .mini article{order:-1;margin:0}.mini b{font-size:21px}.mini small{display:inline;margin-left:4px}
  `);
  root.adoptedStyleSheets = [css];
  function add(parent, tag, text = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }
  const panel = add(root,'section');
  const header = add(panel,'header');
  add(header,'i');
  add(header,'strong','Performance HUD');
  function control(symbol,title,action) {
    const button = add(header,'button',symbol);
    button.title = title;
    button.setAttribute('aria-label',title);
    button.onclick = action;
    return button;
  }
  let corner = 0;
  function place() {
    for (const [side, on] of Object.entries({
      right:corner < 2, left:corner >= 2, top:corner === 0 || corner === 3, bottom:corner === 1 || corner === 2
    })) host.style.setProperty(side,on ? '3vmin' : 'auto','important');
  }
  place();
  control('⌖',labels[7],()=>{corner=(corner+1)%4;place()});
  const compact = control('−',labels[8],()=>{
    const mini = panel.classList.toggle('mini');
    compact.textContent = mini ? '+' : '−';
    compact.title = mini ? 'Performance HUD' : labels[8];
    compact.setAttribute('aria-label',compact.title);
  });
  control('×',labels[9],stop);
  const article = add(panel,'article');
  const rate = add(article,'span');
  const value = add(rate,'b','—');
  add(rate,'small','FPS');
  const graph = add(article,'canvas');
  graph.width = 300;
  graph.height = 104;
  graph.title = labels[11];
  const ctx = graph.getContext('2d');
  const main = add(panel,'main');
  const rows = labels.slice(0,7).map(label=>add(add(main,'div',label),'output','—'));
  add(panel,'footer','●   Navigation Timing  /  '+labels[10]);
  document.documentElement.append(host);

  const observers = [];
  const nav = performance.getEntriesByType('navigation')[0];
  let resources = 0, bytes = 0, tasks = 0, longest = 0;
  function observe(type,consume) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) return false;
    const observer = new PerformanceObserver(list=>list.getEntries().forEach(consume));
    observer.observe({type,buffered:true});
    observers.push(observer);
    return true;
  }
  const network = observe('resource',entry=>{
    resources++;
    bytes += entry.transferSize || 0;
  });
  const longTasks = observe('longtask',entry=>{
    tasks++;
    longest = Math.max(longest,entry.duration);
  });
  const ms = n => n > 0 ? Math.round(n)+' '+labels[10] : '—';
  function render() {
    const size = bytes + (nav?.transferSize || 0);
    const paint = performance.getEntriesByName('first-contentful-paint','paint')[0];
    const metrics = [ms(nav?.loadEventEnd),ms(nav?.responseStart),ms(paint?.startTime),
      network ? resources : '—',network ? (size >= 1048576 ? (size/1048576).toFixed(2)+' MiB' : Math.round(size/1024)+' KiB') : '—',
      longTasks ? tasks : '—',ms(longest)];
    metrics.forEach((v,i)=>{if(rows[i].textContent!==String(v)) rows[i].textContent=v});
  }

  const samples = [];
  function plot(fps) {
    samples.push(fps);
    if (samples.length>30) samples.shift();
    value.textContent = fps;
    if (!ctx || panel.classList.contains('mini')) return;
    ctx.clearRect(0,0,300,104);
    const max = Math.max(60,...samples);
    for(let i=0;i<30;i++){
      const n = samples[samples.length-30+i];
      const h = Math.max(4,Math.round((n || 0)*96/max));
      ctx.fillStyle = n === undefined ? '#384258' : n < max/2 ? '#ffb779' : '#68f0cb';
      ctx.fillRect(i*10,102-h,7,h);
    }
  }
  let frame, start, frames;
  function tick(time) {
    if (!host.isConnected || (globalThis.chrome?.runtime && !chrome.runtime.id)) return stop();
    if (start === undefined) start=time;
    else frames++;
    if (time-start>=1000) {
      plot(Math.round(frames*1000/(time-start)));
      render();
      start=time;
      frames=0;
    }
    frame=requestAnimationFrame(tick);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    start=undefined;
    frames=0;
    if (!document.hidden) {
      value.textContent='—';
      render();
      frame=requestAnimationFrame(tick);
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    observers.forEach(o=>o.disconnect());
    document.removeEventListener('visibilitychange',visibility);
    host.remove();
    delete globalThis.stopPerformanceHud;
  }
  globalThis.stopPerformanceHud=stop;
  document.addEventListener('visibilitychange',visibility);
  visibility();
})();
