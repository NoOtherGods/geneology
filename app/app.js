{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const year=d=>{const m=String(d?.date??d??'').match(/\b(\d{4})\b/);return m?+m[1]:null};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const KEY='family-tree-v1';
const EVID={documented:'A record supports this person',probable:'Likely, not yet proven',unproven:'Unproven, needs a record'};
let D,P,anc,mode='fan',depth=99,selected=null,view='tree',query='';

/* ---------- data ---------- */
function load(data){
  D={title:'Family Tree',people:[],places:{},docs:[],story:[],...data};
  P=new Map(D.people.map(p=>[p.id,p]));
  if(!P.has(D.root))D.root=D.people[0]?.id;
  walk();depth=innerWidth<600&&gens()>6?6:99; // names stay readable on a phone
  $('#title').textContent=D.title;$('#demo').hidden=!D.demo;
}
// Ancestors by slot: generation g, position i. A person may fill several slots (pedigree collapse).
function walk(){
  anc=[];let level=[[0,D.root,[]]],g=0;
  while(level.length&&g<30){
    const next=[];
    for(const [i,id,path] of level){const p=P.get(id);if(!p||path.includes(id))continue;
      anc.push({g,i,p});const t=[...path,id];
      if(p.father)next.push([i*2,p.father,t]);if(p.mother)next.push([i*2+1,p.mother,t]);}
    level=next.slice(0,20000);g++;
  }
  branch.map=new Map();for(const a of anc)if(!branch.map.has(a.p.id))branch.map.set(a.p.id,color(a.g,a.i));
}
const color=(g,i)=>g===0?'var(--hold)':g===1?(i?'var(--q2)':'var(--q0)'):`var(--q${Math.floor(i/2**(g-2))})`;
const branch=id=>branch.map.get(id)||'var(--hold)';
const span=p=>{const b=year(p.birth),d=year(p.death);return p.living?(b?'born '+b:'living'):b||d?`${b??'?'} to ${d??'?'}`:'dates unknown'};
const gens=()=>anc.length?Math.max(...anc.map(a=>a.g))+1:0;
const save=()=>store.set(KEY,D);

/* ---------- pan and zoom, shared by tree, map and documents ---------- */
function panzoom(el,v,draw,min,max){
  const pts=new Map();let moved=0,gap=0;
  const at=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  const zoom=(f,x,y)=>{const k=Math.min(max(),Math.max(min(),v.k*f));v.x=x-(x-v.x)*k/v.k;v.y=y-(y-v.y)*k/v.k;v.k=k;draw()};
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),...at(e))},{passive:false});
  el.addEventListener('pointerdown',e=>{pts.set(e.pointerId,at(e));if(pts.size===1)moved=0;gap=0});
  addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const n=at(e);pts.set(e.pointerId,n);
    if(pts.size===1){v.x+=n[0]-o[0];v.y+=n[1]-o[1];moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);draw()}
    else{const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(d/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=d;moved=99}});
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{pts.delete(e.pointerId);gap=0});
  el.addEventListener('click',e=>{if(moved>8){e.stopPropagation();e.preventDefault()}},true);
  return f=>zoom(f,el.clientWidth/2,el.clientHeight/2);
}

/* ---------- tree ---------- */
const fan=$('#fan'),tv={x:0,y:0,k:1};let tfit=1,labelK=0,frame=0;
const R=g=>g===0?0:g<=4?56+(g-1)*74:278+(g-4)*50;
const ang=(g,i)=>(-103+206*i/2**g)*Math.PI/180, pt=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)];
const arc=(g,i)=>{const a=ang(g,i),b=ang(g,i+1),r=R(g),q=R(g+1),l=b-a>Math.PI?1:0;
  return`M${pt(r,a)}A${r} ${r} 0 ${l} 1 ${pt(r,b)}L${pt(q,b)}A${q} ${q} 0 ${l} 0 ${pt(q,a)}Z`};
const op={documented:1,probable:.72,unproven:.42};
const cut=(s,n)=>s.length>n?s.slice(0,Math.max(1,n-1))+'…':s;
function labels(){
  const z=tv.k;labelK=z;let out='';
  for(const {g,i,p} of anc){if(!g||g>=depth)continue;
    const mid=(R(g)+R(g+1))/2,w=mid*(ang(g,i+1)-ang(g,i)),h=R(g+1)-R(g),a=(ang(g,i)+ang(g,i+1))/2,deg=a*180/Math.PI,[x,y]=pt(mid,a);
    const flat=w>h*1.3,size=Math.min(flat?19:15,flat?w/7:w*.72);if(size*z<8.5)continue;
    const n=Math.floor((flat?w*.9:h*.92)/(size*.46)),full=p.name,first=full.split(' ')[0];
    out+=`<text transform="translate(${x} ${y}) rotate(${flat?(Math.abs(deg)>90?deg+180:deg):deg<0?deg+90:deg-90})" font-size="${size}">${esc(full.length<=n?full:first.length<=n?first:cut(first,n))}</text>`;
  }
  $('#labels').innerHTML=out;
}
function moveTree(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
  $('#world')?.setAttribute('transform',`translate(${tv.x} ${tv.y}) scale(${tv.k})`);
  if(mode==='fan'&&$('#labels')&&(!labelK||tv.k/labelK>1.25||tv.k/labelK<.8))labels();
  const s=$('#tools .zoom span');if(s&&view==='tree')s.textContent=Math.round(tv.k/tfit*100)+'%'})}
function drawTree(){
  const root=P.get(D.root);if(!root){fan.innerHTML='';return}
  const shown=anc.filter(a=>a.g<depth);
  if(mode==='fan')fan.innerHTML=`<g id="world">${shown.filter(a=>a.g).map(a=>`<path d="${arc(a.g,a.i)}" data-id="${esc(a.p.id)}" class="${a.p.id===selected?'on':''}" fill="${color(a.g,a.i)}" fill-opacity="${op[a.p.evidence]??.72}" stroke-width="${a.g<6?1.5:.4}"/>`).join('')}
    <g class="node" data-id="${esc(root.id)}"><circle r="52" fill="var(--card)"/><text style="text-anchor:middle" font-size="17">${esc(cut(root.name.split(' ')[0],11))}</text></g><g id="labels"></g></g>`;
  else{ // pedigree: leaves stacked, parents centred
    const d=Math.min(depth,6),kids=new Map(shown.filter(a=>a.g<d).map(a=>[a.g+':'+a.i,a]));let row=0,out='',ln='';
    const place=(g,i)=>{const a=kids.get(g+':'+i);if(!a)return null;const f=place(g+1,i*2),m=place(g+1,i*2+1),has=[f,m].filter(v=>v!==null);
      const y=has.length?has.reduce((s,v)=>s+v,0)/has.length:row++*62,x=g*250;
      for(const v of has)ln+=`<path class="link" d="M${x+210} ${y}C${x+232} ${y} ${x+228} ${v} ${x+250} ${v}"/>`;
      out+=`<g class="node" data-id="${esc(a.p.id)}" transform="translate(${x} ${y-24})"><rect width="210" height="48" rx="10" fill="${color(g,i)}" fill-opacity="${op[a.p.evidence]??.72}"/><text x="12" y="17" font-size="16">${esc(cut(a.p.name,25))}</text><text x="12" y="35" font-size="13">${esc(span(a.p))}</text></g>`;return y};
    place(0,0);fan.innerHTML=`<g id="world">${ln}${out}</g>`;
  }
  labelK=0;
}
const pedY=()=>{const m=$(`#fan .node[data-id="${CSS.escape(D.root)}"]`)?.getAttribute('transform')?.match(/ (-?[\d.]+)\)/);return m?+m[1]+24:0};
function fitTree(){
  const w=fan.clientWidth,h=fan.clientHeight;if(!w)return;
  const b=$('#world')?.getBBox();if(!b||!b.width)return;
  const top=70,bot=innerWidth<861?130:80;
  tfit=tv.k=Math.min((w-24)/b.width,(h-top-bot)/b.height);
  if(mode==='ped'&&tv.k<.8){tfit=tv.k=.8;tv.x=16;tv.y=top+(h-top-bot)/2-pedY()*tv.k;return moveTree()}
  tv.x=w/2-(b.x+b.width/2)*tv.k;tv.y=top+(h-top-bot)/2-(b.y+b.height/2)*tv.k;labelK=0;moveTree();
}
const zoomTree=panzoom(fan,tv,moveTree,()=>tfit*.5,()=>tfit*60);
fan.addEventListener('click',e=>{const t=e.target.closest('[data-id]');if(t)openPerson(t.dataset.id)});
const tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip',hidden:true}));
fan.addEventListener('pointermove',e=>{const t=e.pointerType==='mouse'&&e.target.closest('[data-id]');tip.hidden=!t;if(t){tip.textContent=P.get(t.dataset.id)?.name;tip.style.left=e.clientX+'px';tip.style.top=e.clientY+'px'}});
fan.addEventListener('pointerleave',()=>tip.hidden=true);

/* ---------- person ---------- */
function openPerson(id){
  const p=P.get(id);if(!p)return;selected=id;
  $$('#fan path[data-id]').forEach(e=>e.classList.toggle('on',e.dataset.id===id));
  const kids=D.people.filter(c=>c.father===id||c.mother===id),docs=D.docs.filter(d=>d.people?.includes(id));
  const line=(l,e)=>e&&(e.date||e.place)?`<p>${l} ${esc([e.date,e.place].filter(Boolean).join(', '))}</p>`:'';
  const link=(x,l)=>x?`<button class="row" data-p="${esc(x.id)}">${esc(x.name)}<small>${esc(l)}</small></button>`:'';
  const sp=(p.spouses||[]).map(s=>P.get(s)).filter(Boolean);
  $('#person').innerHTML=`<button class="close">Close</button><h2>${esc(p.name)}</h2>${line('Born',p.birth)}${line('Died',p.death)}${p.living?'<p>Living</p>':''}
   <p class="hint">${EVID[p.evidence]||'Not yet checked against a record'}</p>${p.notes?`<p>${esc(p.notes)}</p>`:''}
   ${p.father||p.mother?'<h3>Parents</h3>':''}${link(P.get(p.father),'father')}${link(P.get(p.mother),'mother')}
   ${sp.length?'<h3>Spouses</h3>'+sp.map(s=>link(s,span(s))).join(''):''}
   ${kids.length?'<h3>Children</h3>'+kids.map(k=>link(k,span(k))).join(''):''}
   ${docs.length?'<h3>Documents</h3>'+docs.map(d=>`<button class="row" data-d="${esc(d.id)}">${esc(d.title)}<small>${esc(d.date)}</small></button>`).join(''):''}
   ${p.sources?.length?'<h3>Sources</h3>'+p.sources.map(s=>`<p>${/^https?:/.test(s.url||'')?`<a href="${esc(s.url)}">${esc(s.title||s.url)}</a>`:esc(s.title||s)}</p>`).join(''):''}
   ${id!==D.root?'<h3>Tree</h3><button class="row" id="recentre">Start the tree from this person</button>':''}`;
  $('#person').hidden=false;$('#person').scrollTop=0;
}
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-p]'),d=e.target.closest('[data-d]');
  if(p){$('#search').close();openPerson(p.dataset.p)}
  if(d){$('#search').close();openDoc(d.dataset.d)}
  if(e.target.closest('#person .close'))$('#person').hidden=true;
  if(e.target.id==='recentre'){D.root=selected;walk();depth=99;$('#person').hidden=true;location.hash='tree';show()}
});

/* ---------- documents ---------- */
const dv={x:0,y:0,k:1};let doc,dfit=1;
function drawArtifacts(){
  $('#v-artifacts').innerHTML=D.docs.length?`<h2>${D.docs.length} document${D.docs.length>1?'s':''}</h2><div class="docs">${D.docs.map(d=>`<button data-d="${esc(d.id)}">${d.image?`<img loading="lazy" alt="" src="${esc(d.image)}">`:''}<b>${esc(d.title)}</b><small>${esc([d.type,d.date].filter(Boolean).join(', '))}</small></button>`).join('')}</div>`
   :'<h2>No documents yet</h2><p class="hint">Scans, certificates, letters and photos will appear here once they are added to the family file.</p>';
}
const moveDoc=()=>{const s=$('#sheet');if(!s)return;s.style.transform=`translate(${dv.x}px,${dv.y}px) scale(${dv.k})`;$('#dz').textContent=Math.round(dv.k/dfit*100)+'%'};
function fitDoc(){const s=$('#stage'),[w,h]=doc.size;dfit=dv.k=Math.min(s.clientWidth*.94/w,s.clientHeight*.97/h);dv.x=(s.clientWidth-w*dv.k)/2;dv.y=(s.clientHeight-h*dv.k)/2;moveDoc()}
function openDoc(id){
  const n=D.docs.findIndex(d=>d.id===id);if(n<0)return;doc=D.docs[n];doc.size||=[1000,1300];
  const langs=Object.keys(doc.text||{}),people=(doc.people||[]).map(i=>P.get(i)).filter(Boolean);
  $('#viewer').innerHTML=`<div id="vtop"><span>${n+1} of ${D.docs.length}</span><button class="btn" id="prev">Previous</button><button class="btn" id="next">Next</button><button class="btn" id="vclose">Close</button></div>
   <div id="stage"><div id="sheet" style="width:${+doc.size[0]}px;height:${+doc.size[1]}px"><img alt="${esc(doc.title)}" src="${esc(doc.image)}"></div></div>
   <div id="vcap"><b>${esc(doc.title)}</b>${esc([doc.date,doc.place,doc.ref,doc.repository].filter(Boolean).join(', '))}
     <div><button class="btn" id="dm" aria-label="Zoom out">−</button> <span id="dz"></span> <button class="btn" id="dp" aria-label="Zoom in">+</button></div></div>
   <div id="vinfo"><h2>${esc(doc.title)}</h2><p>${esc(doc.summary)}</p>${(doc.regions||[]).map((r,i)=>`<button class="row" data-r="${i}">${esc(r.label)}</button>`).join('')}
     ${people.length?'<h3>People</h3>'+people.map(p=>`<button class="row" data-vp="${esc(p.id)}">${esc(p.name)}<small>${esc(span(p))}</small></button>`).join(''):''}
     ${langs.length?`<h3>Text</h3><select id="lang" aria-label="Language">${langs.map(l=>`<option>${esc(l)}</option>`).join('')}</select><pre id="dt"></pre>`:''}</div>`;
  $('#viewer').hidden=false;
  const z=panzoom.doc($('#stage'));$('#dp').onclick=()=>z(1.5);$('#dm').onclick=()=>z(1/1.5);
  const go=s=>openDoc(D.docs[(n+s+D.docs.length)%D.docs.length].id);$('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);
  $('#vclose').onclick=closeDoc;
  if(langs.length){const l=$('#lang');l.value=langs.includes('English')?'English':langs[0];(l.onchange=()=>$('#dt').textContent=doc.text[l.value])()}
  $$('[data-r]').forEach(b=>b.onclick=()=>focusRegion(+b.dataset.r,b));
  $$('[data-vp]').forEach(b=>b.onclick=()=>{closeDoc();openPerson(b.dataset.vp)});
  fitDoc();
}
panzoom.doc=el=>panzoom(el,dv,moveDoc,()=>dfit*.6,()=>dfit*14);
const closeDoc=()=>{$('#viewer').hidden=true;$('#viewer').innerHTML=''};
function focusRegion(i,b){
  const [x,y,w,h]=doc.regions[i].box,[W,H]=doc.size,s=$('#stage');
  $('#sheet div')?.remove();const m=document.createElement('div');m.style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;$('#sheet').append(m);
  $$('#vinfo .row').forEach(r=>r.classList.toggle('on',r===b));
  dv.k=Math.min(s.clientWidth*.8/(w*W),s.clientHeight*.5/(h*H),dfit*14);dv.x=s.clientWidth/2-(x+w/2)*W*dv.k;dv.y=s.clientHeight/2-(y+h/2)*H*dv.k;moveDoc();
}

/* ---------- timeline ---------- */
let limit=200;
function drawTimeline(){
  const list=D.people.filter(p=>year(p.birth)).sort((a,b)=>year(a.birth)-year(b.birth)),now=new Date().getFullYear(),el=$('#v-timeline');
  if(!list.length){el.innerHTML='<h2>No dated people yet</h2>';return}
  const a=Math.floor(year(list[0].birth)/50)*50,z=now+10,x=y=>(y-a)/(z-a)*100,step=(z-a)/(innerWidth<700?4:9)>50?100:50;let ticks='';
  for(let y=a+step;y<z-15;y+=step)ticks+=`<span style="left:${x(y)}%">${y}</span>`;
  el.innerHTML=`<h2>${year(list[0].birth)} to today</h2><p class="hint">Each bar is one life, coloured by branch. A faded end means the date of death isn’t known.</p><div class="axis">${ticks}</div>`+
   list.slice(0,limit).map(p=>{const b=year(p.birth),d=year(p.death),e=d??(p.living?now:Math.min(now,b+60)),l=x(b),w=x(e)-l,c=branch(p.id),right=l+w<62;
    return`<button class="life" data-p="${esc(p.id)}"><i style="left:${l}%;width:${w}%;background:${d||p.living?c:`linear-gradient(90deg,${c},transparent)`}"></i><span style="${right?`left:${l+w}%`:`right:${100-l}%`}">${esc(p.name)}, ${b}</span></button>`}).join('')+
   (list.length>limit?`<button class="go" id="more">Show more of ${list.length}</button>`:'');
  if($('#more'))$('#more').onclick=()=>{limit+=400;drawTimeline()};
}

/* ---------- places ---------- */
const map=$('#map'),mv={x:0,y:0,k:1};let land,mfit=1,spots=[],era='all',mframe=0;
const merc=(lat,lon)=>[lon,-Math.log(Math.tan(Math.PI/4+Math.max(-84,Math.min(84,lat))*Math.PI/360))*180/Math.PI];
function gather(){
  const by=new Map(),lost=new Set();
  for(const p of D.people)for(const e of [p.birth,p.death]){if(!e?.place)continue;const y=year(e);if(era!=='all'&&(!y||Math.floor(y/100)*100!==+era))continue;
    const c=D.places[e.place];if(!c){lost.add(e.place);continue}
    const s=by.get(e.place)||{name:e.place,xy:merc(...c),ids:new Set()};s.ids.add(p.id);by.set(e.place,s)}
  spots=[...by.values()].sort((a,b)=>b.ids.size-a.ids.size);
  $('#mapnote').textContent='Coastlines: Natural Earth'+(lost.size?`. ${lost.size} place${lost.size>1?'s':''} without coordinates not shown`:'');
}
async function drawPlaces(){
  if(!land)land=(await (await fetch('data/land.json')).json()).map(r=>{const o=new Float32Array(r.length);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<r.length;i+=2){const[x,y]=merc(r[i+1],r[i]);o[i]=x;o[i+1]=y;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return{o,x0,y0,x1,y1}});
  gather();fitMap();
}
function fitMap(){
  const w=map.clientWidth,h=map.clientHeight;if(!w)return;const s=spots.length?spots.map(s=>s.xy):[[-120,-50],[40,50]];
  const X=s.map(a=>a[0]),Y=s.map(a=>a[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
  mfit=mv.k=Math.min((w-80)/Math.max(4,x1-x0),(h-240)/Math.max(4,y1-y0));mv.x=w/2-(x0+x1)/2*mv.k;mv.y=h/2-(y0+y1)/2*mv.k;moveMap();
}
function moveMap(){cancelAnimationFrame(mframe);mframe=requestAnimationFrame(()=>{
  if(!land||view!=='places')return;
  const r=devicePixelRatio||1,w=map.clientWidth,h=map.clientHeight,c=map.getContext('2d'),css=getComputedStyle(map);
  if(map.width!==Math.round(w*r)||map.height!==Math.round(h*r)){map.width=Math.round(w*r);map.height=Math.round(h*r)}
  const res=n=>{map.style.color=`var(${n})`;return getComputedStyle(map).color};
  c.setTransform(r,0,0,r,0,0);c.fillStyle=res('--water');c.fillRect(0,0,w,h);c.fillStyle=res('--bg');c.beginPath();
  for(const g of land){if(g.x1*mv.k+mv.x<0||g.x0*mv.k+mv.x>w||g.y1*mv.k+mv.y<0||g.y0*mv.k+mv.y>h||(g.x1-g.x0)*mv.k<.7)continue;
    const o=g.o;let px=1e9,py=1e9;for(let i=0;i<o.length;i+=2){const x=o[i]*mv.k+mv.x,y=o[i+1]*mv.k+mv.y;if(i&&Math.abs(x-px)+Math.abs(y-py)<.6&&i<o.length-2)continue;i?c.lineTo(x,y):c.moveTo(x,y);px=x;py=y}c.closePath()}
  c.fill('evenodd');
  // Merge pins that would overlap at this zoom
  const pins=[];for(const s of spots){const x=s.xy[0]*mv.k+mv.x,y=s.xy[1]*mv.k+mv.y;if(x<-40||y<-40||x>w+40||y>h+40)continue;
    const near=pins.find(p=>Math.hypot(p.x-x,p.y-y)<44);if(near)near.s.push(s);else pins.push({x,y,s:[s]})}
  $('#pins').innerHTML=pins.map((p,i)=>{const n=new Set(p.s.flatMap(s=>[...s.ids])).size,label=p.s[0].name.split(',')[0],crowd=pins.some(q=>q!==p&&Math.abs(q.x-p.x)<90&&Math.abs(q.y-p.y-24)<24);
    return`<button data-i="${i}" style="transform:translate(${p.x}px,${p.y}px)" aria-label="${esc(label)}, ${n} people"><i>${n}</i>${crowd?'':`<span>${esc(label)}${p.s.length>1?' +'+(p.s.length-1):''}</span>`}</button>`}).join('');
  $$('#pins button').forEach(b=>b.onclick=()=>openPlace(pins[b.dataset.i].s));
  const s=$('#tools .zoom span');if(s)s.textContent=Math.round(mv.k/mfit*100)+'%';
})}
const zoomMap=panzoom(map,mv,moveMap,()=>mfit*.3,()=>mfit*400);
function openPlace(list){
  $('#person').innerHTML='<button class="close">Close</button>'+list.map(s=>`<h2>${esc(s.name)}</h2>${[...s.ids].slice(0,150).map(i=>P.get(i)).sort((a,b)=>(year(a.birth)||0)-(year(b.birth)||0)).map(p=>`<button class="row" data-p="${esc(p.id)}">${esc(p.name)}<small>${esc(span(p))}</small></button>`).join('')}`).join('<br>');
  $('#person').hidden=false;$('#person').scrollTop=0;
}

/* ---------- summary ---------- */
function drawSummary(){
  let n=0;const ev=k=>D.people.filter(p=>p.evidence===k).length;
  const cite=t=>esc(t).replace(/\[([\w-]+)\]/g,(m,id)=>D.docs.some(d=>d.id===id)?`<sup><button data-d="${id}" aria-label="Source ${++n}">${n}</button></sup>`:m);
  $('#v-summary').innerHTML=`<article class="story"><h2 style="margin-top:12px">${D.people.length} people across ${gens()} generations</h2>
   <p>${ev('documented')} rest on a record, ${ev('probable')} are likely, and ${D.people.length-ev('documented')-ev('probable')} still need proof.</p>
   ${D.story.map(s=>{const d=D.docs.find(d=>d.id===s.doc);return`<h2>${esc(s.h)}</h2>${d?.image?`<button class="crop" data-d="${esc(d.id)}" aria-label="Open ${esc(d.title)}" style="background-image:url('${esc(d.image)}')"></button>`:''}${s.p.map(t=>`<p>${cite(t)}</p>`).join('')}`}).join('')||'<p>The written history will appear here as records are found.</p>'}</article>`;
}

/* ---------- search ---------- */
function find(){
  const t=$('#q').value.trim().toLowerCase(),has=(...a)=>t.split(/\s+/).every(w=>a.join(' ').toLowerCase().includes(w));
  if(!t){$('#hits').innerHTML='';return}
  const pe=D.people.filter(p=>has(p.name,p.birth?.place,p.death?.place,p.birth?.date)).slice(0,40),ds=D.docs.filter(d=>has(d.title,d.type,d.place,d.summary,...Object.values(d.text||{}))).slice(0,20);
  $('#hits').innerHTML=ds.map(d=>`<button class="row" data-d="${esc(d.id)}">${esc(d.title)}<small>${esc(d.type)}</small></button>`).join('')+pe.map(p=>`<button class="row" data-p="${esc(p.id)}">${esc(p.name)}<small>${esc(span(p))}</small></button>`).join('')||'<p class="hint">Nothing matches.</p>';
}
$('#q').oninput=find;
const openSearch=()=>{$('#search').showModal();$('#q').select()};$('#search-open').onclick=openSearch;
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();openSearch()}
  if($('#viewer').hidden){if(e.key==='Escape')$('#person').hidden=true;return}
  if(e.key==='Escape')closeDoc();if(e.key==='ArrowLeft')$('#prev').click();if(e.key==='ArrowRight')$('#next').click()});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));

/* ---------- GEDCOM ---------- */
function gedcom(text){
  const top=[],stack=[];
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/)){const m=raw.match(/^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?: (.*))?$/);if(!m)continue;
    const n={x:m[2],t:m[3].toUpperCase(),v:m[4]||'',c:[]},l=+m[1];stack.length=Math.min(stack.length,l);(l?stack[l-1]?.c:top)?.push(n);stack[l]=n}
  const one=(n,t)=>n?.c.find(c=>c.t===t),val=(n,t)=>one(n,t)?.v.trim(),places={};
  const long=n=>n.v+n.c.filter(c=>/CON[CT]/.test(c.t)).map(c=>(c.t==='CONT'?'\n':'')+c.v).join('');
  const event=(n,...tags)=>{const e=tags.map(t=>one(n,t)).find(Boolean);if(!e)return;const pl=one(e,'PLAC'),o={date:val(e,'DATE'),place:pl?.v.trim()};
    const mp=one(pl,'MAP'),num=s=>s&&parseFloat(s.replace(/^[NSEW]/i,''))*(/^[SW]/i.test(s)?-1:1),la=num(val(mp,'LATI')),lo=num(val(mp,'LONG'));if(o.place&&isFinite(la)&&isFinite(lo))places[o.place]=[la,lo];return o};
  const src=new Map(top.filter(n=>n.t==='SOUR'&&n.x).map(n=>[n.x,val(n,'TITL')||n.x])),people=new Map();
  for(const n of top)if(n.t==='INDI'){
    const birth=event(n,'BIRT','CHR','BAPM'),death=event(n,'DEAT','BURI'),y=year(birth),cites=[...n.c,...n.c.flatMap(c=>c.c)].filter(c=>c.t==='SOUR');
    const p={id:n.x,name:(val(n,'NAME')||'Unknown').replace(/\//g,' ').replace(/\s+/g,' ').trim(),sex:val(n,'SEX'),birth,death,evidence:cites.length?'probable':'unproven',sources:[...new Set(cites.map(c=>src.get(c.v)||c.v))].filter(Boolean).map(title=>({title})),spouses:[]};
    if(!death&&!one(n,'DEAT')&&y&&new Date().getFullYear()-y<110)p.living=true;
    const note=one(n,'NOTE');if(note&&!note.v.startsWith('@'))p.notes=long(note).slice(0,2000);people.set(n.x,p)}
  for(const f of top)if(f.t==='FAM'){const h=val(f,'HUSB'),w=val(f,'WIFE');if(people.has(h)&&people.has(w)){people.get(h).spouses.push(w);people.get(w).spouses.push(h)}
    for(const c of f.c)if(c.t==='CHIL'){const k=people.get(c.v.trim());if(k){k.father??=h;k.mother??=w}}}
  if(!people.size)throw Error('No people found in that file.');
  // Start from whoever has the deepest line; the person sheet can move the start.
  const memo=new Map(),deep=(id,s=new Set())=>{if(!people.has(id)||s.has(id))return 0;if(memo.has(id))return memo.get(id);s.add(id);const p=people.get(id),d=1+Math.max(deep(p.father,s),deep(p.mother,s));s.delete(id);memo.set(id,d);return d};
  let root,best=-1;for(const id of people.keys()){const d=deep(id);if(d>best){best=d;root=id}}
  return{title:'Family Tree',root,people:[...people.values()],places,docs:[],story:[]};
}
// Only place a name when the country (and US state) agree, so Paris, Texas never lands in France.
async function locate(data){
  const want=[...new Set(data.people.flatMap(p=>[p.birth?.place,p.death?.place]).filter(x=>x&&!data.places[x]))];if(!want.length)return;
  let rows;try{rows=await (await fetch('data/cities.json')).json()}catch{return}
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),dn=new Intl.DisplayNames(['en'],{type:'region'}),cc=new Map(),by=new Map();
  for(const r of rows){const k=norm(r[0]);by.has(k)?by.get(k).push(r):by.set(k,[r]);if(!cc.has(r[1]))cc.set(r[1],norm(dn.of(r[1])||''))}
  const code=new Map([...cc].map(([a,b])=>[b,a]));for(const[a,b]of[['usa','US'],['united states of america','US'],['england','GB'],['scotland','GB'],['wales','GB'],['northern ireland','GB'],['uk','GB'],['deutschland','DE'],['prussia','DE'],['quebec','CA'],['ontario','CA'],['nova scotia','CA']])code.set(a,b);
  const st=new Map('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').flatMap(s=>[[s.slice(0,2).toLowerCase(),s.slice(0,2)],[norm(s.slice(3)),s.slice(0,2)]]));
  for(const w of want){const parts=w.split(',').map(norm).filter(Boolean),rest=parts.slice(1),s=rest.map(r=>st.get(r)).find(Boolean),named=rest.map(r=>code.get(r)).find(Boolean),c=named&&!(s&&named!=='US'&&rest.length===1)?named:s?'US':null;if(!c)continue;
    const hit=(by.get(parts[0])||[]).filter(r=>r[1]===c&&(c!=='US'||(s&&r[2]===s)));if(hit.length===1||(hit.length&&c==='US'))data.places[w]=[hit[0][3],hit[0][4]]}
}

/* ---------- add ---------- */
const DK=KEY+'-draft';
function openAdd(msg=''){
  const opts=[...D.people].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}, ${esc(span(p))}</option>`).join(''),dr=store.get(DK)||{};
  $('#add').innerHTML=`<button class="close" id="ax">Close</button><h2>Add your family</h2><p id="amsg" role="status">${esc(msg)}</p>
   <h3>Import a tree</h3><p class="hint">Ancestry, MyHeritage and most family tree programs can export a GEDCOM (.ged) file. Importing replaces the tree shown here.</p><input id="file" type="file" aria-label="GEDCOM or JSON file">
   <h3>${D.demo?'Or start with yourself':'Or add one person'}</h3><form id="pf"><label>Full name<input id="a-name" required></label>
   ${D.demo?'':`<div class="two"><label>Who is the<select id="a-rel"><option>father</option><option>mother</option></select></label><label>of<select id="a-kid">${opts}</select></label></div>`}
   <div class="two"><label>Born<input id="a-bd" placeholder="4 Mar 1921"></label><label>Birthplace<input id="a-bp" placeholder="Dayton, Ohio, USA"></label><label>Died<input id="a-dd"></label><label>Place of death<input id="a-dp"></label></div>
   <button class="go">${D.demo?'Start my tree':'Add person'}</button></form>
   <p class="hint">Changes stay in this browser only. Copy the family file to keep a backup or hand it to Claude.</p><button class="go" id="copy">Copy family file</button>${D.demo?'':'<button class="go" id="reset">Clear and show the original</button>'}`;
  const F=$('#pf');for(const e of F.elements)if(e.id){if(dr[e.id]&&(e.tagName!=='SELECT'||[...e.options].some(o=>o.value===dr[e.id])))e.value=dr[e.id];e.oninput=()=>store.set(DK,{...store.get(DK),[e.id]:e.value})}
  if(!D.demo&&selected&&P.has(selected))$('#a-kid').value=selected;
  $('#ax').onclick=()=>$('#add').close();
  $('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#amsg').textContent='Reading the file…';
    try{const t=await f.text(),j=t.trimStart().startsWith('{')?JSON.parse(t):gedcom(t);if(!Array.isArray(j.people)||!j.people.length)throw Error('That file has no people in it.');j.places||={};await locate(j);load(j);const ok=save();selected=null;$('#add').close();location.hash='tree';show();if(!ok)openAdd('Imported, but this browser couldn’t save it. It will be gone when you reload.')}
    catch(err){$('#amsg').textContent='Couldn’t read that file. '+err.message}};
  F.onsubmit=async e=>{e.preventDefault();const v=i=>$('#'+i)?.value.trim()||undefined,p={id:'N'+Date.now().toString(36),name:v('a-name'),birth:{date:v('a-bd'),place:v('a-bp')},evidence:'unproven'};
    if(v('a-dd')||v('a-dp'))p.death={date:v('a-dd'),place:v('a-dp')};else if(year(p.birth)&&new Date().getFullYear()-year(p.birth)<110)p.living=true;
    if(D.demo)load({title:'Family Tree',root:p.id,people:[p]});
    else{const k=P.get(v('a-kid')),r=v('a-rel');if(k[r]){$('#amsg').textContent=`${k.name} already has a ${r} on the tree.`;$('#add').scrollTop=0;return}k[r]=p.id;D.people.push(p);load(D)}
    await locate(D);const ok=save();store.del(DK);selected=p.id;show();openAdd(`${p.name} added.`+(ok?'':' This browser couldn’t save it, so it will be gone when you reload.'));$('#add').scrollTop=0};
  $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(D));$('#copy').textContent='Copied'}catch{$('#copy').textContent='Copy was blocked'}};
  if($('#reset')){let sure=false;$('#reset').onclick=async()=>{if(!sure){sure=true;$('#reset').textContent='Tap again to clear your changes';return}store.del(KEY);selected=null;load(await original());$('#add').close();show()}}
  if(!$('#add').open)$('#add').showModal();
}
$('#add-open').onclick=()=>openAdd();

/* ---------- views ---------- */
const zoomBar='<div class="pill zoom"><button data-z="-" aria-label="Zoom out">−</button><span>100%</span><button data-z="+" aria-label="Zoom in">+</button></div><button class="pill" id="fit">Fit</button>';
function tools(){
  const t=$('#tools');t.innerHTML='';
  if(view==='tree'){const n=gens();t.innerHTML=`<select class="pill" id="depth" aria-label="Generations"><option value="99">${n} generation${n===1?'':'s'}</option>${[3,4,5,6,8,10,12,15].filter(x=>x<n).map(x=>`<option value="${x}">${x} generations</option>`).join('')}</select><select class="pill" id="mode" aria-label="Chart"><option value="fan">Fan chart</option><option value="ped">Pedigree</option></select>`+zoomBar;
    $('#mode').value=mode;$('#depth').value=depth;$('#mode').onchange=e=>{mode=e.target.value;if(mode==='ped'&&innerWidth<600&&depth>4&&gens()>4)$('#depth').value=depth=4;drawTree();fitTree()};$('#depth').onchange=e=>{depth=+e.target.value;drawTree();fitTree()}}
  if(view==='places'){const cs=[...new Set(D.people.flatMap(p=>[year(p.birth),year(p.death)]).filter(Boolean).map(y=>Math.floor(y/100)*100))].sort();
    t.innerHTML=`<select class="pill" id="era" aria-label="Years"><option value="all">All years</option>${cs.map(c=>`<option value="${c}">${c}s</option>`).join('')}</select>`+zoomBar;$('#era').value=era;$('#era').onchange=e=>{era=e.target.value;gather();moveMap()}}
  if(view==='summary'){t.innerHTML='<button class="pill" id="ct">Copy text</button>';$('#ct').onclick=async()=>{try{await navigator.clipboard.writeText($('.story').innerText);$('#ct').textContent='Copied'}catch{$('#ct').textContent='Copy was blocked'}}}
  $$('[data-z]').forEach(b=>b.onclick=()=>(view==='tree'?zoomTree:zoomMap)(b.dataset.z==='+'?1.5:1/1.5));
  if($('#fit'))$('#fit').onclick=()=>view==='tree'?fitTree():fitMap();
}
function show(){
  const h=location.hash.slice(1);view=['tree','artifacts','timeline','places','summary'].includes(h)?h:'tree';
  $$('main>section').forEach(s=>s.hidden=s.id!=='v-'+view);
  $$('nav a').forEach(a=>a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  tools();
  if(view==='tree'){drawTree();fitTree()}else({artifacts:drawArtifacts,timeline:drawTimeline,places:drawPlaces,summary:drawSummary})[view]();
}
addEventListener('hashchange',()=>{$('#person').hidden=true;show()});
const ro=new ResizeObserver(()=>{if(view==='tree')fitTree();else if(view==='places'&&land)fitMap();if(!$('#viewer').hidden)fitDoc()});ro.observe(document.body);
new MutationObserver(moveMap).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

// data/family.json is the real tree (kept out of git); without it the fictional demo shows.
async function original(){
  for(const f of ['data/family.json','data/demo.json'])try{const r=await fetch(f);if(r.ok)return await r.json()}catch{}
  return{people:[]};
}
(async()=>{const mine=store.get(KEY);load(mine?.people?.length?mine:await original());show()})();
}
