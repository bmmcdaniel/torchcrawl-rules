(function(){
  var $=function(s){return document.querySelector(s);};
  var esc=TC.esc;
  var items=[], byId={}, cats=[], state={q:"",cat:""};
  var AB=[["Str","Str"],["Dex","Dex"],["Int","Int"],["Hrt","Hrt"],["Luck","Luck"]];

  function hl(s,terms){
    function plain(t){return esc(t).replace(/\b\d+d\d+\b/g,'<span class="dice">$&</span>');}
    if(!terms||!terms.length) return plain(s);
    var re=new RegExp("("+terms.map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}).join("|")+")","ig");
    return s.split(re).map(function(seg,i){return i%2?"<mark>"+esc(seg)+"</mark>":plain(seg);}).join("");
  }
  function stat(it,k){var r=(it.stats||[]).filter(function(x){return x[0]===k;})[0];return r?r[1]:"";}
  function statLine(it){
    var p=["Level "+it.level];
    var ac=stat(it,"AC"), hp=stat(it,"Hit Points"), mv=stat(it,"Move");
    if(ac) p.push("AC "+ac); if(hp) p.push(hp+" HP"); if(mv) p.push(mv);
    return p.join(" · ");
  }
  function textOf(it){
    var t=[it.aka||"",it.size||"",it.senses||"",it.skills||"",it.disposition||"",it.tactics||"",it.type||"",(it.notes||[]).join(" "),(it.samples||[]).join(" ")];
    (it.special||[]).concat(it.actions||[]).forEach(function(r){t.push((r.name||"")+" "+r.text);});
    (it.encounter||[]).forEach(function(r){t.push(r[0]+" "+r[1]);});
    return t.join(" ").replace(/\s+/g," ").trim();
  }
  function score(it,toks){
    var name=it.name.toLowerCase()+" "+(it.aka||"").toLowerCase(), sc=0;
    for(var i=0;i<toks.length;i++){
      var t=toks[i];
      if(name.indexOf(t)===0) sc+=100;
      else if(name.split(/[^a-z']+/).indexOf(t)>=0) sc+=80;
      else if(name.indexOf(t)>0) sc+=60;
      else if(it._meta.indexOf(t)>=0) sc+=30;
      else if(it._hay.indexOf(t)>=0) sc+=10;
      else return -1;
    }
    return sc;
  }
  function brief(it,toks){
    var line=statLine(it), name=it.name.toLowerCase();
    if(toks.length && !toks.every(function(t){return name.indexOf(t)>=0;})){
      var txt=it._text, low=txt.toLowerCase(), pos=-1;
      toks.forEach(function(t){var p=low.indexOf(t);if(p>=0&&(pos<0||p<pos))pos=p;});
      if(pos>=0){
        var a=Math.max(0,pos-60), b=Math.min(txt.length,pos+110);
        return esc(line)+"<br>"+hl((a>0?"…":"")+txt.slice(a,b)+(b<txt.length?"…":""),toks);
      }
    }
    return esc(line);
  }
  function render(){
    var toks=state.q.toLowerCase().split(/\s+/).filter(Boolean), rows=[];
    items.forEach(function(it){
      if(state.cat && it.cat!==state.cat) return;
      var sc=toks.length?score(it,toks):0;
      if(sc>=0) rows.push([sc,it]);
    });
    rows.sort(function(a,b){return b[0]-a[0] || cats.indexOf(a[1].cat)-cats.indexOf(b[1].cat) || a[1].order-b[1].order;});
    $("#count").textContent=rows.length+" of "+items.length+" animals";
    $("#results").innerHTML=rows.map(function(r){
      var it=r[1];
      return '<li><a href="#'+esc(it.id)+'"><div class="row1"><span class="nm">'+hl(it.name,toks)+'</span><span class="tag">'+esc(it.cat)+
        '</span></div><div class="brief">'+brief(it,toks)+'</div></a></li>';
    }).join("");
  }
  function fact(k,v){return v?'<tr><th>'+esc(k)+'</th><td>'+esc(v)+'</td></tr>':"";}
  function rowsHtml(rows){
    return rows.map(function(r){return '<p>'+(r.name?'<b>'+esc(r.name)+'.</b> ':"")+hl(r.text,[])+'</p>';}).join("");
  }
  function detail(it){
    var h='<a class="back" href="#">← Back to results</a><h1>'+esc(it.name)+'</h1><p class="meta">Level '+esc(it.level)+" · "+esc(it.type)+" · "+esc(it.cat)+(it.aka?" · Also known as "+esc(it.aka):"")+'</p>';
    var ab=it.abilities||{};
    h+='<table class="facts abil"><tbody><tr>'+AB.map(function(a){var v=ab[a[0]];return '<th>'+a[1]+'</th>';}).join("")+'</tr><tr>'+
      AB.map(function(a){var v=ab[a[0]];return '<td>'+(v?v[0]+" <small>("+esc(v[1])+")</small>":"–")+'</td>';}).join("")+'</tr></tbody></table>';
    var f=""; (it.stats||[]).forEach(function(s){f+=fact(s[0],s[1]);});
    f+=fact("Size",it.size)+fact("Senses",it.senses)+fact("Skills",it.skills);
    if(it.gear_id){
      f+='<tr><th>Cost</th><td>'+esc(it.cost||"–")+(it.avail?" · "+esc(it.avail):"")+' · <a href="../shopping/#'+esc(it.gear_id)+'">see in Gear</a></td></tr>';
    }
    h+='<table class="facts" style="margin-top:12px">'+f+'</table>';
    if((it.special||[]).length) h+='<section class="sec"><h3>Special abilities</h3>'+rowsHtml(it.special)+'</section>';
    if((it.actions||[]).length) h+='<section class="sec"><h3>Actions</h3>'+rowsHtml(it.actions)+'</section>';
    if(it.disposition||it.tactics){
      h+='<section class="sec"><h3>Behavior</h3>'+(it.disposition?'<p><b>Disposition.</b> '+esc(it.disposition)+'</p>':"")+(it.tactics?'<p><b>Tactics.</b> '+esc(it.tactics)+'</p>':"")+'</section>';
    }
    if((it.encounter||[]).length){
      h+='<section class="sec"><h3>Encounter</h3><table class="facts"><tbody>'+it.encounter.map(function(r){return fact(r[0],r[1]);}).join("")+'</tbody></table></section>';
    }
    if((it.samples||[]).length) h+='<section class="sec"><h3>Sample encounters</h3><ul>'+it.samples.map(function(s){return '<li>'+esc(s)+'</li>';}).join("")+'</ul></section>';
    if((it.notes||[]).length) h+='<section class="sec"><h3>Notes</h3>'+it.notes.map(function(s){return '<p>'+esc(s)+'</p>';}).join("")+'</section>';
    return h;
  }
  function route(){
    var id=decodeURIComponent(location.hash.slice(1)), it=byId[id];
    if(it){
      $("#detailView").innerHTML=detail(it); $("#detailView").hidden=false; $("#listView").hidden=true;
      document.title=it.name+" - Torchcrawl Rules"; window.scrollTo(0,0);
    } else {
      $("#detailView").hidden=true; $("#listView").hidden=false; document.title="Domestic Animals - Torchcrawl Rules";
    }
  }
  fetch("../data/animals.json").then(function(r){return r.json();}).then(function(d){
    items=d.items;
    items.forEach(function(it,i){
      it.order=i; byId[it.id]=it;
      if(cats.indexOf(it.cat)<0) cats.push(it.cat);
      it._text=textOf(it);
      it._meta=[it.cat,it.type,it.group,it.size||""].join(" ").toLowerCase();
      it._hay=it._text.toLowerCase();
    });
    var el=$("#fCat");
    cats.forEach(function(c){
      var b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=c; b.setAttribute("aria-pressed","false");
      b.addEventListener("click",function(){state.cat=(state.cat===c?"":c);
        Array.prototype.forEach.call(el.querySelectorAll("button"),function(x){x.setAttribute("aria-pressed",String(x.textContent===state.cat));});render();});
      el.appendChild(b);
    });
    $("#q").addEventListener("input",function(e){state.q=e.target.value;render();});
    $("#foot").textContent="Source: "+d.meta.source+" · "+d.meta.count+" animals";
    render(); route();
    window.addEventListener("hashchange",route);
  }).catch(function(){ $("#count").textContent="Could not load animal data."; });
})();
