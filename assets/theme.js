(function(){
  var KEY="mazemeadow_theme";
  try{
    var saved=localStorage.getItem(KEY);
    if(saved==="dark"||saved==="light")document.documentElement.setAttribute("data-theme",saved);
  }catch(e){}
  function init(){
    var btn=document.getElementById("themeBtn"); if(!btn)return;
    function label(){
      btn.textContent=document.documentElement.getAttribute("data-theme")==="dark"?"☀ Light":"🌙 Dark";
    }
    label();
    btn.addEventListener("click",function(){
      var next=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";
      document.documentElement.setAttribute("data-theme",next);
      try{localStorage.setItem(KEY,next);}catch(e){}
      label();
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
