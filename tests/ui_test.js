// 화면 테스트: node tests/ui_test.js [다른 public 폴더] (playwright 필요, 인터넷은 쓰지 않아요)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const ROOT=path.resolve(process.argv[2]||path.join(__dirname,'../android/assets/public'));
const MT={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'doodle-test-'));
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});
  // 안쪽 함수까지 부르려고 시험할 때만 통로(__t)를 넣어요. 화면 배치 시험은 원본(CSP 포함) 그대로 열어요
  if(/\?t$/.test(q.url))return r.end(fs.readFileSync(f,'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'').replace('async function restoreStage2(st){','window.__t=c=>eval(c);\n$&'));
  fs.createReadStream(f).pipe(r)});
let bad=0,n=0;const ok=(name,v,more='')=>{console.log((v?'✅ ':'❌ ')+name+(v||!more?'':' — '+more));if(!v)bad++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function open(o={}){
  const ctx=await chromium.launchPersistentContext(o.profile||path.join(tmp,'p'+(++n)),{viewport:{width:o.w||360,height:o.h||740},hasTouch:true,isMobile:true,locale:'ko-KR',permissions:['microphone'],
    args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  const page=ctx.pages()[0]||await ctx.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,160))});
  page.setDefaultTimeout(6000);if(o.init)await page.addInitScript(o.init);
  await page.goto('http://localhost:'+srv.address().port+'/'+(o.raw?'':'?t'));await wait(1200);
  if(!o.raw){const ev=page.evaluate.bind(page);page.evaluate=(fn,a)=>ev(([c,x])=>window.__t('('+c+')')(x),[String(fn),a])}
  return{page,ctx,errs}}
const tab=(p,t)=>p.click(`.tabbar [data-tab="${t}"]`);
async function touch(ctx,page,seq){const c=page.cdp||(page.cdp=await ctx.newCDPSession(page));for(const [type,pts] of seq){await c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id:id||0}))});await wait(20)}}
const friend=(p,name)=>p.evaluate(nm=>{const c=document.createElement('canvas');c.width=120;c.height=150;const g=c.getContext('2d');g.fillStyle='#e33';g.beginPath();g.arc(60,75,55,0,7);g.fill();
  const f=addChar(c,'dance',nm,{});storeFriend(f);return f.boxId},name);
const T={
 async 대본(){const profile=path.join(tmp,'script');let {page,ctx}=await open({profile});
  for(const x of ['가나','다라','마바']){await friend(page,x);await wait(5)}
  await tab(page,'play');for(let i=0;i<3;i++)await page.click('#addLine');
  const who=()=>page.$$eval('#lines select',l=>l.map(s=>s.selectedOptions[0].textContent));
  await page.$$eval('#lines input[type=text]',l=>l.forEach((t,i)=>{t.value='말'+i;t.dispatchEvent(new Event('input'))}));
  await page.$$eval('#lines select',l=>l.length);const before=await who();
  // 한 명이 빠져도 주인이 그대로
  await page.evaluate(()=>{const c=chars.find(c=>c.name==='가나');sel=c;chars.splice(chars.indexOf(c),1);select(chars[0]);renderLines()});
  const mid=await who();ok('친구가 빠져도 대사 주인이 안 바뀜',before.every((b,i)=>mid[i].startsWith(b)),before+' → '+mid);
  await page.evaluate(async()=>{chars.length=0;select(null);renderLines();saveStage(true);await new Promise(r=>setTimeout(r,500))}).catch(()=>{});
  await ctx.close();({page,ctx}=await open({profile}));
  ok('친구를 모두 빼고 다시 켜도 대사가 남음',await page.evaluate(()=>script.length)===3,String(await page.evaluate(()=>script.length)));
  await page.evaluate(()=>{const it=loadBox().find(i=>i.name==='가나');const c=document.createElement('canvas');c.width=c.height=80;c.getContext('2d').fillRect(0,0,80,80);addChar(c,null,it.name,{boxId:it.id})});
  await tab(page,'play');const after=await who();ok('다시 부르면 대사가 이어짐',after[before.indexOf('가나')]==='가나',String(after));await ctx.close()},
 async 예전저장본(){const {page,ctx,errs}=await open();const boxId=await friend(page,'옛친구');
  const r=await page.evaluate(async()=>{const st={v:1,scene:'sea',sel:0,chars:[{img:chars[0].thumb,name:'옛1',motion:'dance'},{img:chars[0].thumb,name:'옛2',motion:'walk'}],script:[{who:1,text:'안녕',voice:null},{type:'scene',scene:'snow'},{who:0,text:'응'}]};
    chars.length=0;await restoreStage2(st);renderLines();return[chars.map(c=>c.name).join(),script.length,[...document.querySelectorAll('#lines select')].map(s=>s.selectedOptions[0].textContent).join()]});
  ok('예전 저장본의 대사 주인을 그대로 읽음',r[0]==='옛1,옛2'&&r[1]===3&&r[2].includes('옛2')&&r[2].includes('옛1'),r.join(' | '));ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 목소리연극(){const {page,ctx,errs}=await open();await friend(page,'목소리');await tab(page,'play');
  if(await page.$('#sayRow .say')){await page.click('#sayRow .say');await wait(1200);await page.click('#sayRow .say');await wait(900)}
  else{await page.click('#addLine');await page.click('#lines .mic');await wait(1200);await page.click('#lines .mic');await wait(900)}
  ok('말만 해도 대사 한 줄',await page.evaluate(()=>script.length===1&&!!script[0].voice&&!script[0].text));
  ok('목소리만 있어도 연극이 시작됨',await page.evaluate(async()=>{showTab('stage');startPlay();await new Promise(r=>setTimeout(r,1200));const p=playing;let i=playIdx;stopPlay();return p&&i===0}));
  const rec=await page.evaluate(async()=>{saveStage(true);await new Promise(r=>setTimeout(r,300));return !!JSON.parse(kvMem['doodle-stage-v1']).script[0].voice});ok('녹음이 바로 저장됨',rec);
  await page.evaluate(()=>{showTab('friends')});await wait(100);await page.evaluate(()=>{toast.textContent='확인용 알림'});await wait(200);
  ok('다른 탭에서도 알림이 보임',await page.evaluate(()=>{const f=document.getElementById('flash');return !!f&&!f.hidden&&f.textContent.includes('확인용')&&f.getBoundingClientRect().height>0}));
  ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 그리기배치(){for(const [w,h,fs_] of [[360,740,0],[320,640,0],[360,740,2],[390,844,0],[740,360,0],[640,320,0]]){const {page,ctx,errs}=await open({w,h,raw:true});if(fs_)await page.evaluate(()=>document.documentElement.setAttribute('data-fs','2'));
   await tab(page,'draw');await wait(300);
   const r=await page.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),W=q('#wake'),tb=q('#tabbar'),v=q('.ver'),p=q('#pad'),pens=q('#pens'),hit=e=>{const b=document.querySelector(e).getBoundingClientRect(),t=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return !!t&&!!t.closest(e)};
     return{wake:W.bottom<=tb.top+1&&W.top>=0&&hit('#wake'),ver:v.bottom<=tb.top+1&&W.bottom<=v.top+1,paper:Math.round(p.width),pens:pens.top>=0&&pens.bottom<=v.top+1,wide:document.documentElement.scrollWidth<=innerWidth,tools:q('#colors button').bottom<=q('.dact').top+1&&hit('#undo')&&hit('#pens button')&&hit('#colors button')}});
   ok(`그리기 ${w}x${h}${fs_?' 아주 크게':''}: 살아나라·버전·펜이 안 겹치고 한 화면`,r.wake&&r.ver&&r.pens&&r.wide&&r.tools,JSON.stringify(r));
   await page.click('#bigDraw');await wait(300);
   const b=await page.evaluate(()=>{const W=document.querySelector('#wake').getBoundingClientRect(),P=document.querySelector('#pad').getBoundingClientRect(),q=document.querySelector('#pens button').getBoundingClientRect();return{w:W.top>=0&&W.bottom<=innerHeight&&W.right<=innerWidth&&W.height>=44&&W.width>=100,pen:q.bottom<=innerHeight&&q.right<=innerWidth,p:P.width*P.height>innerWidth*innerHeight*.3}});
   ok(`크게 그리기 ${w}x${h}`,b.w&&b.pen&&b.p&&!errs.length,JSON.stringify(b)+errs.join());await ctx.close()}},
 async 색칠통(){const {page,ctx,errs}=await open();await tab(page,'draw');await page.evaluate(()=>[...document.querySelectorAll('#pens button')].find(b=>/색칠통/.test(b.textContent+b.getAttribute('aria-label'))).click());
  const b=await page.evaluate(()=>{document.querySelector('#pad').scrollIntoView({block:'center'});const r=document.querySelector('#pad').getBoundingClientRect();return[r.x,r.y,r.width,r.height]}),x=b[0]+b[2]/2,y=b[1]+b[3]/2,ink=()=>page.evaluate(()=>{const d=px.getImageData(0,0,1000,900).data;let k=0;for(let i=3;i<d.length;i+=400)if(d[i])k++;return k});
  await touch(ctx,page,[['touchStart',[[x-30,y,0]]],['touchStart',[[x-30,y,0],[x+30,y,1]]],['touchMove',[[x-60,y,0],[x+60,y,1]]],['touchEnd',[[x-60,y,0]]],['touchEnd',[]]]);await wait(150);
  ok('색칠통으로 두 손가락 확대해도 안 칠해짐',await ink()===0);
  await page.evaluate(()=>{document.getElementById('zoomReset').click()});await touch(ctx,page,[['touchStart',[[x,y,0]]],['touchEnd',[]]]);await wait(200);ok('한 손가락이면 칠해짐',await ink()>0);
  await page.evaluate(()=>document.getElementById('undo').click());ok('되돌리기',await ink()===0);await page.evaluate(()=>document.getElementById('redo').click());ok('다시 하기',await ink()>0);ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 따라그리기(){const {page,ctx,errs}=await open();await page.evaluate(()=>traceStart(GUIDES[0]));for(let i=0;i<4;i++)await page.evaluate(()=>document.getElementById('traceSkip').click());
  ok('빈 종이는 완성이 아님',await page.evaluate(()=>TR.on&&!traceKind));
  await page.evaluate(()=>{snap();px.fillStyle='#e33';px.fillRect(300,300,300,300);commit();document.getElementById('undo').click()});
  ok('되돌려도 점선이 남음',await page.evaluate(()=>{const d=lnx.getImageData(0,0,1000,900).data;for(let i=3;i<d.length;i+=4)if(d[i])return true;return false}));
  await page.evaluate(()=>{snap();px.fillRect(300,300,300,300);commit()});for(let i=0;i<4;i++)await page.evaluate(()=>document.getElementById('traceSkip').click());ok('그리면 완성',await page.evaluate(()=>!TR.on&&traceKind==='egg'));ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 밑그림이름(){const {page,ctx}=await open();const r=await page.evaluate(async()=>{const k=[...SKETCH_KEYS].find(k=>sketchName(k)==='하마');if(!k)return['없음'];setSketch(k);showTab('draw');await new Promise(r=>setTimeout(r,400));snap();px.fillStyle='#4CB3E8';px.fillRect(300,300,400,300);commit();document.getElementById('wake').click();await new Promise(r=>setTimeout(r,400));return[chars[chars.length-1].name]});ok('하마를 색칠하면 이름이 하마',r[0]==='하마',r[0]);await ctx.close()},
 async 놀이시간(){const {page,ctx,errs}=await open();await friend(page,'졸려');
  await page.evaluate(()=>{usage.s=99999;saveUsage();restStart()});await wait(3000);
  await page.evaluate(()=>saveStage(true));const m=await page.evaluate(()=>JSON.parse(kvMem['doodle-stage-v1']).chars[0].motion);ok('쉬는 동안 잠이 저장되지 않음',m==='dance',m);
  await page.evaluate(()=>{usage.d='2020-1-1';localStorage.setItem(USE_KEY,JSON.stringify(usage))});await wait(4500);
  ok('날짜가 바뀌면 쉬는 화면이 풀림',await page.evaluate(()=>!restOn));ok('친구가 깨어남',await page.evaluate(()=>chars[0].motion==='dance'&&!chars[0].rest));ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 끌기(){const {page,ctx,errs}=await open();await friend(page,'끌기');await wait(300);const r=await page.evaluate(()=>{const c=chars[0],b=stage.getBoundingClientRect(),k=b.width/VW;return[b.x+c.x*k,b.y+(c.box.y0+c.box.y1)/2*k,c.x]});
  const x0=r[2],dx=r[0]>180?-80:80;await touch(ctx,page,[['touchStart',[[r[0],r[1],0]]],['touchMove',[[r[0]+dx/2,r[1]-20,0]]],['touchMove',[[r[0]+dx,r[1]-40,0]]]]);const mid=await page.evaluate(()=>[chars[0].x,chars[0].up||0]);await touch(ctx,page,[['touchEnd',[]]]);await wait(500);
  ok('끌면 따라 움직이고 놓으면 내려옴',Math.abs(mid[0]-x0)>60&&mid[1]>20&&await page.evaluate(()=>(chars[0].up||0)===0&&!chars[0].drag),x0+' → '+mid);ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 종이지우기(){const {page,ctx}=await open();const r=await page.evaluate(()=>{const mk=(shade,tone)=>{const c=document.createElement('canvas');c.width=1000;c.height=900;const g=c.getContext('2d');g.fillStyle=tone;g.fillRect(0,0,1000,900);
     if(shade){const q=g.createLinearGradient(0,0,1000,900);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.4)');g.fillStyle=q;g.fillRect(0,0,1000,900)}
     g.fillStyle='#E53A3A';g.fillRect(200,200,350,350);g.fillStyle='#FFD93D';g.fillRect(600,200,250,350);g.fillStyle='#222';g.fillRect(200,650,300,150);g.strokeStyle='#333';g.lineWidth=8;g.strokeRect(150,150,750,700);return c};
    return [[0,'#fdfdfb'],[1,'#f2ead8'],[1,'#ffffff']].map(([s,t])=>{const o=cutPaper(mk(s,t));if(!o)return[-1,-1,-1,-1];const d=o.getContext('2d').getImageData(0,0,1000,900).data,al=(x,y,w,h)=>{let k=0,m=0;for(let j=y;j<y+h;j+=7)for(let i=x;i<x+w;i+=7){m++;if(d[(j*1000+i)*4+3]>120)k++}return Math.round(k/m*100)};
      return[al(230,230,290,290),al(630,230,190,290),al(230,680,240,90),al(20,20,110,850)+al(920,20,60,850)+al(560,600,300,200)]})});
  r.forEach((x,i)=>ok('종이 지우기 '+(i+1)+': 칠한 면은 남고 종이는 지워짐',x[0]>90&&x[1]>90&&x[2]>90&&x[3]<8&&x[3]>=0,'빨강·노랑·검정·종이 '+x));await ctx.close()},
 async 백업(){const {page,ctx,errs}=await open();for(const x of ['하나','둘'])await friend(page,x),await wait(5);await wait(500);
  const info=()=>page.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('.sheet'));return h.shadowRoot.querySelector('.sheet').textContent});
  const inS=(sel)=>page.evaluate(s=>{const h=[...document.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('.sheet'));h.shadowRoot.querySelector(s).click()},sel);
  const good=await page.evaluate(()=>new Promise(res=>{APP_INFO.backup.save=(n,t)=>{res(t);return true};document.querySelector('.ver').click();setTimeout(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('.sheet'));h.shadowRoot.querySelector('[data-bk=save]').click()},300)}));
  const load=async t=>{const f=path.join(tmp,'b'+(++n)+'.json');fs.writeFileSync(f,t);const [fc]=await Promise.all([page.waitForEvent('filechooser'),inS('[data-bk=open]')]);await fc.setFiles(f);await wait(400);return info()};
  const g=JSON.parse(good),mut=f=>{const o=JSON.parse(good);f(o);return JSON.stringify(o)},K='doodle-data/kv',A='doodle-album/items';
  const bads={빈백업:mut(o=>{o.ls={};o.idb={[K]:[],[A]:[]}}),줄아님:mut(o=>{o.idb[K]={}}),행모양:mut(o=>{o.idb[K]=[1,2]}),깨진글:mut(o=>{o.idb[K].forEach(r=>{r[1]='{깨짐'})}),그림아님:mut(o=>{o.idb[A][0][1].img='<img src=x onerror=alert(1)>'}),꾸러미:JSON.stringify({repo:g.repo,pack:1,imgs:[],body:'"@@img:3@@"'}),잘림:good.slice(0,good.length/2|0)};
  for(const k in bads){const t=await load(bads[k]);ok('망가진 백업 막기: '+k,!t.includes('기록이 백업 내용으로 바뀌어요')&&/망가졌|아니에요/.test(t))}
  const t=await load(good);ok('좋은 백업은 확인 창에 개수가 보임',/상자 친구 2명/.test(t),t.slice(-300));
  await page.evaluate(()=>{kvPut('living-drawing-box-v1','[]')});await wait(200);await inS('[data-bk=apply]');await wait(3000);ok('불러오면 친구가 돌아옴',await page.evaluate(()=>loadBox().length)===2);
  // 불러오다 실패하면 원래대로
  await page.evaluate(()=>{const l=loadBox();l.push({id:7,img:l[0].img,name:'셋'});return kvPut('living-drawing-box-v1',JSON.stringify(l))});await page.evaluate(()=>document.querySelector('.ver').click());await wait(300);await load(good);
  await page.evaluate(()=>{const p=IDBObjectStore.prototype.put;window.__p=p;let one=true;IDBObjectStore.prototype.put=function(v,k){if(one&&this.name==='items'){one=false;throw new Error('꽉 참')}return p.call(this,v,k)}});
  await inS('[data-bk=apply]');await wait(1500);const ft=await info(),left=await page.evaluate(async()=>{IDBObjectStore.prototype.put=window.__p;await kvInit();return[loadBox().length,(await albAll()).length]});
  ok('불러오다 실패하면 원래 기록이 그대로',/원래 기록은 그대로/.test(ft)&&left[0]===3&&left[1]===2,left+' '+ft.slice(-120));
  await page.reload();await wait(1200);
  // 큰 백업: 같은 이미지가 여러 번 → 줄여서 저장하고 다시 열림
  await page.evaluate(async()=>{const im='data:image/png;base64,'+'iVBORw0KGgo'.repeat(500000);const l=loadBox();for(let i=0;i<10;i++)l.push({id:1e6+i,img:im,name:'큰'+i});await kvPut('living-drawing-box-v1',JSON.stringify(l))});
  const big=await page.evaluate(()=>new Promise(res=>{APP_INFO.backup.save=(n,t)=>{res(t);return true};document.querySelector('.ver').click();setTimeout(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.shadowRoot&&e.shadowRoot.querySelector('.sheet'));h.shadowRoot.querySelector('[data-bk=save]').click()},300)}));
  const bt=await load(big);ok('55MB 백업이 줄어서 저장되고 다시 열림',big.length<20e6&&/상자 친구 13명/.test(bt),(big.length/1e6|0)+'MB '+bt.slice(-200));
  ok('오류 0',!errs.length,errs.join());await ctx.close()},
 async 창초점(){const {page,ctx}=await open();ok('창이 막히는 곳(#app) 밖에 있음',await page.evaluate(()=>![...document.querySelectorAll('.shot')].some(b=>b.closest('#app,#tabbar'))));
  await page.evaluate(()=>{document.getElementById('dexBox').hidden=false});await wait(100);ok('창이 열리면 뒤쪽은 안 눌림',await page.evaluate(()=>document.getElementById('app').inert));await page.keyboard.press('Escape');await wait(100);ok('Esc로 닫히고 다시 눌림',await page.evaluate(()=>document.getElementById('dexBox').hidden&&!document.getElementById('app').inert));await ctx.close()},
 async 백업알림(){const {page,ctx}=await open();await friend(page,'알림');await wait(500);await page.reload();await wait(3800);
  ok('친구가 있으면 백업 알림이 뜸',await page.evaluate(()=>[...document.querySelectorAll('body>div')].some(e=>e.shadowRoot&&e.shadowRoot.querySelector('.b'))));await ctx.close();
  const b=await open();await wait(2600);ok('처음에는 안 뜸',await b.page.evaluate(()=>![...document.querySelectorAll('body>div')].some(e=>e.shadowRoot&&e.shadowRoot.querySelector('.b'))));await b.ctx.close()},
 async 소품과알(){const {page,ctx,errs}=await open();await wait(900);
  ok('소품 그림 4개가 불러와짐',await page.evaluate(()=>['crown','party','bow','flower'].every(k=>PROP_IMG[k].complete&&PROP_IMG[k].naturalWidth>0)));
  ok('알 밑그림에 선이 있음',await page.evaluate(()=>{loadEgg();const d=lnx.getImageData(0,0,PW,PH).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>120)n++;return sketchKey==='hatch'&&n>5000}));
  await friend(page,'가');await page.evaluate(()=>{for(let i=0;i<3;i++)localStorage.setItem('zz'+i,'x'.repeat(900))});await wait(2600);await tab(page,'draw');await wait(300);
  ok('백업 알림이 위쪽 버튼을 안 가림',await page.evaluate(()=>{const h=[...document.querySelectorAll('body>div')].find(d=>d.shadowRoot&&d.shadowRoot.querySelector('.b'));return !!h&&h.shadowRoot.querySelector('.b').getBoundingClientRect().bottom<=$('eggBtn').getBoundingClientRect().top}));
  ok('오류 0',!errs.length,errs.join());await ctx.close()},
};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const only=process.env.ONLY&&process.env.ONLY.split(',');
  for(const k in T){if(only&&!only.includes(k))continue;console.log('— '+k);try{await T[k]()}catch(e){ok(k+' 끝까지 실행',false,String(e.message).split('\n').slice(0,2).join(' '))}}
  srv.close();try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){}console.log(bad?'❌ '+bad+'개 실패':'✅ 모두 통과');process.exit(bad?1:0)})();
