// Usage: node build-map.js <land-50m.json> <topojson-client.js> <node_modules dir>
// Writes app/data/land.json (Natural Earth coastlines) and app/data/cities.json (GeoNames).
const fs=require('fs'),path=require('path');
const [,,land,topo,mods]=process.argv, out=path.join(__dirname,'../app/data');
const t=JSON.parse(fs.readFileSync(land)), g=require(path.resolve(topo)).feature(t,t.objects.land);
const rings=[];
for(const f of g.features||[g]){const c=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of c)for(const r of poly){let off=0,last=r[0][0]; // unwrap rings that cross the antimeridian
    rings.push(r.flatMap(p=>{if(p[0]-last>180)off-=360;if(last-p[0]>180)off+=360;last=p[0];return[+(p[0]+off).toFixed(2),+p[1].toFixed(2)]}))}}
fs.writeFileSync(path.join(out,'land.json'),'[\n'+rings.map(r=>JSON.stringify(r)).join(',\n')+'\n]');
const c=require(path.resolve(mods,'all-the-cities')).filter(c=>c.population>=15000).sort((a,b)=>b.population-a.population)
  .map(c=>[c.name,c.country,c.adminCode,+c.loc.coordinates[1].toFixed(3),+c.loc.coordinates[0].toFixed(3)]);
fs.writeFileSync(path.join(out,'cities.json'),'[\n'+c.map(r=>JSON.stringify(r)).join(',\n')+'\n]');
console.log(rings.length,'rings',c.length,'cities');
