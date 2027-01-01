const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(__dirname+'/../extension/'+name,'utf8');

test('manifest and icon sizes',()=>{
  const manifest=JSON.parse(source('manifest.json'));
  assert.deepEqual(manifest.permissions,['activeTab','scripting']);
  for(const [size,file] of Object.entries(manifest.icons)){
    const png=fs.readFileSync(__dirname+'/../extension/'+file);
    assert.equal(png.readUInt32BE(16),+size);
    assert.equal(png.readUInt32BE(20),+size);
  }
});

test('toolbar injects only into the requested tab and handles restricted pages',async()=>{
  let click,request,badge;
  const chrome={action:{onClicked:{addListener:cb=>click=cb},setBadgeText:async b=>badge=b},
    scripting:{executeScript:async r=>request=r}};
  vm.runInNewContext(source('worker.js'),{chrome});
  await click({id:42});
  assert.equal(request.target.tabId,42);
  assert.equal(request.files[0],'hud.js');
  assert.equal(badge.text,'');
  chrome.scripting.executeScript=async()=>{throw Error('restricted')};
  await click({id:43});
  assert.equal(badge.text,'N/A');
});

function fixture(language='en',types=['resource','longtask']){
  let callback,root,visibility;
  const elements=[], observers={};
  function element(tag){
    const node={tag,style:{setProperty(k,v){this[k]=v}},isConnected:true,
      attachShadow(){root=this;return element('shadow')},append(){},setAttribute(){},
      classList:{toggle(){return this.mini=!this.mini},contains(){return this.mini}},
      getContext(){return null},remove(){this.isConnected=false}};
    elements.push(node);
    return node;
  }
  class Observer {
    static supportedEntryTypes=types;
    constructor(cb){this.cb=cb}
    observe({type}){this.type=type;observers[type]=entries=>this.cb({getEntries:()=>entries})}
    disconnect(){delete observers[this.type]}
  }
  const doc={documentElement:element('html'),createElement:element,
    addEventListener:(k,cb)=>visibility=cb,removeEventListener:()=>visibility=null};
  const context=vm.createContext({document:doc,navigator:{language},
    CSSStyleSheet:class{replaceSync(){}},PerformanceObserver:Observer,
    requestAnimationFrame:cb=>{callback=cb;return 1},cancelAnimationFrame:()=>callback=null,
    performance:{getEntriesByType:()=>[{loadEventEnd:302,responseStart:71,transferSize:1024}],
    getEntriesByName:()=>[{startTime:128}]}});
  const toggle=()=>vm.runInContext(source('hud.js'),context);
  toggle();
  return {toggle,root,observers,all:tag=>elements.filter(n=>n.tag===tag),
    tick:t=>callback(t),running:()=>!!callback,hidden:v=>{doc.hidden=v;visibility()}};
}

test('timer, network totals, longest task and refresh rate',()=>{
  const f=fixture();
  f.observers.resource([{transferSize:1024},{transferSize:0}]);
  f.observers.longtask([{duration:66},{duration:180}]);
  for(let i=0;i<=60;i++) f.tick(i*1000/60);
  assert.deepEqual(f.all('output').map(e=>e.textContent),['302 ms','71 ms','128 ms',2,'2 KiB',2,'180 ms']);
  assert.equal(f.all('b')[0].textContent,60);
  f.hidden(true);assert.ok(!f.running());
  f.hidden(false);f.tick(7000);f.tick(8000);
  assert.equal(f.all('b')[0].textContent,1);
});
test('compact mode, corner, close and reinjection',()=>{
  const f=fixture('ru');
  const [move,compact,close]=f.all('button');
  assert.equal(close.title,'Закрыть');
  compact.onclick();assert.equal(compact.textContent,'+');
  move.onclick();assert.equal(f.root.style.bottom,'3vmin');
  close.onclick();assert.ok(!f.running());assert.deepEqual(f.observers,{});
  f.toggle();assert.ok(f.running());
  f.toggle();assert.ok(!f.running());
});
test('missing browser metrics and Belarusian labels',()=>{
  const f=fixture('be',[]);
  assert.equal(f.all('button')[2].title,'Закрыць');
  assert.equal(f.all('output')[3].textContent,'—');
});
