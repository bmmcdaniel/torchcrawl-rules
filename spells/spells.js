(function(){
  var $=function(s){return document.querySelector(s);};
  var esc=TC.esc, rich=TC.rich, cap=TC.cap;
  var spells=[], bySlug={}, state={q:"",cls:"",ranks:[],school:""};

  function mkChip(parent,label,on){
    var b=document.createElement("button");
    b.type="button"; b.className="chip"; b.textContent=label; b.setAttribute("aria-pressed","false");
    b.addEventListener("click",on); parent.appendChild(b); return b;
  }
  function chipGroup(id,items,isOn,toggle){
    var el=$(id), btns=[];
    items.forEach(function(it){
      var b=mkChip(el,it.label,function(){ toggle(it.value); sync(); render(); });
      btns.push([b,it.value]);
    });
    el._sync=function(){ btns.forEach(function(p){p[0].setAttribute("aria-pressed",String(isOn(p[1])));}); };
  }
  function sync(){ $("#fClass")._sync(); $("#fRank")._sync(); }

  function score(s,toks){
    var name=s.name.toLowerCase(), hay=s._hay, sc=0;
    for(var i=0;i<toks.length;i++){
      var t=toks[i];
      if(name.indexOf(t)===0) sc+=100; else if(name.indexOf(t)>0) sc+=60;
      else if(hay.indexOf(t)>=0) sc+=10; else return -1;
    }
    return sc;
  }
  function render(){
    var toks=state.q.toLowerCase().split(/\s+/).filter(Boolean), rows=[];
    spells.forEach(function(s){
      if(state.cls && s.cls!==state.cls) return;
      if(state.ranks.length && state.ranks.indexOf(s.rank)<0) return;
      if(state.school && s.school!==state.school) return;
      var sc=toks.length? score(s,toks):0;
      if(sc>=0) rows.push([sc,s]);
    });
    rows.sort(function(a,b){return b[0]-a[0] || a[1].name.localeCompare(b[1].name);});
    $("#count").textContent=rows.length+" of "+spells.length+" spells";
    $("#results").innerHTML=rows.map(function(r){
      var s=r[1], b=s.brief.replace(/\.\.\.$/,"…");
      return '<li><a href="#'+s.slug+'"><div class="row1"><span class="nm">'+esc(s.name)+
        '</span><span class="tag">'+esc(s.cls)+' · Rank '+s.rank+' · '+esc(cap(s.school))+
        '</span></div><div class="brief">'+esc(b)+'</div></a></li>';
    }).join("");
  }

  function section(cls,title,text){
    if(!text) return "";
    return '<section class="sec '+cls+'"><h3>'+title+'</h3>'+rich(text)+'</section>';
  }
  function fact(k,v){ return v? '<tr><th>'+k+'</th><td>'+v+'</td></tr>':""; }
  function detail(s){
    var comps=[s.verbal&&"Verbal",s.somatic&&"Somatic"].filter(Boolean).join(", ")||"None";
    var school=cap(s.school)+(s.subschool? " ("+esc(s.subschool)+")":"");
    var h='<a class="back" href="#">← Back to results</a>'+
      '<h1>'+esc(s.name)+'</h1><p class="meta">'+esc(s.cls)+' · Rank '+s.rank+' · '+school+'</p>'+
      '<table class="facts">'+
        fact("Casting time",esc(s.casting_time))+fact("Range",esc(s.range))+
        fact("Duration",esc(s.duration)+(s.concentration?" (concentration)":""))+
        fact("Components",comps)+fact("Focus",esc(s.focus))+fact("Material cost",esc(s.cost))+
      '</table>'+
      section("","Casting",s.initiation)+
      section("", s.auto_success? "Effect (automatic success)":"Success",s.success)+
      section("crit-s","Critical success",s.crit_success)+
      section("fail","Failure",s.failure)+
      section("crit-f","Critical failure",s.crit_failure);
    if(s.higher.length){
      h+='<section class="sec"><h3>Higher ranks</h3><table class="facts">'+
        s.higher.map(function(x){return '<tr><th>Rank '+x.rank+'</th><td>'+esc(x.text)+'</td></tr>';}).join("")+
        '</table></section>';
    }
    h+=section("","Notes",s.notes);
    if(s.flavor) h+='<section class="sec"><p class="note">'+esc(s.flavor)+'</p></section>';
    return h;
  }

  function route(){
    var slug=decodeURIComponent(location.hash.slice(1)), s=bySlug[slug];
    if(s){
      $("#detailView").innerHTML=detail(s); $("#detailView").hidden=false; $("#listView").hidden=true;
      document.title=s.name+" - Torchcrawl Rules"; window.scrollTo(0,0);
    } else {
      $("#detailView").hidden=true; $("#listView").hidden=false; document.title="Spells - Torchcrawl Rules";
    }
  }

  fetch("../data/spells.json").then(function(r){return r.json();}).then(function(d){
    spells=d.spells;
    spells.forEach(function(s){
      bySlug[s.slug]=s;
      s._hay=[s.name,s.cls,s.school,s.subschool,s.brief,s.initiation,s.success,s.crit_success,
              s.failure,s.crit_failure,s.notes,s.focus,s.cost].join(" ").toLowerCase();
    });
    var classes=[]; spells.forEach(function(s){ if(classes.indexOf(s.cls)<0) classes.push(s.cls); });
    var ranks=[]; spells.forEach(function(s){ if(ranks.indexOf(s.rank)<0) ranks.push(s.rank); });
    ranks.sort(function(a,b){return a-b;});
    chipGroup("#fClass",classes.map(function(c){return {label:c,value:c};}),
      function(v){return state.cls===v;},function(v){state.cls=(state.cls===v?"":v);});
    chipGroup("#fRank",ranks.map(function(r){return {label:String(r),value:r};}),
      function(v){return state.ranks.indexOf(v)>=0;},
      function(v){var i=state.ranks.indexOf(v); if(i>=0) state.ranks.splice(i,1); else state.ranks.push(v);});
    var schools=[]; spells.forEach(function(s){ if(s.school && schools.indexOf(s.school)<0) schools.push(s.school); });
    schools.sort().forEach(function(sc){
      var o=document.createElement("option"); o.value=sc; o.textContent=cap(sc); $("#fSchool").appendChild(o);
    });
    $("#fSchool").addEventListener("change",function(e){state.school=e.target.value;render();});
    $("#q").addEventListener("input",function(e){state.q=e.target.value;render();});
    $("#foot").textContent="Source: "+d.meta.source+" · data built "+d.meta.generated;
    sync(); render(); route();
    window.addEventListener("hashchange",route);
  }).catch(function(){ $("#count").textContent="Could not load spell data."; });
})();
