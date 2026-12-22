// Generates the fictional demo family and its drawn sample documents.
// Usage: node build-demo.js <node_modules dir with @fontsource packages>
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const mods=path.resolve(process.argv[2]), out=path.join(__dirname,'../app/data');
let s=7; const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647}, pick=a=>a[Math.floor(rnd()*a.length)];
const places={'Speyer, Germany':[49.317,8.441],'Worms, Germany':[49.634,8.351],'Landau, Germany':[49.198,8.117],'Lancaster, Pennsylvania':[40.038,-76.306],'Columbus, Ohio':[39.961,-82.999],
'Cork, Ireland':[51.898,-8.472],'Skibbereen, Ireland':[51.55,-9.262],'Kinsale, Ireland':[51.706,-8.531],'Boston, Massachusetts':[42.358,-71.06],
'Bergen, Norway':[60.393,5.324],'Voss, Norway':[60.629,6.415],'Madison, Wisconsin':[43.073,-89.401],
'Inverness, Scotland':[57.478,-4.225],'Paisley, Scotland':[55.846,-4.423],'Halifax, Nova Scotia':[44.649,-63.575],'Chicago, Illinois':[41.878,-87.63]};
const Q=[
 {old:['Speyer, Germany','Worms, Germany','Landau, Germany'],mid:'Lancaster, Pennsylvania',nu:'Columbus, Ohio',cut:[1785,1850],max:11,keep:.955,m:['Johann','Georg','Peter','Heinrich','Matthias','Jakob','Adam'],f:['Anna','Barbara','Elisabeth','Margaretha','Catharina','Eva'],l:['Hartwig','Oberling','Kestler','Brandau','Weidner','Rothmann','Lauterbeck','Steinhoff','Eberlin','Vogtmann']},
 {old:['Skibbereen, Ireland','Cork, Ireland','Kinsale, Ireland'],mid:'Boston, Massachusetts',nu:'Columbus, Ohio',cut:[1838,1905],max:9,keep:.93,m:['Daniel','Cornelius','Michael','Patrick','Jeremiah','Timothy'],f:['Honora','Bridget','Ellen','Mary','Johanna','Catherine'],l:['Driscane','Mahorney','Collibane','Hurleigh','Crowlan','Sheedan','Donovell','Cadogane']},
 {old:['Voss, Norway','Bergen, Norway'],mid:'Madison, Wisconsin',nu:'Madison, Wisconsin',cut:[1862,1900],max:10,keep:.94,m:['Anders','Lars','Knut','Nils','Ole','Sjur'],f:['Brita','Ingrid','Marta','Kari','Synneva','Guro'],l:['Lidgard','Rongevoll','Hauglien','Skjerven','Mølstrand','Dalekvist','Bergheim','Ringstveit']},
 {old:['Inverness, Scotland','Paisley, Scotland'],mid:'Halifax, Nova Scotia',nu:'Chicago, Illinois',cut:[1802,1885],max:8,keep:.9,m:['Alexander','Duncan','Hugh','John','William','Angus'],f:['Isobel','Janet','Margaret','Flora','Agnes','Christian'],l:['Macrennan','Frasdale','Dunmuir','Kilbrae','Strathen','Galbrae','Inveray']}];
const M12=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], day=()=>`${1+Math.floor(rnd()*28)} ${pick(M12)}`;
const P={};
const modern={1:['Sam','Hartwig',1988],2:['Robert','Hartwig',1957],3:['Linda','Lidgard',1960],4:['Walter','Hartwig',1929],5:['Rose','Driscane',1932],6:['Harold','Lidgard',1931],7:['Jean','Macrennan',1935]};
function make(n,birth,sur){
  const g=Math.floor(Math.log2(n)), q=g<2?(g===0?0:(n===2?0:2)):(n>>(g-2))-4, d=Q[q], sex=n===1?'U':n%2?'F':'M';
  const m=modern[n], b=m?m[2]:birth, given=m?m[0]:pick(sex==='F'?d.f:d.m), surname=m?m[1]:sur||pick(d.l);
  const at=y=>y<d.cut[0]?pick(d.old):y<d.cut[1]?d.mid:d.nu;
  const life=48+Math.floor(rnd()*40), dy=b+life, living=b>1945;
  const p=P[n]={id:'P'+n,name:`${given} ${surname}`,sex,birth:{date:g>8?`about ${b}`:`${day()} ${b}`,place:at(b)}};
  if(living)p.living=true; else p.death={date:`${day()} ${dy}`,place:b<d.cut[0]&&dy<d.cut[0]+25?p.birth.place:at(dy)};
  p.evidence=n===1||g<4?'documented':g<7?(rnd()<.6?'documented':'probable'):(rnd()<.35?'probable':'unproven');
  p._b=b;
  if(g<2||(g<d.max-1&&rnd()<(g<4?1:d.keep-Math.max(0,g-6)*.13))){make(2*n,b-(25+Math.floor(rnd()*11)),surname);p.father='P'+2*n}
  if(g<2||(g<d.max-1&&rnd()<(g<4?1:d.keep-.06-Math.max(0,g-6)*.13))){make(2*n+1,b-(21+Math.floor(rnd()*10)),pick(d.l.filter(l=>l!==surname)));p.mother='P'+(2*n+1)}
}
make(1);
const all=Object.values(P), gen=p=>Math.floor(Math.log2(+p.id.slice(1))), quad=p=>{const n=+p.id.slice(1),g=gen(p);return g<2?-1:(n>>(g-2))-4};
const kid=p=>P[+p.id.slice(1)>>1], F=p=>P[+(p.father||'P0').slice(1)], Mo=p=>P[+(p.mother||'P0').slice(1)];
const find=(q,t)=>all.find(p=>quad(p)===q&&gen(p)>2&&t(p));
const crosser=q=>find(q,p=>/Germany|Ireland|Norway|Scotland/.test(p.birth.place)&&!/Germany|Ireland|Norway|Scotland/.test(kid(p).birth.place));
const irish=crosser(1), scot=crosser(3);
const german=find(0,p=>/Germany/.test(p.birth.place)&&!/about/.test(p.birth.date)&&p.father&&p.mother), norse=find(2,p=>/Norway/.test(p.birth.place)&&p.father&&p.mother);
const H=(k,t)=>`<mark data-k="${k}">${t}</mark>`, Y=irish._b+Math.min(19,kid(irish)._b-irish._b-1), W=+scot.death.date.slice(-4);
const docs=[
 {id:'crossing',type:'Passenger list',title:'One line on a passenger list',date:String(Y),place:'Boston, Massachusetts',people:[irish.id],
  summary:`${irish.name} appears on the third line, aged ${Y-irish._b}. The age agrees with the baptism, and the last residence agrees with the family’s home parish.`,
  html:`<h1>List of Passengers</h1><h2>arrived at the Port of Boston, ${Y}</h2><p>Thos. Garrane, 34, labourer, Kinsale</p><p>Mary Garrane, 30, wife, do.</p><p>${H('The name',irish.name)}, ${H('Age '+(Y-irish._b),Y-irish._b)}, ${irish.sex==='F'?'servant':'labourer'}, ${H('Last residence',irish.birth.place.split(',')[0])}</p><p>Jas. Tobinell, 22, mason, Cork</p><p>Ellen Tobinell, 19, wife, do.</p><p>Wm. Leary, 41, cooper, Cork</p><p class=r>Sworn before me, the Collector</p>`},
 {id:'baptism-de',type:'Baptism',title:'Baptised in the old parish',date:german.birth.date,place:german.birth.place,people:[german.id,german.father,german.mother],lang:'German',
  summary:`The entry names both parents, which is what ties ${german.name} to the generation before.`,
  html:`<h1>Taufregister</h1><h2>${german.birth.place.split(',')[0]}, Anno ${german._b}</h2><p>Den ${german.birth.date.split(' ')[0].replace('about','')}ten ist getauft worden</p><p>${H('The child',german.name)}</p><p>Vater: ${H('The father',F(german).name)}, Bürger allhier</p><p>Mutter: ${H('The mother',Mo(german).name)}</p><p>Zeugen: Georg Ambach und Eva Lorentzin</p><p class=r>Pfarrer Joh. Merkelbach</p>`,
  en:`Baptism register\n${german.birth.place.split(',')[0]}, in the year ${german._b}\nBaptised on the ${german.birth.date.split(' ')[0]}th:\n${german.name}\nFather: ${F(german).name}, citizen of this place\nMother: ${Mo(german).name}\nWitnesses: Georg Ambach and Eva Lorentz\nPastor Joh. Merkelbach`},
 {id:'fodte-no',type:'Birth',title:'A farm child in the parish book',date:norse.birth.date,place:norse.birth.place,people:[norse.id,norse.father,norse.mother],lang:'Norwegian',
  summary:`The parish book gives the parents of ${norse.name} and calls the father a farmer.`,
  html:`<h1>Fødte og Døbte</h1><h2>${norse.birth.place.split(',')[0]} Præstegjeld, ${norse._b}</h2><p>No. 14. Barnets Navn: ${H('The child',norse.name)}</p><p>Født den ${H('Date of birth',norse.birth.date)}</p><p>Forældre: Gaardmand ${H('The father',F(norse).name)}</p><p>og Hustru ${H('The mother',Mo(norse).name)}</p><p>Faddere: Ole Tvedten, Kari Nesheimdatter</p>`,
  en:`Born and baptised\n${norse.birth.place.split(',')[0]} parish, ${norse._b}\nNo. 14. Child’s name: ${norse.name}\nBorn on ${norse.birth.date}\nParents: farmer ${F(norse).name}\nand wife ${Mo(norse).name}\nGodparents: Ole Tvedten, Kari Nesheimdatter`},
 {id:'will',type:'Will',title:'What was left, and to whom',date:String(W),place:scot.death.place,people:[scot.id,kid(scot).id],
  summary:`The will of ${scot.name} names ${kid(scot).name} as a child. That one phrase proves the link between two generations.`,
  html:`<h1>Last Will and Testament</h1><h2>${W}</h2><p>I, ${H('The testator',scot.name)}, being weak</p><p>in body but of sound mind, do give</p><p>and bequeath unto ${H('Proof of the next generation','my '+(kid(scot).sex==='F'?'daughter':'son')+' '+kid(scot).name)}</p><p>${H('What was left','one feather bed, the brown cow,')}</p><p>and the sum of ten pounds currency.</p><p class=r>Signed in the presence of two witnesses</p>`}];
const font=(p,f)=>`data:font/woff2;base64,${fs.readFileSync(path.join(mods,'@fontsource',p,'files',f)).toString('base64')}`;
(async()=>{
 const b=await chromium.launch(), pg=await b.newPage({viewport:{width:1000,height:1300}});
 for(const [i,d] of docs.entries()){
  const hand=i%2?['la-belle-aurore','la-belle-aurore-latin-400-normal.woff2',40]:['homemade-apple','homemade-apple-latin-400-normal.woff2',26];
  await pg.setContent(`<style>@font-face{font-family:H;src:url(${font(hand[0],hand[1])})}@font-face{font-family:T;src:url(${font('im-fell-english','im-fell-english-latin-400-normal.woff2')})}
  body{margin:0;width:1000px;height:1300px;background:radial-gradient(circle at 80% 12%,#c9a86a55,transparent 22%),radial-gradient(circle at 10% 90%,#a57f4366,transparent 30%),linear-gradient(100deg,#d9c496,#efe2bf 12%,#eadbb4 80%,#cdb583);color:#3a2817;box-sizing:border-box;padding:90px 80px;position:relative}
  h1{font:400 58px T;text-align:center;margin:0}h2{font:400 28px T;text-align:center;margin:8px 0 50px;padding-bottom:22px;border-bottom:2px solid #3a281788}p{font:${hand[2]}px/1.5 H;margin:0 0 26px;border-bottom:1px solid #3a281733}.r{text-align:right;margin-top:60px;border:0}mark{background:none;color:inherit}
  i{position:absolute;right:70px;bottom:60px;font:28px T;color:#7b3b3b;border:3px solid #7b3b3b;padding:10px 18px;transform:rotate(-7deg);opacity:.75}</style>${d.html}<i>Sample, not a real record</i>`);
  await pg.evaluate(()=>document.fonts.ready);
  const r=await pg.evaluate(()=>({m:[...document.querySelectorAll('mark')].map(m=>{const b=m.getBoundingClientRect();return{label:m.dataset.k,box:[(b.x-8)/1000,(b.y-2)/1300,(b.width+16)/1000,(b.height+4)/1300].map(v=>+v.toFixed(4))}}),t:[...document.querySelectorAll('h1,h2,p')].map(e=>e.textContent).join('\n')}));
  await pg.screenshot({path:path.join(out,'docs',d.id+'.jpg'),type:'jpeg',quality:80});
  d.image=`data/docs/${d.id}.jpg`;d.size=[1000,1300];d.regions=r.m;d.text=d.en?{[d.lang]:r.t,English:d.en}:{English:r.t};d.repository='Drawn for the demo';
  delete d.html;delete d.en;delete d.lang;
 }
 await b.close();
 all.forEach(p=>delete p._b);
 const story=[
  {h:'The crossing from Ireland',p:[`${irish.name} was born in ${irish.birth.place.split(',')[0]} on ${irish.birth.date}. In ${Y} the same name turns up on a list of passengers landing at Boston, with an age and a home parish that both fit.[crossing]`,`We don’t know who paid the fare, or whether anyone was waiting on the dock.`],doc:'crossing'},
  {h:'The German parish',p:[`On the Hartwig side the trail runs back to ${german.birth.place.split(',')[0]}, where a pastor wrote down the baptism of ${german.name} and named both parents.[baptism-de]`,`Earlier generations on this side rest on thinner evidence. They are drawn paler on the tree until a record supports them.`],doc:'baptism-de'},
  {h:'A farm in Norway',p:[`${norse.name} was born in ${norse.birth.place.split(',')[0]} on ${norse.birth.date}. The parish book calls the father, ${F(norse).name}, a farmer.[fodte-no]`],doc:'fodte-no'},
  {h:'A bed and a brown cow',p:[`When ${scot.name} died in ${W}, the estate was small enough to list in a sentence. The will matters for another reason: it calls ${kid(scot).name} ${kid(scot).sex==='F'?'a daughter':'a son'}, and so joins two generations that nothing else connects.[will]`],doc:'will'}];
 const J=a=>'[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n]';
 fs.writeFileSync(path.join(out,'demo.json'),`{"title":"Family Tree","demo":true,"root":"P1",\n"people":${J(all)},\n"places":${JSON.stringify(places)},\n"docs":${J(docs)},\n"story":${J(story)}}\n`);
 console.log(all.length,'people',Math.max(...all.map(gen))+1,'generations',docs.map(d=>d.title+' '+d.date));
})();
