(function(){
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function inline(s){
    return esc(s).replace(/\b\d+d\d+\b/g,'<span class="dice">$&</span>');
  }
  // Turn plain text (paragraphs separated by newlines, "- " bullets) into HTML.
  function rich(text){
    var out=[],list=null;
    String(text||"").split("\n").forEach(function(line){
      var t=line.trim();
      if(!t){ if(list){out.push("</ul>");list=null;} return; }
      if(/^[-•]\s+/.test(t)){
        if(!list){out.push("<ul>");list=true;}
        out.push("<li>"+inline(t.replace(/^[-•]\s+/,""))+"</li>");
      } else {
        if(list){out.push("</ul>");list=null;}
        out.push("<p>"+inline(t)+"</p>");
      }
    });
    if(list) out.push("</ul>");
    return out.join("");
  }
  function cap(s){return s? s.charAt(0).toUpperCase()+s.slice(1) : s;}
  window.TC={esc:esc,rich:rich,cap:cap};
  if("serviceWorker" in navigator){
    var base=document.currentScript.src.replace(/assets\/common\.js.*$/,"");
    window.addEventListener("load",function(){navigator.serviceWorker.register(base+"sw.js").catch(function(){});});
  }
})();
