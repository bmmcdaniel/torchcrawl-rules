(function(){
  var esc=TC.esc, $=function(id){return document.getElementById(id);};
  var R=null, gear=[], P={}, readable=[], bm={}, heads={}, units=[], spells=[], qr=null, chapters=[];
  var PLANNED={"Shopping":1,"Services":1,"Retainers":1,"Common Herbs":1};
  var qNow="";
  var SCOPE=document.body.getAttribute("data-scope")||"rules", SS="shopping-and-services";
  function secOf(pg){return pg.chapter_id===SS?"services":"rules";}
  function ph(pg,el,q){return (secOf(pg)===SCOPE?"":"../"+secOf(pg)+"/")+"#/"+pg.id+(el?"/"+el:"")+(q?"?q="+encodeURIComponent(q):"");}

  function isStub(pg){return !pg.blocks.length;}
  function listed(pg){return pg.blocks.length||pg.ext||PLANNED[pg.title];}

  // ---------- inline rendering ----------
  function termsOf(q){return (q||"").toLowerCase().split(/\s+/).filter(function(t){return t.length>0;});}
  function hlText(s,terms){
    function plain(t){return esc(t).replace(/\b\d+d\d+\b/g,'<span class="dice">$&</span>').replace(/\t/g,'<span class="tab"></span>').replace(/\n/g,"<br>");}
    if(!terms.length) return plain(s);
    var re=new RegExp("("+terms.map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}).join("|")+")","ig");
    return s.split(re).map(function(seg,i){return i%2?"<mark>"+esc(seg)+"</mark>":plain(seg);}).join("");
  }
  function refTarget(n){
    var t=bm[n.ref]; if(!t) return null;
    var pg=P[t.page]; if(!pg) return null;
    return {t:t,pg:pg};
  }
  function inl(nodes,terms){
    return nodes.map(function(n){
      if(n.ref){
        var r=refTarget(n);
        var label=n.s;
        if(n.pg){ label=r? (r.t.el&&heads[r.t.el]?heads[r.t.el]:r.pg.title):"section"; }
        if(!r) return esc(label||"");
        var href=r.pg.ext? r.pg.ext : (isStub(r.pg)?null:ph(r.pg,r.t.el));
        if(!href) return esc(label||"");
        return '<a class="xref" href="'+esc(href)+'">'+esc(label||r.pg.title)+'</a>';
      }
      var h=hlText(n.s,terms);
      if(n.href) h='<a href="'+esc(n.href)+'" rel="noopener">'+h+'</a>';
      if(n.b) h="<b>"+h+"</b>";
      if(n.i) h="<i>"+h+"</i>";
      return h;
    }).join("");
  }
  function bmSpans(b){return (b.bm||[]).map(function(x){return '<span id="'+esc(x)+'"></span>';}).join("");}

  // ---------- block rendering ----------
  function listHtml(items,terms){
    var out="",st=[];
    items.forEach(function(it){
      var l=it.l,tag=it.o?"ol":"ul";
      while(st.length>l+1){out+="</li></"+st.pop()+">";}
      if(st.length===l+1){out+="</li>";}
      else{while(st.length<l+1){out+="<"+tag+">";st.push(tag);}}
      out+="<li>"+bmSpans(it)+inl(it.n,terms);
    });
    while(st.length){out+="</li></"+st.pop()+">";}
    return out;
  }
  function labelsFor(pg){
    var m={};
    pg.blocks.forEach(function(b,i){
      if(b.p&&!b.k&&b.p[0]&&b.p[0].b&&b.p[0].s&&b.p[0].s.length<=50){var k=b.p[0].s.trim().toLowerCase();if(!m[k])m[k]="b"+i;}
    });
    return m;
  }
  function tableHtml(t,terms,labels,pgid){
    var ncol=Math.max.apply(null,t.rows.map(function(r){return r.c.reduce(function(a,c){return a+(c.cs||1);},0);}));
    var h="",inHead=false,inBody=false,lead=true;
    t.rows.forEach(function(r,ri){
      var ne=r.c.filter(function(c){return c.n.length&&ptext(c.n);}).length;
      var sub=r.h&&ri>0&&ne<=1;
      var isHead=r.h&&!sub&&lead;
      if(!isHead) lead=false;
      if(isHead){ if(!inHead){h+="<thead>";inHead=true;} }
      else { if(inHead){h+="</thead>";inHead=false;} if(!inBody){h+="<tbody>";inBody=true;} }
      if(sub){ h+='<tr class="sub"><td colspan="'+ncol+'">'+inl(r.c[0].n.length?r.c[0].n:(r.c.filter(function(c){return c.n.length;})[0]||{n:[]}).n,terms)+"</td></tr>"; return; }
      h+="<tr>"+r.c.map(function(c,ci){
        var tag=isHead?"th":"td", body=inl(c.n,terms);
        if(!isHead&&ci===0&&labels){var tx=ptext(c.n).toLowerCase();if(labels[tx])body='<a class="nm" href="#/'+esc(pgid)+'/'+labels[tx]+'">'+body+"</a>";}
        return "<"+tag+(c.cs?' colspan="'+c.cs+'"':"")+(c.rs?' rowspan="'+c.rs+'"':"")+">"+body+"</"+tag+">";
      }).join("")+"</tr>";
    });
    if(inHead)h+="</thead>"; if(inBody)h+="</tbody>";
    var flt=t.rows.length>=12?'<input class="tf" type="search" placeholder="Filter this table" aria-label="Filter this table">':"";
    return flt+'<div class="tw"><table>'+h+"</table></div>";
  }
  function pageHtml(pg,terms){
    var h="",sheet="",labels=labelsFor(pg);
    function flushSheet(){if(sheet){h+='<div class="sheet">'+sheet+"</div>";sheet="";}}
    pg.blocks.forEach(function(b,i){
      var id="b"+i;
      if(b.k!=="sheet") flushSheet();
      if(b.h){
        var lv=b.h<=3?2:3;
        h+='<h'+lv+' class="sec" id="'+esc(b.id)+'"><a class="hl" href="'+esc(ph(pg,b.id))+'" title="Link to this heading">'+esc(b.s)+'</a></h'+lv+'>';
      } else if(b.p){
        if(b.k==="sheet"){sheet+="<div>"+inl(b.p,terms)+"</div>";return;}
        h+='<p id="'+id+'"'+(b.k==="block-normal"?' class="blk"':"")+">"+bmSpans(b)+inl(b.p,terms)+"</p>";
      } else if(b.list){
        h+='<div id="'+id+'" class="lst">'+listHtml(b.list,terms)+"</div>";
      } else if(b.table){
        h+='<div id="'+id+'">'+tableHtml(b.table,terms,labels,pg.id)+"</div>";
      } else if(b.img){
        h+='<img class="fig" src="../data/rules_media/'+esc(b.img)+'" alt="">';
      }
    });
    flushSheet();
    return h;
  }

  // ---------- plain text for search ----------
  function ptext(nodes){return nodes.map(function(n){return n.ref&&n.pg?"":(n.s||"");}).join("").replace(/\s+/g," ").trim();}
  function buildUnits(){
    R.pages.forEach(function(pg){
      units.push({pg:pg.id,el:"",t:(pg.title+" "+pg.chapter),d:pg.title,w:10,kind:"title"});
      pg.blocks.forEach(function(b,i){
        var id="b"+i;
        if(b.h){units.push({pg:pg.id,el:b.id,t:b.s,d:b.s,w:6,kind:"head"});heads[b.id]=b.s;}
        else if(b.p){var s=ptext(b.p);if(s)units.push({pg:pg.id,el:id,t:s,d:s,w:1});}
        else if(b.list){b.list.forEach(function(it){var s=ptext(it.n);if(s)units.push({pg:pg.id,el:id,t:s,d:s,w:1});});}
        else if(b.table){b.table.rows.forEach(function(r){var s=r.c.map(function(c){return ptext(c.n);}).filter(Boolean).join(" | ");if(s)units.push({pg:pg.id,el:id,t:s,d:s,w:1});});}
      });
    });
    (R.index||[]).forEach(function(e){units.push({pg:e.page,el:e.el||"",t:e.term,d:e.term,w:5,kind:"index"});});
    units.forEach(function(u){u.t=u.t.toLowerCase();});
  }

  // ---------- search ----------
  function snippet(u,terms){
    var s=u.d,low=u.t,pos=-1;
    terms.forEach(function(t){var p=low.indexOf(t);if(p>=0&&(pos<0||p<pos))pos=p;});
    var a=Math.max(0,pos-70),b=Math.min(s.length,pos+130);
    var txt=(a>0?"…":"")+s.slice(a,b)+(b<s.length?"…":"");
    return hlText(txt,terms);
  }
  function search(q){
    var terms=termsOf(q); if(!terms.length) return null;
    var byPage={};
    function add(u,mode){
      var p=byPage[u.pg]||(byPage[u.pg]={pg:u.pg,score:0,hits:[]});
      p.score+=u.w; p.hits.push(u);
    }
    units.forEach(function(u){ if(terms.every(function(t){return u.t.indexOf(t)>=0;})) add(u); });
    var pages=Object.keys(byPage).map(function(k){return byPage[k];});
    pages.sort(function(a,b){return b.score-a.score;});
    // spells / quickref
    var sp=spells.filter(function(s){var t=(s.name+" "+(s.brief||"")).toLowerCase();return terms.every(function(x){return t.indexOf(x)>=0;});})
      .sort(function(a,b){var an=a.name.toLowerCase().indexOf(terms[0])>=0?0:1,bn=b.name.toLowerCase().indexOf(terms[0])>=0?0:1;return an-bn||a.name.localeCompare(b.name);}).slice(0,10);
    var gr=gear.filter(function(g){var t=(g.name+" "+g.cat+" "+(g._t||"")).toLowerCase();return terms.every(function(x){return t.indexOf(x)>=0;});})
      .sort(function(a,b){var an=a.name.toLowerCase().indexOf(terms[0])>=0?0:1,bn=b.name.toLowerCase().indexOf(terms[0])>=0?0:1;return an-bn||a.name.localeCompare(b.name);}).slice(0,12);
    var qg=[];
    if(qr) qr.sections.forEach(function(s){s.groups.forEach(function(g){
      var t=JSON.stringify(g).toLowerCase(); if(terms.every(function(x){return t.indexOf(x)>=0;})) qg.push(g.title);});});
    return {terms:terms,pages:pages,spells:sp,gear:gr,qr:qg};
  }
  function targetHref(pg,el,q){
    return ph(P[pg],el,q);
  }
  function searchHtml(q){
    var r=search(q);
    if(!r) return "";
    var h='<h1>Search</h1><p class="meta">Results for <b>'+esc(q)+"</b></p>";
    var n=r.pages.length+r.spells.length+r.qr.length+r.gear.length;
    if(!n) return h+'<p class="note">Nothing found. Try fewer or different words.</p>';
    if(r.pages.length){
      h+='<h2 class="rh">Rules</h2>';
      r.pages.slice(0,25).forEach(function(p){
        var pg=P[p.pg];
        var hits=p.hits.slice().sort(function(a,b){return b.w-a.w;});
        var top=hits[0];
        h+='<div class="res"><a class="rt" href="'+targetHref(pg.id,"",q)+'">'+hlText(pg.title,r.terms)+'</a><span class="ch">'+esc(pg.chapter)+'</span>';
        var shown=0,seen={};
        hits.forEach(function(u){
          if(shown>=3||u.kind==="title"||seen[u.d])return; seen[u.d]=1; shown++;
          h+='<a class="snip" href="'+targetHref(pg.id,u.el,q)+'">'+(u.kind==="head"?"<b>":"")+snippet(u,r.terms)+(u.kind==="head"?"</b>":"")+"</a>";
        });
        h+="</div>";
      });
      if(r.pages.length>25) h+='<p class="note">Showing the best 25 of '+r.pages.length+' sections.</p>';
    }
    if(r.spells.length){
      h+='<h2 class="rh">Spells</h2>';
      r.spells.forEach(function(s){h+='<div class="res"><a class="rt" href="../spells/#'+esc(s.slug)+'">'+hlText(s.name,r.terms)+'</a><span class="ch">'+esc(TC.cap(s.cls||""))+" rank "+esc(String(s.rank))+"</span></div>";});
      h+='<p class="note"><a href="../spells/">Open the full spell search</a></p>';
    }
    if(r.gear.length){
      h+='<h2 class="rh">Gear and Shopping</h2>';
      r.gear.forEach(function(g){h+='<div class="res"><a class="rt" href="../shopping/#'+esc(g.id)+'">'+hlText(g.name,r.terms)+'</a><span class="ch">'+esc(g.cat)+(g.cost?" \u00B7 "+esc(g.cost):"")+"</span></div>";});
      h+='<p class="note"><a href="../shopping/">Open the full gear search</a></p>';
    }
    if(r.qr.length){
      h+='<h2 class="rh">Quick Reference</h2><div class="res">'+r.qr.map(function(t){return '<a class="rt" href="../quickref/#q='+encodeURIComponent(q)+'">'+esc(t)+"</a>";}).join("")+"</div>";
    }
    return h;
  }

  // ---------- sidebar ----------
  function sidebar(cur){
    var h="";
    chapters.forEach(function(c){
      var open=c.pages.some(function(p){return p.id===cur;});
      h+='<details class="ch"'+(open?" open":"")+'><summary>'+esc(c.title)+"</summary><ul>";
      c.pages.forEach(function(pg){
        if(!listed(pg)) return;
        var cls=pg.id===cur?' class="cur"':"";
        if(pg.ext) h+='<li><a'+cls+' href="'+esc(pg.ext)+'">'+esc(pg.title)+' <span class="ext">↗</span></a></li>';
        else if(isStub(pg)) h+='<li><span class="soon">'+esc(pg.title)+" <small>soon</small></span></li>";
        else h+='<li><a'+cls+' href="'+esc(ph(pg))+'">'+esc(pg.title)+"</a></li>";
      });
      h+="</ul></details>";
    });
    $("toc").innerHTML=h;
  }

  // ---------- views ----------
  function home(){
    if(SCOPE==="services"){
      var h='<h1>Shopping and Services</h1><p class="lead">The full rules text for shopping and services. To search items by name, see the <a href="../shopping/">gear catalog</a>. Use the box above, or pick a section.</p><div class="cards">';
      readable.forEach(function(pg){h+='<a class="card" href="'+esc(ph(pg))+'"><h2>'+esc(pg.title)+"</h2></a>";});
      return h+"</div>";
    }
    var h='<h1>Torchcrawl Rules</h1><p class="lead">The Beta 1.75 rules, searchable. Use the box above, or pick a chapter. Gear, herbs, services and retainers are under <a href="../shopping/">Shopping and Services</a> (item search) and <a href="../services/">its full text</a>.</p><div class="cards">';
    chapters.forEach(function(c){
      var first=c.pages.filter(function(p){return !isStub(p);})[0];
      if(!first) return;
      h+='<a class="card" href="'+esc(ph(first))+'"><h2>'+esc(c.title)+'</h2><div class="sub">'+c.pages.filter(listed).length+" sections</div></a>";
    });
    return h+"</div>";
  }
  function pageView(pg,q){
    var terms=termsOf(q), i=readable.indexOf(pg);
    var h='<div class="crumb">'+esc(pg.chapter)+"</div><h1>"+esc(pg.title)+"</h1>";
    if(isStub(pg)){
      if(pg.ext) h+='<p>This part of the rules has its own section: <a href="'+esc(pg.ext)+'">open it</a>.</p>';
      else h+='<p class="note">This section will be published separately; it is not part of the online reader yet.</p>';
      return h;
    }
    h+=pageHtml(pg,terms);
    h+='<nav class="pn">';
    h+=i>0?'<a href="'+esc(ph(readable[i-1]))+'">← '+esc(readable[i-1].title)+"</a>":"<span></span>";
    h+=i<readable.length-1?'<a href="'+esc(ph(readable[i+1]))+'">'+esc(readable[i+1].title)+" →</a>":"<span></span>";
    return h+"</nav>";
  }
  function route(){
    var raw=location.hash.replace(/^#\/?/,""), q="";
    var qi=raw.indexOf("?q="); if(qi>=0){q=decodeURIComponent(raw.slice(qi+3));raw=raw.slice(0,qi);}
    var parts=raw.split("/").filter(Boolean), main=$("view");
    $("drawer").classList.remove("open");
    if(parts[0]==="search"){
      qNow=decodeURIComponent(parts.slice(1).join("/")); $("q").value=qNow;
      main.innerHTML=searchHtml(qNow); sidebar(""); document.title="Search - Torchcrawl Rules"; window.scrollTo(0,0); return;
    }
    if(!parts.length){ main.innerHTML=home(); sidebar(""); document.title=(SCOPE==="services"?"Shopping and Services":"Rules")+" - Torchcrawl"; window.scrollTo(0,0); return; }
    var pg=P[parts[0]];
    if(pg&&secOf(pg)!==SCOPE){ location.replace(ph(pg,parts[1],q)); return; }
    if(!pg){ main.innerHTML='<h1>Not found</h1><p><a href="#/">Back to contents</a></p>'; sidebar(""); return; }
    main.innerHTML=pageView(pg,q); sidebar(pg.id); document.title=pg.title+" - Torchcrawl Rules";
    var el=parts[1]&&document.getElementById(parts[1]);
    if(el){ el.scrollIntoView(); el.classList.add("flash"); }
    else { var m=main.querySelector("mark"); if(m&&q) m.scrollIntoView({block:"center"}); else window.scrollTo(0,0); }
  }

  // ---------- start ----------
  function get(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();});}
  Promise.all([get("../data/rules.json"),get("../data/spells.json").catch(function(){return null;}),get("../data/quickref.json").catch(function(){return null;}),get("../data/gear.json").catch(function(){return null;})])
  .then(function(a){
    R=a[0]; spells=a[1]?a[1].spells:[]; qr=a[2]; gear=a[3]?a[3].items:[];
    gear.forEach(function(g){g._t=((g.desc||[]).map(function(b){return (b.p||[]).map(function(n){return n.s||"";}).join("");}).join(" "))+" "+(g.contents||[]).map(function(c){return c[0];}).join(" ");});
    R.pages.forEach(function(p){P[p.id]=p;}); bm=R.bookmarks;
    var cm={};
    R.pages.forEach(function(p){
      if(!cm[p.chapter_id]){cm[p.chapter_id]={title:p.chapter,pages:[]};chapters.push(cm[p.chapter_id]);}
      cm[p.chapter_id].pages.push(p);
      if(!isStub(p)&&secOf(p)===SCOPE) readable.push(p);
    });
    chapters=chapters.filter(function(c){return c.pages.some(listed)&&(c.pages[0].chapter_id===SS)===(SCOPE==="services");});
    buildUnits();
    $("foot").textContent="From "+R.meta.source.replace(/\.docx$/,"")+". Generated automatically from the rules document.";
    route();
  }).catch(function(){ $("view").innerHTML='<p class="note">Could not load the rules.</p>'; });

  document.addEventListener("input",function(e){
    if(!e.target.classList||!e.target.classList.contains("tf")) return;
    var q=e.target.value.trim().toLowerCase(), tb=e.target.nextElementSibling.querySelector("table");
    Array.prototype.forEach.call(tb.querySelectorAll("tbody tr"),function(tr){
      var show=!q||(!tr.classList.contains("sub")&&tr.textContent.toLowerCase().indexOf(q)>=0);
      tr.style.display=show?"":"none";
    });
  });
  window.addEventListener("hashchange",route);
  $("sform").addEventListener("submit",function(e){e.preventDefault();var v=$("q").value.trim();location.hash=v?"#/search/"+encodeURIComponent(v):"#/";});
  var t;$("q").addEventListener("input",function(){clearTimeout(t);var v=$("q").value.trim();t=setTimeout(function(){if(v.length>=2)location.hash="#/search/"+encodeURIComponent(v);},350);});
  $("menu").addEventListener("click",function(){$("drawer").classList.toggle("open");});
  document.addEventListener("keydown",function(e){if(e.key==="/"&&document.activeElement.tagName!=="INPUT"){e.preventDefault();$("q").focus();}});
})();
