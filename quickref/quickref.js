(function(){
  var esc=TC.esc, state={q:"",sec:"all"}, data=null;
  var $=function(id){return document.getElementById(id);};
  function hl(s){
    var h=esc(s).replace(/\b\d+d\d+\b/g,'<span class="dice">$&</span>');
    if(state.q){
      var re=new RegExp("("+state.q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig");
      h=h.replace(/(<[^>]*>)|([^<]+)/g,function(m,tag,txt){return tag?tag:txt.replace(re,"<mark>$1</mark>");});
    }
    return h;
  }
  function flat(it){
    return [it.k,it.v,it.label,it.text,it.bullet,it.num,it.sub].concat(it.kv||[]).concat(
      it.table?[].concat(it.table.head,it.table.rows.reduce(function(a,r){return a.concat(r);},[]),it.table.note):[]
    ).filter(Boolean).join(" ").toLowerCase();
  }
  function tableHtml(t){
    var n=t.head.length, h="<div class='tw'><table><thead><tr>"+t.head.map(function(c){return "<th>"+hl(c)+"</th>";}).join("")+"</tr></thead><tbody>";
    t.rows.forEach(function(r){
      var filled=r.filter(function(c){return c;}).length;
      if(r.length>1 && filled===1 && r[0]) h+="<tr><td class='sh' colspan='"+n+"'>"+hl(r[0])+"</td></tr>";
      else if(r.length<n && r.length>1) h+="<tr>"+r.map(function(c,i){return "<td"+(i===r.length-1?" colspan='"+(n-r.length+1)+"'":"")+">"+hl(c)+"</td>";}).join("")+"</tr>";
      else h+="<tr>"+r.map(function(c){return "<td>"+hl(c)+"</td>";}).join("")+"</tr>";
    });
    h+="</tbody></table></div>";
    if(t.note) h+="<div class='tn'>"+hl(t.note)+"</div>";
    return h;
  }
  function itemsHtml(items){
    var out="",list=null;
    function close(){if(list){out+="</"+list+">";list=null;}}
    function open(t){if(list!==t){close();out+="<"+t+">";list=t;}}
    items.forEach(function(it){
      if(it.num!==undefined){open("ol");out+="<li>"+hl(it.num)+"</li>";return;}
      if(it.bullet!==undefined){open("ul");out+="<li>"+hl(it.bullet)+"</li>";return;}
      close();
      if(it.kv) out+="<div class='kv'><span>"+hl(it.kv[0])+"</span><span>"+hl(it.kv[1])+"</span></div>";
      else if(it.label) out+="<p><b>"+hl(it.label)+".</b> "+hl(it.text)+"</p>";
      else if(it.sub) out+="<div class='sub'>"+hl(it.sub)+"</div>";
      else if(it.table) out+=tableHtml(it.table);
      else out+="<p>"+hl(it.text)+"</p>";
    });
    close();return out;
  }
  function render(){
    var q=state.q.trim().toLowerCase(), html="", shown=0;
    data.sections.forEach(function(s){
      if(state.sec!=="all" && state.sec!==s.id) return;
      s.groups.forEach(function(g){
        var items=g.items;
        if(q){
          var titleHit=(g.title||"").toLowerCase().indexOf(q)>=0;
          if(!titleHit) items=items.filter(function(it){return flat(it).indexOf(q)>=0;});
          if(!items.length) return;
        }
        shown++;
        var wide=items.some(function(it){return it.table && it.table.head.length>=5;});
        html+="<section class='qg"+(wide?" full":"")+"'><h2><span>"+hl(g.title||s.title)+"</span>"+(g.page?"<span class='pg'>"+esc(g.page)+"</span>":"")+"</h2>"+itemsHtml(items)+"</section>";
      });
    });
    $("body").innerHTML=html||"<p class='note'>Nothing matches.</p>";
    $("count").textContent=q?shown+" section"+(shown===1?"":"s")+" match":"";
  }
  function tabs(){
    var el=$("tabs"), opts=[{id:"all",title:"All"}].concat(data.sections.map(function(s){return {id:s.id,title:s.title};}));
    el.innerHTML=opts.map(function(o){return "<button class='chip' role='tab' data-id='"+o.id+"' aria-pressed='"+(o.id===state.sec)+"'>"+esc(o.title)+"</button>";}).join("");
    el.onclick=function(e){var b=e.target.closest("button");if(!b)return;state.sec=b.dataset.id;tabs();render();};
  }
  $("q").addEventListener("input",function(e){state.q=e.target.value;render();});
  var hm=location.hash.match(/^#q=(.*)$/); if(hm){state.q=decodeURIComponent(hm[1]);$("q").value=state.q;}
  fetch("../data/quickref.json").then(function(r){return r.json();}).then(function(d){
    data=d;tabs();render();
    $("foot").textContent="From the Torchcrawl rules Quick Reference Sheet ("+d.source.replace(/\.docx$/,"")+"). Page numbers refer to the rulebook.";
  }).catch(function(){$("body").innerHTML="<p class='note'>Could not load the quick reference.</p>";});
})();
