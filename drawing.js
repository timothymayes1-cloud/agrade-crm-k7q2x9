/* A-Grade gutter drawings: an aerial photo of the house with gutter runs and downspouts drawn on it.
   A drawing is saved as {c:[lat,lng], z:zoom, lines:[[[lat,lng],...],...], spouts:[[lat,lng],...]}.
   The photo frame is always 640x480 units; points are stored as map coordinates so the lengths are real feet. */
(function(){
  const R=20037508.34, W=640, H=480;
  const key=()=>(window.AGB_CONFIG||{}).mapsKey||'';
  const mx=lng=>lng*R/180, my=lat=>Math.log(Math.tan((90+lat)*Math.PI/360))*R/Math.PI;
  const lngOf=x=>x*180/R, latOf=y=>Math.atan(Math.exp(y*Math.PI/R))*360/Math.PI-90;
  const res=z=>2*R/(256*Math.pow(2,z));
  function toPx(d,p){const r=res(d.z);return [W/2+(mx(p[1])-mx(d.c[1]))/r, H/2-(my(p[0])-my(d.c[0]))/r]}
  function toLL(d,x,y){const r=res(d.z);return [latOf(my(d.c[0])-(y-H/2)*r), lngOf(mx(d.c[1])+(x-W/2)*r)]}
  function feet(a,b){const t=Math.PI/180,dl=(b[0]-a[0])*t,dg=(b[1]-a[1])*t,
    h=Math.sin(dl/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dg/2)**2;return 2*6371008.8*Math.asin(Math.sqrt(h))*3.28084}
  const runFt=l=>l.slice(1).reduce((s,p,i)=>s+feet(l[i],p),0);
  function totals(d){d=d||{};const ft=(d.lines||[]).reduce((s,l)=>s+runFt(l),0);return {ft:Math.round(ft),spouts:(d.spouts||[]).length,runs:(d.lines||[]).length}}
  const zi=d=>Math.min(Math.floor(d.z+1e-9),key()?21:20);
  const scl=d=>Math.pow(2,d.z-zi(d));
  const imgCss=d=>{const s=scl(d)*100;return `position:absolute;left:50%;top:50%;width:${s}%;height:${s}%;transform:translate(-50%,-50%);max-width:none;display:block`};
  function bg(d){
    const k=key();
    if(k)return `https://maps.googleapis.com/maps/api/staticmap?center=${d.c[0].toFixed(7)},${d.c[1].toFixed(7)}&zoom=${zi(d)}&size=${W}x${H}&scale=2&maptype=satellite&key=${encodeURIComponent(k)}`;
    const r=res(zi(d)),x=mx(d.c[1]),y=my(d.c[0]);
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${x-W/2*r},${y-H/2*r},${x+W/2*r},${y+H/2*r}&bboxSR=3857&imageSR=3857&size=${W},${H}&format=jpg&f=image`;
  }
  function overlay(d,o){
    o=o||{};let s='';
    (d.lines||[]).forEach((l,i)=>{
      const pts=l.map(p=>toPx(d,p));if(!pts.length)return;
      const P=pts.map(p=>p.join(',')).join(' '),cur=o.cur===i;
      s+=`<polyline points="${P}" fill="none" stroke="#10243E" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`+
         `<polyline points="${P}" fill="none" stroke="${cur?'#ffffff':'#FFC629'}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      if(o.edit)pts.forEach(p=>s+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="#10243E" stroke-width="1.5"/>`);
      if(pts.length>1){
        let bi=0,bl=-1;for(let k=1;k<pts.length;k++){const L=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(L>bl){bl=L;bi=k}}
        const a=pts[bi-1],b=pts[bi],cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,t=Math.round(runFt(l))+' ft',w=t.length*7+10;
        s+=`<g><rect x="${cx-w/2}" y="${cy-20}" width="${w}" height="16" rx="3" fill="#10243E"/><text x="${cx}" y="${cy-8.5}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-size="11.5" font-weight="700" fill="#FFC629">${t}</text></g>`;
      }
    });
    (d.spouts||[]).forEach((p,i)=>{const q=toPx(d,p);
      s+=`<circle cx="${q[0]}" cy="${q[1]}" r="8" fill="#C4261D" stroke="#fff" stroke-width="2"/><text x="${q[0]}" y="${q[1]+3.8}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-size="10" font-weight="700" fill="#fff">${i+1}</text>`});
    return s;
  }
  function credit(){return key()?'':'<span style="position:absolute;right:4px;bottom:2px;font:10px Arial;color:#fff;text-shadow:0 0 2px #000">Imagery: Esri, Maxar</span>'}
  function html(d,o){
    if(!d||!d.c)return '';
    const t=totals(d);
    return `<div class="agb-gd" style="position:relative;aspect-ratio:4/3;width:100%;background:#1b2a3d;border-radius:6px;overflow:hidden">
      <img src="${bg(d)}" alt="Aerial view of the house" style="${imgCss(d)}">
      <svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;width:100%;height:100%">${overlay(d,o)}</svg>${credit()}</div>
      ${o&&o.noTotals?'':`<p style="margin:6px 0 0;font-weight:700"><span style="display:inline-block;width:18px;height:5px;background:#FFC629;border:1px solid #10243E;vertical-align:middle"></span> Gutters: ${t.ft} ft &nbsp; <span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:#C4261D;vertical-align:middle"></span> Downspouts: ${t.spouts}</p>`}`;
  }
  let cbn=0;
  /* Brevard County lots: center on the middle of the actual lot from the county parcel map */
  const TYPES=new Set('ST STREET DR DRIVE AVE AV AVENUE BLVD RD ROAD LN LANE CT COURT CIR CIRCLE WAY PL PLACE TER TERRACE PKWY HWY TRL TRAIL LOOP PT POINT ROW RUN PATH'.split(' '));
  async function parcel(addr){
    const m=String(addr||'').match(/^\s*(\d+)\s+([^,]+)/);if(!m)return null;
    let w=m[2].toUpperCase().replace(/[^A-Z0-9 ]/g,' ').trim().split(/\s+/);
    if(w.length>1&&/^(N|S|E|W|NE|NW|SE|SW|NORTH|SOUTH|EAST|WEST)$/.test(w[0]))w=w.slice(1);
    const n=[];for(const x of w){if(TYPES.has(x)&&n.length)break;n.push(x)}
    const where=`STREET_NUMBER='${m[1]}' AND STREET_NAME LIKE '${n.join(' ').replace(/'/g,"''")}%'`;
    try{
      const r=await fetch('https://gis.brevardfl.gov/gissrv/rest/services/Base_Map/Parcel_New_WKID2881/MapServer/5/query?f=json&outSR=4326&returnGeometry=true&outFields=CITY&where='+encodeURIComponent(where)).then(r=>r.json());
      const f=(r.features||[]).filter(f=>f.geometry&&f.geometry.rings);if(!f.length)return null;
      const up=String(addr).toUpperCase(),g=f.find(x=>up.includes(String(x.attributes.CITY||'~')))||f[0];
      const ring=g.geometry.rings[0].slice(0,-1);
      const la=ring.map(p=>p[1]),lo=ring.map(p=>p[0]),n0=Math.min(...la),n1=Math.max(...la),e0=Math.min(...lo),e1=Math.max(...lo);
      const hz=Math.log2(2*R*H/(256*(my(n1)-my(n0)))),wz=Math.log2(2*R*W/(256*(mx(e1)-mx(e0))));
      return {c:[(n0+n1)/2,(e0+e1)/2],z:Math.floor(Math.min(hz,wz,22)*100)/100};
    }catch(e){return null}
  }
  async function geocode(addr){
    const p=await parcel(addr);if(p)return p;
    const q=await point(addr);return q?{c:q,z:20}:null;
  }
  async function point(addr){
    const k=key();
    if(k){const r=await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(addr)}&key=${encodeURIComponent(k)}`).then(r=>r.json());
      const g=r.results&&r.results[0];if(g)return [g.geometry.location.lat,g.geometry.location.lng]}
    return new Promise(ok=>{const cb='__agbGeo'+(++cbn),s=document.createElement('script');
      const done=v=>{ok(v);delete window[cb];s.remove()};
      window[cb]=j=>{const m=j&&j.result&&j.result.addressMatches&&j.result.addressMatches[0];done(m?[m.coordinates.y,m.coordinates.x]:null)};
      s.onerror=()=>done(null);setTimeout(()=>done(null),9000);
      s.src=`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(addr)}&benchmark=Public_AR_Current&format=jsonp&callback=${cb}`;
      document.head.appendChild(s)});
  }
  window.AGBDraw={maxZ:()=>22,imgCss,W,H,toPx,toLL,feet,runFt,totals,bg,overlay,html,geocode};
})();
