/* A-Grade gutter drawings: an aerial photo of the house with gutter runs and downspouts drawn on it.
   A drawing is saved as {c:[lat,lng], z:zoom, lines:[{t:'gutter'|'fascia'|'soffit',p:[[lat,lng],...]},...], spouts:[[lat,lng],...]}.
   Points are map coordinates so the lengths are real feet.
   A plan drawing (new construction) uses an uploaded floor plan instead of the photo:
   {kind:'plan', img:url, w, h, s:feet per unit, sl:[[x,y],[x,y]] the line the scale was set on, lines, spouts}, with points as [x,y] in frame units. */
(function(){
  const R=20037508.34, W=640, H=480;
  const key=()=>(window.AGB_CONFIG||{}).mapsKey||'';
  const mx=lng=>lng*R/180, my=lat=>Math.log(Math.tan((90+lat)*Math.PI/360))*R/Math.PI;
  const lngOf=x=>x*180/R, latOf=y=>Math.atan(Math.exp(y*Math.PI/R))*360/Math.PI-90;
  const res=z=>2*R/(256*Math.pow(2,z));
  const fw=d=>d.w||W, fh=d=>d.h||H;
  const isPlan=d=>d&&d.kind==='plan';
  function toPx(d,p){if(isPlan(d))return [p[0],p[1]];const r=res(d.z);return [fw(d)/2+(mx(p[1])-mx(d.c[1]))/r, fh(d)/2-(my(p[0])-my(d.c[0]))/r]}
  function toLL(d,x,y){if(isPlan(d))return [x,y];const r=res(d.z);return [latOf(my(d.c[0])-(y-fh(d)/2)*r), lngOf(mx(d.c[1])+(x-fw(d)/2)*r)]}
  function feet(a,b){const t=Math.PI/180,dl=(b[0]-a[0])*t,dg=(b[1]-a[1])*t,
    h=Math.sin(dl/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dg/2)**2;return 2*6371008.8*Math.asin(Math.sqrt(h))*3.28084}
  const dist=(d,a,b)=>isPlan(d)?Math.hypot(b[0]-a[0],b[1]-a[1])*(d.s||0):feet(a,b);
  const runFt=(l,d)=>l.slice(1).reduce((s,p,i)=>s+dist(d,l[i],p),0);
  /* Line types. Old drawings saved a run as a bare list of points: those are gutters. */
  const KINDS={gutter:{name:'Gutters',color:'#FFC629',text:'#10243E'},fascia:{name:'Fascia',color:'#4FA3F7',text:'#10243E'},soffit:{name:'Soffit',color:'#3FBF6A',text:'#10243E'}};
  const SPOUT='#C4261D';
  const runOf=l=>Array.isArray(l)?{t:'gutter',p:l}:l;
  function norm(d){if(d&&d.lines)d.lines=d.lines.map(runOf);return d}
  function totals(d){d=d||{};const out={spouts:(d.spouts||[]).length,runs:(d.lines||[]).length};
    for(const k in KINDS)out[k]=0;(d.lines||[]).map(runOf).forEach(r=>out[r.t]=(out[r.t]||0)+runFt(r.p,d));
    for(const k in KINDS)out[k]=Math.round(out[k]);out.ft=out.gutter;return out}
  const zi=d=>Math.min(Math.floor(d.z+1e-9),key()?21:20);
  const scl=d=>Math.pow(2,d.z-zi(d));
  const imgCss=d=>{if(isPlan(d))return 'position:absolute;inset:0;width:100%;height:100%;display:block';const s=scl(d)*100;return `position:absolute;left:50%;top:50%;width:${s}%;height:${s}%;transform:translate(-50%,-50%);max-width:none;display:block`};
  function bg(d){
    if(isPlan(d))return d.img||'';
    const k=key();
    if(k)return `https://maps.googleapis.com/maps/api/staticmap?center=${d.c[0].toFixed(7)},${d.c[1].toFixed(7)}&zoom=${zi(d)}&size=${Math.round(fw(d))}x${Math.round(fh(d))}&scale=2&maptype=satellite&key=${encodeURIComponent(k)}`;
    const r=res(zi(d)),x=mx(d.c[1]),y=my(d.c[0]),w=fw(d),h=fh(d);
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${x-w/2*r},${y-h/2*r},${x+w/2*r},${y+h/2*r}&bboxSR=3857&imageSR=3857&size=${Math.round(w)},${Math.round(h)}&format=jpg&f=image`;
  }
  function overlay(d,o){
    o=o||{};let s='';
    if(isPlan(d)&&d.sl&&o.edit){const a=d.sl[0],b=d.sl[1];s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#C4261D" stroke-width="2" stroke-dasharray="6 4"/>`+(d.s?`<text x="${(a[0]+b[0])/2}" y="${(a[1]+b[1])/2-6}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-size="11" font-weight="700" fill="#C4261D">scale ${Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])*d.s*10)/10} ft</text>`:'')}
    (d.lines||[]).map(runOf).forEach((r,i)=>{
      const K=KINDS[r.t]||KINDS.gutter,pts=r.p.map(p=>toPx(d,p));if(!pts.length)return;
      const P=pts.map(p=>p.join(',')).join(' '),cur=o.cur===i;
      s+=`<polyline points="${P}" fill="none" stroke="#10243E" stroke-width="${cur?10:8}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`+
         `<polyline points="${P}" fill="none" stroke="${K.color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"${cur?' stroke-dasharray="10 5"':''}/>`;
      if(pts.length>1){
        let bi=0,bl=-1;for(let k=1;k<pts.length;k++){const L=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(L>bl){bl=L;bi=k}}
        const a=pts[bi-1],b=pts[bi],cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,t=isPlan(d)&&!d.s?'? ft':Math.round(runFt(r.p,d))+' ft',w=t.length*7+10;
        s+=`<g><rect x="${cx-w/2}" y="${cy-20}" width="${w}" height="16" rx="3" fill="${K.color}" stroke="#10243E"/><text x="${cx}" y="${cy-8.5}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-size="11.5" font-weight="700" fill="${K.text}">${t}</text></g>`;
      }
      if(o.edit)pts.forEach(p=>s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${cur?6:5}" fill="#fff" stroke="#10243E" stroke-width="1.5"/>`);
    });
    (d.spouts||[]).forEach((p,i)=>{const q=toPx(d,p);
      s+=`<circle cx="${q[0]}" cy="${q[1]}" r="8" fill="${SPOUT}" stroke="#fff" stroke-width="2"/><text x="${q[0]}" y="${q[1]+3.8}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-size="10" font-weight="700" fill="#fff">${i+1}</text>`});
    return s;
  }
  function credit(d){return key()||isPlan(d)?'':'<span style="position:absolute;right:4px;bottom:2px;font:10px Arial;color:#fff;text-shadow:0 0 2px #000">Imagery: Esri, Maxar</span>'}
  function legend(d){if(isPlan(d)&&!d.s&&(d.lines||[]).length)return 'Set the scale to see lengths';const t=totals(d),sw=c=>`<span style="display:inline-block;width:18px;height:6px;background:${c};border:1px solid #10243E;vertical-align:middle"></span>`;
    const parts=Object.entries(KINDS).filter(([k])=>t[k]).map(([k,K])=>`${sw(K.color)} ${K.name}: ${t[k]} ft`);
    if(t.spouts)parts.push(`<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${SPOUT};vertical-align:middle"></span> Downspouts: ${t.spouts}`);
    return parts.join(' &nbsp; ')}
  function html(d,o){
    if(!d||!d.c)return '';
    const w=fw(d),h=fh(d);
    return `<div class="agb-gd" style="position:relative;aspect-ratio:${w}/${h};width:min(100%,calc(${(o&&o.vh)||75}vh*${(w/h).toFixed(4)}));background:${isPlan(d)?'#fff':'#1b2a3d'};border:${isPlan(d)?'1px solid #C9D0D8':'0'};border-radius:6px;overflow:hidden">
      <img src="${bg(d)}" alt="${isPlan(d)?'House plan':'Aerial view of the house'}" style="${imgCss(d)}">
      <svg viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;width:100%;height:100%">${overlay(d,o)}</svg>${credit(d)}</div>
      ${o&&o.noTotals?'':`<p style="margin:6px 0 0;font-weight:700">${legend(d)}</p>`}`;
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
      const bw=mx(e1)-mx(e0),bh=my(n1)-my(n0),k=640/Math.max(bw,bh),w=Math.round(bw*k),h=Math.round(bh*k);
      return {c:[(n0+n1)/2,(e0+e1)/2],z:Math.log2(2*R*Math.max(w,h)/(256*Math.max(bw,bh))),w,h};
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
  window.AGBDraw={isPlan,dist,fw,fh,maxZ:()=>23,imgCss,KINDS,SPOUT,norm,legend,W,H,toPx,toLL,feet,runFt,totals,bg,overlay,html,geocode};
})();
