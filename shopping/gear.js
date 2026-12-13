(function(){
  var $=function(s){return document.querySelector(s);};
  var esc=TC.esc;
  var items=[], byId={}, cats=[], state={q:"",cat:""}, animalOf={};

  function nodesHtml(ns,terms){
    return (ns||[]).map(function(n){
      var h=hl(n.s||"",terms);
      if(n.href) h='<a href="'+esc(n.href)+'">'+h+'</a>';
      if(n.b) h="<b>"+h+"</b>";
      if(n.i) h="<i>"+h+"</i>";
      return h;
    }).join("");
  }
  function hl(s,terms){
    function plain(t){return esc(t).replace(/\b\d+d\d+\b/g,'<span class="dice">$&</span>').replace(/\n/g,"<br>");}
    if(!terms||!terms.length) return plain(s);
    var re=new RegExp("("+terms.map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}).join("|")+")","ig");
    return s.split(re).map(function(seg,i){return i%2?"<mark>"+esc(seg)+"</mark>":plain(seg);}).join("");
  }
  function listHtml(list,terms){
    var out="",st=[];
    list.forEach(function(it){
      var l=it.l,tag=it.o?"ol":"ul";
      while(st.length>l+1){out+="</li></"+st.pop()+">";}
      if(st.length===l+1){out+="</li>";} else {while(st.length<l+1){out+="<"+tag+">";st.push(tag);}}
      out+="<li>"+nodesHtml(it.n,terms);
    });
    while(st.length){out+="</li></"+st.pop()+">";}
    return out;
  }
  function blocksHtml(bl,terms){
    return (bl||[]).map(function(b){
      if(b.p) return "<p>"+nodesHtml(b.p,terms)+"</p>";
      if(b.list) return listHtml(b.list,terms);
      return "";
    }).join("");
  }
  function plainOf(ns){return (ns||[]).map(function(n){return n.s||"";}).join("");}
  function blocksText(bl){
    return (bl||[]).map(function(b){
      if(b.p) return plainOf(b.p);
      if(b.list) return b.list.map(function(i){return plainOf(i.n);}).join(" ");
      return "";
    }).join(" ");
  }
  function slotsText(s){ return (s==="1"||s==="\u00BD")?s+" slot":s+" slots"; }
  function stat(it,k){var r=(it.stats||[]).filter(function(x){return x[0]===k;})[0];return r?r[1]:"";}

  function statLine(it){
    var p=[];
    var d=stat(it,"Damage")||stat(it,"Armor Class"); if(d) p.push(d);
    if(it.slots&&it.slots!=="-") p.push(slotsText(it.slots));
    if(it.cost) p.push(it.cost);
    if(it.avail) p.push(it.avail);
    if(!p.length){ var n=stat(it,"Notes")||stat(it,"Skills"); if(n) p.push(n); }
    return p.join(" · ");
  }
  function score(it,toks){
    var name=it.name.toLowerCase(), sc=0;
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
        return (line?esc(line)+"<br>":"")+hl((a>0?"…":"")+txt.slice(a,b)+(b<txt.length?"…":""),toks);
      }
    }
    if(it._text && !line) return esc(it._text.slice(0,140));
    return esc(line);
  }
  function render(){
    var toks=state.q.toLowerCase().split(/\s+/).filter(Boolean), rows=[];
    items.forEach(function(it){
      if(state.cat && it.cat!==state.cat) return;
      var sc=toks.length?score(it,toks):0;
      if(sc>=0) rows.push([sc,it]);
    });
    rows.sort(function(a,b){return b[0]-a[0] || cats.indexOf(a[1].cat)-cats.indexOf(b[1].cat) || a[1].name.localeCompare(b[1].name);});
    $("#count").textContent=rows.length+" of "+items.length+" items";
    $("#results").innerHTML=rows.map(function(r){
      var it=r[1];
      return '<li><a href="#'+esc(it.id)+'"><div class="row1"><span class="nm">'+hl(it.name,toks)+'</span><span class="tag">'+esc(it.cat)+
        '</span></div><div class="brief">'+brief(it,toks)+'</div></a></li>';
    }).join("");
  }

  function fact(k,v){return v?'<tr><th>'+esc(k)+'</th><td>'+esc(v)+'</td></tr>':"";}
  function detail(it){
    var h='<a class="back" href="#">← Back to results</a><h1>'+esc(it.name)+'</h1><p class="meta">'+esc(it.cat)+(it.group?" · "+esc(it.group):"")+'</p>';
    var facts=fact("Cost",it.cost)+(it.slots&&it.slots!=="-"?fact("Slots",it.slots):"")+fact("Availability",it.avail);
    (it.stats||[]).forEach(function(s){facts+=fact(s[0],s[1]);});
    if(facts) h+='<table class="facts">'+facts+'</table>';
    if(it.note) h+='<p class="note">'+esc(it.note)+'</p>';
    if(it.desc) h+='<section class="sec"><h3>Description</h3>'+blocksHtml(it.desc)+'</section>';
    if(it.contents){
      h+='<section class="sec"><h3>Contents</h3><table class="facts"><tbody>'+it.contents.map(function(c){
        return '<tr><th>'+esc(c[0])+'</th><td>'+esc(c[1]!=="-"&&c[1]?slotsText(c[1]):"")+(c[2]?" "+esc(c[2]):"")+'</td></tr>';}).join("")+'</tbody></table></section>';
    }
    if(it.props){
      h+='<section class="sec"><h3>Properties</h3>'+it.props.map(function(p){return '<p><b>'+esc(p.name)+'.</b></p>'+blocksHtml(p.blocks);}).join("")+'</section>';
    }
    if(animalOf[it.id]) h+='<p class="note"><a href="../animals/#'+esc(animalOf[it.id])+'">See statistics in Domestic Animals</a></p>';
    h+='<p class="note"><a href="../rules/#/'+esc(it.page)+'">See this section in the rules</a></p>';
    return h;
  }
  function route(){
    var id=decodeURIComponent(location.hash.slice(1)), it=byId[id];
    if(it){
      $("#detailView").innerHTML=detail(it); $("#detailView").hidden=false; $("#listView").hidden=true;
      document.title=it.name+" - Torchcrawl Rules"; window.scrollTo(0,0);
    } else {
      $("#detailView").hidden=true; $("#listView").hidden=false; document.title="Gear - Torchcrawl Rules";
    }
  }

  fetch("../data/animals.json").then(function(r){return r.json();}).then(function(a){a.items.forEach(function(x){if(x.gear_id)animalOf[x.gear_id]=x.id;});}).catch(function(){}).then(function(){return fetch("../data/gear.json");}).then(function(r){return r.json();}).then(function(d){
    items=d.items;
    items.forEach(function(it){
      byId[it.id]=it;
      if(cats.indexOf(it.cat)<0) cats.push(it.cat);
      var statsTxt=(it.stats||[]).map(function(s){return s[0]+" "+s[1];}).join(" ");
      var cont=(it.contents||[]).map(function(c){return c[0];}).join(" ");
      it._text=(blocksText(it.desc)+" "+cont+" "+(it.note||"")+" "+statsTxt).trim();
      it._meta=[it.cat,it.group||"",it.cost||"",it.avail||"",statsTxt].join(" ").toLowerCase();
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
    $("#foot").textContent="Source: "+d.meta.source+" · "+d.meta.count+" items";
    render(); route();
    window.addEventListener("hashchange",route);
  }).catch(function(){ $("#count").textContent="Could not load gear data."; });
})();
