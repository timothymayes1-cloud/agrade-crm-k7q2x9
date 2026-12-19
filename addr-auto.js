/* A-Grade address autofill (Google Places). Used by the website quote form and book.html.
   Turns on when window.AGB_CONFIG.mapsKey is set (a browser key limited to our sites). Without it the field stays a plain box. */
(function(){
  var BIAS={center:{lat:28.26,lng:-80.72},radius:50000}; // Brevard County
  var lib=null,loading=null;
  function load(key){
    if(loading)return loading;
    loading=new Promise(function(res,rej){
      if(window.google&&google.maps&&google.maps.importLibrary){res();return;}
      window.__agbMapsReady=function(){res();};
      var s=document.createElement('script');
      s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(key)+'&loading=async&callback=__agbMapsReady';
      s.async=true;s.onerror=rej;document.head.appendChild(s);
    }).then(function(){return google.maps.importLibrary('places');}).then(function(l){lib=l;return l;});
    return loading;
  }
  var styled=false;
  function style(){
    if(styled)return;styled=true;
    var c=document.createElement('style');
    c.textContent='.agb-acw{position:relative}.agb-ac{position:absolute;left:0;right:0;top:100%;z-index:60;margin:-10px 0 0;padding:4px;list-style:none;background:#fff;border:1.5px solid #10243E;border-radius:6px;box-shadow:0 10px 26px rgba(16,36,62,.22);font:500 15px/1.3 Barlow,Arial,sans-serif;color:#10243E;text-align:left}'+
      '.agb-ac li{padding:10px 10px;border-radius:4px;cursor:pointer}.agb-ac li.on,.agb-ac li:hover{background:#EEF1F5}.agb-ac .g{padding:4px 10px 2px;font-size:11px;color:#5B6B80;text-align:right;cursor:default;background:none}';
    document.head.appendChild(c);
  }
  window.agbAddrAuto=function(input){
    var cfg=window.AGB_CONFIG||{};
    if(!input||input.__agbAc||!cfg.mapsKey)return;
    input.__agbAc=true;style();
    input.setAttribute('autocomplete','off');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');
    var host=input.parentNode;host.classList.add('agb-acw');
    var ul=document.createElement('ul');ul.className='agb-ac';ul.setAttribute('role','listbox');ul.hidden=true;host.appendChild(ul);
    var items=[],idx=-1,timer=null,token=null,seq=0;
    function close(){ul.hidden=true;items=[];idx=-1;input.setAttribute('aria-expanded','false');}
    function render(){
      if(!items.length){close();return;}
      ul.innerHTML='';
      items.forEach(function(t,i){var li=document.createElement('li');li.setAttribute('role','option');li.textContent=t;if(i===idx)li.className='on';
        li.addEventListener('mousedown',function(e){e.preventDefault();pick(i);});ul.appendChild(li);});
      var g=document.createElement('li');g.className='g';g.textContent='powered by Google';ul.appendChild(g);
      ul.hidden=false;input.setAttribute('aria-expanded','true');
    }
    function pick(i){input.value=items[i];token=null;close();input.dispatchEvent(new Event('change',{bubbles:true}));}
    function query(){
      var q=input.value.trim(),n=++seq;
      if(q.length<3){close();return;}
      load(cfg.mapsKey).then(function(l){
        if(!token)token=new l.AutocompleteSessionToken();
        return l.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,sessionToken:token,includedRegionCodes:['us'],locationBias:BIAS});
      }).then(function(r){
        if(n!==seq)return;
        items=(r&&r.suggestions||[]).filter(function(s){return s.placePrediction;}).slice(0,5).map(function(s){
          var t=s.placePrediction.text;return String(t&&t.text||t).replace(/, USA$/,'');});
        idx=-1;render();
      }).catch(close);
    }
    input.addEventListener('focus',function(){load(cfg.mapsKey).catch(function(){});},{once:true});
    input.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(query,180);});
    input.addEventListener('keydown',function(e){
      if(ul.hidden)return;
      if(e.key==='ArrowDown'){e.preventDefault();idx=Math.min(idx+1,items.length-1);render();}
      else if(e.key==='ArrowUp'){e.preventDefault();idx=Math.max(idx-1,0);render();}
      else if(e.key==='Enter'&&idx>=0){e.preventDefault();pick(idx);}
      else if(e.key==='Escape'){e.stopPropagation();close();}
    });
    input.addEventListener('blur',function(){setTimeout(close,120);});
  };
})();
