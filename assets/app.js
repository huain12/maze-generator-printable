/* MazeMeadow — printable maze generator.
   Real maze generation: recursive backtracker (depth-first search) carves a
   perfect maze (exactly one path between any two cells). Shapes are masks
   over the grid; the spanning tree only visits cells inside the mask, so
   circle/diamond mazes stay fully connected. Solution = BFS shortest path. */
(function(){
"use strict";
var SMARTLINK="https://asiafilm.org/4/a94b6b0340372cd20a1033f086a19c17";

function mulberry32(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

function inMask(shape,x,y,cols,rows){
  if(shape==="circle"){
    var cx=(cols-1)/2, cy=(rows-1)/2;
    var dx=(x-cx)/Math.max(cx,1), dy=(y-cy)/Math.max(cy,1);
    return dx*dx+dy*dy<=1.02;
  }
  if(shape==="diamond"){
    var cx2=(cols-1)/2, cy2=(rows-1)/2;
    return Math.abs(x-cx2)/Math.max(cx2,1)+Math.abs(y-cy2)/Math.max(cy2,1)<=1.02;
  }
  return true; /* rectangle */
}

/* Returns {cols,rows,cells,start,finish,shape}
   cells[y][x] = {x,y,inside,walls:{n,e,s,w}} walls true = wall present */
function generateMaze(cols,rows,shape,seed){
  cols=Math.max(4,Math.min(60,cols|0)); rows=Math.max(4,Math.min(60,rows|0));
  shape=shape||"rectangle";
  var rand=mulberry32((seed==null?Math.floor(Math.random()*1e9):seed)>>>0);
  var cells=[],y,x;
  for(y=0;y<rows;y++){var row=[];for(x=0;x<cols;x++){
    row.push({x:x,y:y,inside:inMask(shape,x,y,cols,rows),visited:false,
      walls:{n:true,e:true,s:true,w:true}});
  }cells.push(row);}
  /* start = first inside cell scanning top-left; finish = last inside cell */
  var start=null,finish=null;
  for(y=0;y<rows;y++)for(x=0;x<cols;x++)if(cells[y][x].inside){if(!start)start=cells[y][x];finish=cells[y][x];}
  var DIRS=[{dx:0,dy:-1,wall:"n",opp:"s"},{dx:1,dy:0,wall:"e",opp:"w"},
            {dx:0,dy:1,wall:"s",opp:"n"},{dx:-1,dy:0,wall:"w",opp:"e"}];
  var stack=[start]; start.visited=true;
  while(stack.length){
    var cur=stack[stack.length-1];
    var options=[];
    for(var i=0;i<DIRS.length;i++){var d=DIRS[i],nx=cur.x+d.dx,ny=cur.y+d.dy;
      if(nx<0||ny<0||nx>=cols||ny>=rows)continue;
      var nb=cells[ny][nx];
      if(nb.inside&&!nb.visited)options.push({d:d,nb:nb});
    }
    if(!options.length){stack.pop();continue;}
    var pick=options[Math.floor(rand()*options.length)];
    cur.walls[pick.d.wall]=false; pick.nb.walls[pick.d.opp]=false;
    pick.nb.visited=true; stack.push(pick.nb);
  }
  return {cols:cols,rows:rows,shape:shape,cells:cells,
    start:{x:start.x,y:start.y},finish:{x:finish.x,y:finish.y}};
}

/* BFS shortest path start -> finish; returns array of {x,y} or null */
function solveMaze(maze){
  var cols=maze.cols,rows=maze.rows,cells=maze.cells;
  var key=function(x,y){return y*cols+x;};
  var prev={},seen={},queue=[maze.start];
  seen[key(maze.start.x,maze.start.y)]=true;
  var DIRS=[{dx:0,dy:-1,wall:"n"},{dx:1,dy:0,wall:"e"},{dx:0,dy:1,wall:"s"},{dx:-1,dy:0,wall:"w"}];
  while(queue.length){
    var cur=queue.shift();
    if(cur.x===maze.finish.x&&cur.y===maze.finish.y){
      var path=[cur],k=key(cur.x,cur.y);
      while(prev[k]){path.unshift(prev[k]);k=key(prev[k].x,prev[k].y);}
      return path;
    }
    var cell=cells[cur.y][cur.x];
    for(var i=0;i<DIRS.length;i++){var d=DIRS[i];
      if(cell.walls[d.wall])continue;
      var nx=cur.x+d.dx,ny=cur.y+d.dy;
      if(nx<0||ny<0||nx>=cols||ny>=rows)continue;
      if(!cells[ny][nx].inside||seen[key(nx,ny)])continue;
      seen[key(nx,ny)]=true; prev[key(nx,ny)]=cur; queue.push({x:nx,y:ny});
    }
  }
  return null;
}

if(typeof module!=="undefined"&&module.exports){
  module.exports={generateMaze:generateMaze,solveMaze:solveMaze,inMask:inMask};
}
if(typeof document==="undefined")return;

/* ---------------- browser UI ---------------- */
function $(id){return document.getElementById(id);}
var LEVELS={easy:{cols:10,rows:8,label:"Easy"},
            medium:{cols:16,rows:12,label:"Medium"},
            hard:{cols:24,rows:18,label:"Hard"},
            expert:{cols:34,rows:26,label:"Expert"}};
var THEMES={indigo:{wall:"#2b2a6b",path:"#ff7a1a",start:"#1a9e54",finish:"#e63946",paper:"#ffffff"},
            forest:{wall:"#1e5631",path:"#f2b705",start:"#1a9e54",finish:"#e63946",paper:"#fffdf4"},
            berry:{wall:"#7c2d5e",path:"#12b5a5",start:"#1a9e54",finish:"#e63946",paper:"#fffafd"},
            mono:{wall:"#222222",path:"#888888",start:"#222222",finish:"#222222",paper:"#ffffff"}};
var state={level:"easy",shape:"rectangle",cols:10,rows:8,theme:"indigo",
           showSolution:false,maze:null,seed:Math.floor(Math.random()*1e9)};

function drawMaze(canvas,forPrint){
  var maze=state.maze; if(!maze)return;
  var title=($("mazeTitle")?$("mazeTitle").value.trim():"")||"Can you find the way out?";
  var name=($("childName")?$("childName").value.trim():"");
  var th=THEMES[state.theme];
  var cell=Math.max(14,Math.floor(880/Math.max(maze.cols,maze.rows)));
  var W=maze.cols*cell, H=maze.rows*cell;
  var pad=36, headH=name?118:92, footH=44;
  canvas.width=W+pad*2; canvas.height=H+headH+footH;
  var ctx=canvas.getContext("2d");
  ctx.fillStyle=th.paper; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle="#22223a"; ctx.textAlign="center";
  ctx.font="bold 34px Georgia,serif";
  ctx.fillText(title,canvas.width/2,48,canvas.width-40);
  ctx.font="20px Verdana,sans-serif"; ctx.fillStyle="#5a5a72";
  var sub=LEVELS[state.level]?LEVELS[state.level].label+" maze":"Custom maze";
  ctx.fillText(sub+"  •  "+maze.cols+" × "+maze.rows,canvas.width/2,78);
  if(name){ctx.fillStyle="#22223a";ctx.font="bold 22px Verdana,sans-serif";
    ctx.fillText("Name: "+name,canvas.width/2,108,canvas.width-40);}
  var ox=pad, oy=headH;
  /* solution path under walls */
  if(state.showSolution){
    var path=solveMaze(maze);
    if(path&&path.length>1){
      ctx.strokeStyle=th.path; ctx.lineWidth=Math.max(3,cell*0.34);
      ctx.lineCap="round"; ctx.lineJoin="round"; ctx.beginPath();
      path.forEach(function(p,i){
        var px=ox+(p.x+0.5)*cell, py=oy+(p.y+0.5)*cell;
        if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      });
      ctx.stroke();
    }
  }
  /* walls */
  ctx.strokeStyle=th.wall; ctx.lineWidth=Math.max(2.5,cell*0.11); ctx.lineCap="round";
  ctx.beginPath();
  for(var y=0;y<maze.rows;y++)for(var x=0;x<maze.cols;x++){
    var c=maze.cells[y][x]; if(!c.inside)continue;
    var x0=ox+x*cell,y0=oy+y*cell,x1=x0+cell,y1=y0+cell;
    if(c.walls.n){ctx.moveTo(x0,y0);ctx.lineTo(x1,y0);}
    if(c.walls.w){ctx.moveTo(x0,y0);ctx.lineTo(x0,y1);}
    if(c.walls.e){ctx.moveTo(x1,y0);ctx.lineTo(x1,y1);}
    if(c.walls.s){ctx.moveTo(x0,y1);ctx.lineTo(x1,y1);}
  }
  ctx.stroke();
  /* start / finish markers */
  function marker(p,color,label){
    var px=ox+(p.x+0.5)*cell, py=oy+(p.y+0.5)*cell, r=Math.max(7,cell*0.34);
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(px,py,r,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="#ffffff"; ctx.font="bold "+Math.max(10,r)+"px Verdana,sans-serif";
    ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(label,px,py+1);
    ctx.textBaseline="alphabetic";
  }
  marker(maze.start,th.start,"S");
  marker(maze.finish,th.finish,"★");
  ctx.fillStyle="#5a5a72"; ctx.font="17px Verdana,sans-serif"; ctx.textAlign="center";
  ctx.fillText("Start at S and reach the star. Good luck!",
    canvas.width/2,oy+H+30,canvas.width-40);
}

function regenerate(newSeed){
  if(newSeed)state.seed=Math.floor(Math.random()*1e9);
  state.maze=generateMaze(state.cols,state.rows,state.shape,state.seed);
  drawMaze($("mazeCanvas"));
  var info=$("mazeInfo");
  if(info){var p=solveMaze(state.maze);
    info.textContent="Maze ready: "+state.cols+" × "+state.rows+" "+state.shape+
      (p?" • solution path "+p.length+" steps":"");}
}
function setLevel(level){
  if(!LEVELS[level])return;
  state.level=level; state.cols=LEVELS[level].cols; state.rows=LEVELS[level].rows;
  if($("colsRange")){$("colsRange").value=state.cols;$("colsVal").textContent=state.cols;}
  if($("rowsRange")){$("rowsRange").value=state.rows;$("rowsVal").textContent=state.rows;}
  document.querySelectorAll("[data-level]").forEach(function(b){
    b.classList.toggle("active",b.getAttribute("data-level")===level);});
  regenerate(true);
}

/* download ad gate: Step 1 ad opens, then Step 2 download activates.
   Gate resets on every download. Print is not gated. */
var pendingDownload=null;
function openGate(kind){pendingDownload=kind;$("gateModal").classList.add("open");
  $("gateStep2").disabled=true;
  $("gateStep2").textContent="Step 2: Download "+kind.toUpperCase();}
function closeGate(){$("gateModal").classList.remove("open");pendingDownload=null;}
function doDownload(){
  var kind=pendingDownload; closeGate(); if(!kind)return;
  var canvas=$("mazeCanvas");
  if(kind==="png"){
    var a=document.createElement("a");
    a.href=canvas.toDataURL("image/png"); a.download="maze-worksheet.png"; a.click();
  }else if(kind==="pdf"){
    if(window.jspdf&&window.jspdf.jsPDF){
      var pdf=new window.jspdf.jsPDF({orientation:canvas.width>canvas.height?"landscape":"portrait",
        unit:"pt",format:"letter"});
      var pw=pdf.internal.pageSize.getWidth(), ph=pdf.internal.pageSize.getHeight();
      var scale=Math.min((pw-48)/canvas.width,(ph-48)/canvas.height);
      pdf.addImage(canvas.toDataURL("image/png"),"PNG",
        (pw-canvas.width*scale)/2,(ph-canvas.height*scale)/2,
        canvas.width*scale,canvas.height*scale);
      pdf.save("maze-worksheet.pdf");
    }else{window.print();}
  }
}
function printMaze(){
  var canvas=$("mazeCanvas");
  var w=window.open("","_blank");
  if(!w){window.print();return;}
  w.document.write("<title>Print maze</title><style>body{margin:0;text-align:center}img{max-width:100%}</style>"+
    "<img src='"+canvas.toDataURL("image/png")+"' onload='setTimeout(function(){window.print()},150)'>");
  w.document.close();
}

function init(){
  if(!$("mazeCanvas"))return;
  document.querySelectorAll("[data-level]").forEach(function(b){
    b.addEventListener("click",function(){setLevel(b.getAttribute("data-level"));});});
  document.querySelectorAll("[data-shape]").forEach(function(b){
    b.addEventListener("click",function(){
      state.shape=b.getAttribute("data-shape");
      document.querySelectorAll("[data-shape]").forEach(function(x){
        x.classList.toggle("active",x===b);});
      regenerate(true);});});
  if($("colsRange"))$("colsRange").addEventListener("input",function(){
    state.cols=+this.value;$("colsVal").textContent=this.value;state.level="custom";regenerate(false);});
  if($("rowsRange"))$("rowsRange").addEventListener("input",function(){
    state.rows=+this.value;$("rowsVal").textContent=this.value;state.level="custom";regenerate(false);});
  if($("themeSelect"))$("themeSelect").addEventListener("change",function(){
    state.theme=this.value;drawMaze($("mazeCanvas"));});
  if($("solutionToggle"))$("solutionToggle").addEventListener("change",function(){
    state.showSolution=this.checked;drawMaze($("mazeCanvas"));});
  ["mazeTitle","childName"].forEach(function(id){
    if($(id))$(id).addEventListener("input",function(){drawMaze($("mazeCanvas"));});});
  if($("newMazeBtn"))$("newMazeBtn").addEventListener("click",function(){regenerate(true);});
  if($("printBtn"))$("printBtn").addEventListener("click",printMaze);
  if($("pdfBtn"))$("pdfBtn").addEventListener("click",function(){openGate("pdf");});
  if($("pngBtn"))$("pngBtn").addEventListener("click",function(){openGate("png");});
  if($("gateStep1"))$("gateStep1").addEventListener("click",function(){
    window.open(SMARTLINK,"_blank","noopener");$("gateStep2").disabled=false;});
  if($("gateStep2"))$("gateStep2").addEventListener("click",doDownload);
  if($("gateClose"))$("gateClose").addEventListener("click",closeGate);
  if($("gateModal"))$("gateModal").addEventListener("click",function(e){
    if(e.target===this)closeGate();});
  /* preset from ?level=easy|medium|hard|expert&shape=circle */
  var q=new URLSearchParams(window.location.search);
  var shape=q.get("shape");
  if(shape&&["rectangle","circle","diamond"].indexOf(shape)>=0){
    state.shape=shape;
    document.querySelectorAll("[data-shape]").forEach(function(x){
      x.classList.toggle("active",x.getAttribute("data-shape")===shape);});
  }
  var level=q.get("level");
  if(level&&LEVELS[level])setLevel(level);else setLevel("easy");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
