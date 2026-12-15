"use strict";
// MedSegHarness public viewer. Everything here is a display image or a caption.
// Each figure is assembled from WebP bitmaps. No inference service is needed.
(() => {
  const $=id=>document.getElementById(id),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
  const txt=(id,v)=>{$(id).textContent=v};
  const pressed=(el,state)=>el.setAttribute("aria-pressed",String(state));
  const ui=(type,content,cls)=>{
    const el=document.createElement(type);
    if(cls)el.className=cls;
    if(content!=null)el.textContent=content;
    return el;
  };
  function button(label,fn,cls){
    const b=ui("button",label,cls);
    b.type="button";b.addEventListener("click",fn);return b;
  }
  const names={sol:"OpenAI GPT-6.1 Sol",hy:"Tencent Hy4 flash",luna:"OpenAI GPT-6 Luna",agent:"MedSAM-Agent"};
  const labels={sol:"GPT-6.1 Sol",hy:"Hy4 flash",luna:"GPT-6 Luna",agent:"MedSAM-Agent"};
  const policy={D0:"Target only",D1:"Fixed context",D2:"Precommitted",D3:"Sequential",D4:"Indexed replay",target:"Target only",fixed:"Fixed context",active:"Active context","official-512":"Released policy"};
  const codes=["D0","D1","D2","D3","D4"],policies=["target","fixed","active"];
  const state={letter:"A",task:"direct",model:"sol",direct:"D1",interactive:"active",view:0,version:null,full:false,expert:true,prediction:true,action:false};
  const cases=JSON.parse($("case-details").textContent);
  const example=()=>cases[state.letter];
  const direct=()=>state.task==="direct";
  const arm=()=>state.model==="agent"?"official-512":state[state.task];
  const current=()=>example().options[state.model][arm()];
  const currentVersion=()=>state.version??current().selected;
  const packets=new Map(),waiting=new Map(),cache=new Map();
  let complete=false, pending=0, clock=null;
  const stale=new WeakMap();
  // Keep a small decoded set on mobile. The four opening comparisons arrive first.
  function accept(tag){
    const data=JSON.parse(tag.textContent);
    tag.remove();
    for(const [id,bytes] of Object.entries(data)){
      packets.set(id,bytes);
      if(waiting.has(id)){
        waiting.get(id).resolve(bytes);
        waiting.delete(id);
      }
    }
  }
  accept($("opening"));
  window.mshDisplayPacket=()=>accept(document.currentScript.previousElementSibling);
  document.addEventListener("DOMContentLoaded",()=>{
    complete=true;
    for(const wait of waiting.values())wait.reject(new Error("Incomplete display asset"));
    waiting.clear();
    delete window.mshDisplayPacket;
  });
  function request(id){
    if(cache.has(id)){
      const cached=cache.get(id);cache.delete(id);cache.set(id,cached);return cached;
    }
    const raw=packets.get(id);
    let source;
    if(raw)source=Promise.resolve(raw);
    else if(complete)source=Promise.reject(new Error("Incomplete response"));
    else source=new Promise((resolve,reject)=>waiting.set(id,{resolve,reject}));
    const decoded=source.then(async contents=>{
      const im=new Image();im.src="data:image/webp;base64,"+contents;
      await im.decode();return im;
    });
    cache.set(id,decoded);
    if(cache.size>56)cache.delete(cache.keys().next().value);
    return decoded;
  }
  function draw(id,parts,alt){
    const el=$(id), ctx=el.getContext("2d",{alpha:false}), key=state.letter;
    const stamp=key+"/"+parts.join("/");
    el.setAttribute("aria-label",alt);
    if(stale.get(el)===stamp)return;
    stale.set(el,stamp);
    el.setAttribute("aria-busy","true");
    const ids=parts.filter(x=>x>=0).map(x=>key+x);
    function placeholder(text){
      ctx.fillStyle="#071116";ctx.fillRect(0,0,el.width,el.height);
      ctx.fillStyle="#c6dad9";ctx.font="18px sans-serif";ctx.textAlign="center";
      ctx.fillText(text,el.width/2,el.height/2);
    }
    if(ids.some(k=>!packets.has(k)))placeholder("Loading view…");
    pending++;document.body.dataset.status="rendering";
    Promise.all(ids.map(request)).then(images=>{
      if(stale.get(el)!==stamp)return;
      ctx.fillStyle="#030809";ctx.fillRect(0,0,el.width,el.height);
      for(const im of images)ctx.drawImage(im,0,0,el.width,el.height);
    }).catch(()=>{
      if(stale.get(el)!==stamp)return;
      placeholder("View unavailable. Reload the page.");
      document.body.dataset.failed="true";
      stale.delete(el);
    }).finally(()=>{
      pending--;
      if(stale.get(el)===stamp)el.removeAttribute("aria-busy");
      if(!pending)document.body.dataset.status=document.body.dataset.failed?"failed":"ready";
    });
  }
  function showView(){
    const r=current(),v=r.inputs[state.view];
    txt("viewName",v.title);txt("where",v.where);
    draw("evidence",state.full?[v.art[0]]:v.art,v.title+" · "+v.where+" from ACDC");
    qa("[data-view-index]").forEach(b=>pressed(b,Number(b.dataset.viewIndex)===state.view));
    $("play").hidden=r.inputs.length<2;
  }
  function pause(){
    if(clock!==null)clearInterval(clock);
    clock=null;
    q("#play span").textContent="Play";
    q("#play path").setAttribute("d","M7 4 20 12 7 20Z");
    $("play").setAttribute("aria-label","Play recorded MRI observations");
  }
  function chooseView(i){pause();state.view=i;showView()}
  function play(){
    if(clock!==null){pause();return}
    if(current().inputs.length<2)return;
    q("#play span").textContent="Pause";
    q("#play path").setAttribute("d","M6 4h4v16H6ZM14 4h4v16h-4Z");
    $("play").setAttribute("aria-label","Pause observations");
    const advance=()=>{
      if($("evidence").getAttribute("aria-busy")==="true")return;
      state.view=(state.view+1)%current().inputs.length;showView();
    };
    advance();clock=setInterval(advance,1400);
  }
  function timeline(){
    const r=current(),picks=$("view-picks"),steps=$("steps");
    picks.replaceChildren();steps.replaceChildren();
    if(!r.available){
      picks.append(ui("span","Target for review"));
      steps.append(ui("span","No verified observation sequence for this run.","muted"));
      return;
    }
    for(const [i,v] of r.inputs.entries()){
      const pick=button(v.brief,()=>chooseView(i));
      pick.dataset.viewIndex=i;pick.setAttribute("aria-label","Input "+(i+1)+" · "+v.title+" · "+v.where);
      picks.append(pick);
    }
    const seq=r.sequence||r.inputs.map((_,i)=>"image"+i);
    for(const [idx,code] of seq.entries()){
      if(idx)steps.append(ui("span","›","chev"));
      if(code.startsWith("image")){
        const n=Number(code.slice(5)),v=r.inputs[n];
        const b=button((v.replay?"Replay · ":"")+v.title,()=>chooseView(n));
        b.dataset.viewIndex=n;b.title=v.where;steps.append(b);
      }else{
        const n=Number(code.slice(1)),v=r.edits[n-1];
        const b=button(null,()=>{pause();state.version=n;updatePair()},"edit");
        b.dataset.version=n;
        b.append(ui("b","v"+n),document.createTextNode(" "+v.caption));
        if(n===r.selected)b.append(ui("span","submitted","submitted"));
        else if(n===r.edits.length)b.append(ui("span","last","latest"));
        b.title=v.caption+" · Dice "+v.label;
        steps.append(b);
      }
    }
    if(r.description)steps.append(ui("span","›","chev"),ui("span",r.description,"muted"));
  }
  function renderResult(id,item,title,extra){
    const [bg,pred,ref,action]=item.photos[state.full?1:0];
    txt("label-"+id,title);
    txt("score-"+id,"Dice "+item.label);
    txt("note-"+id,item.note+extra);
    draw(id,[bg,state.prediction?pred:-1,state.expert?ref:-1,state.action?action:-1],title+" on the target. Dice "+item.label+". "+item.note);
  }
  function updatePair(){
    const r=current(),dt=direct(),n=currentVersion(),sel=dt||n===r.selected;
    const a=dt?r.left:r.edits[0],b=dt?r.right:r.edits[n-1];
    renderResult("before",a,dt?"D0 · Target only":"v1 · First mask",dt?"":" · MedSAM2");
    renderResult("after",b,dt?arm()+" · "+policy[arm()]:"v"+n+(sel?" · Submitted":" · Review"),
      dt?"":sel&&n<r.edits.length?" · earlier version":!sel?" · submitted v"+r.selected:"");
    qa("[data-version]").forEach(el=>pressed(el,Number(el.dataset.version)===n));
    for(const k of ["full","prediction","expert","action"])pressed($(k),state[k]);
    txt("action-name",dt?"Vertices":"Prompt");
    q("#full span").textContent=state.full?"Focus crop":"Full slice";
    const [change,cls,copy]=dt?r.diff:b.diff;
    txt("delta",change);$("delta").className="score-change "+cls;
    txt("reading",copy);
  }
  function routes(){
    const ex=example(),m=state.model==="agent"?"sol":state.model;
    const d=ex.options[m].D1,r=ex.options[m].active,v=r.edits[r.selected-1];
    txt("route-caption","Case "+ex.letter+" · "+names[m]+" · "+ex.phase+" · slice "+ex.slice+
        (state.model==="agent"?". MedSAM-Agent has an interactive result only. Both examples below use GPT-6.1 Sol.":""));
    draw("route-0",[ex.diagrams[m][0]],"D1 on Case "+ex.letter+". "+d.description+" and filled mask. Dice "+d.label);
    draw("route-1",[ex.diagrams[m][1]],"Active interaction on Case "+ex.letter+". "+v.caption+" and selected MedSAM2 mask. Dice "+r.label);
    txt("mini-score-0","Dice "+d.label);txt("mini-score-1","Dice "+r.label);
    txt("mini-copy-0","D1 · The model returned "+d.description+" after seeing the target, a central crop and the other phase. Filling the polygon gave the mask.");
    txt("mini-copy-1","Active · "+labels[m]+" submitted v"+r.selected+" after "+r.edits.length+(r.edits.length===1?" edit. ":" edits. ")+"The "+v.caption.toLowerCase()+" shown produced this MedSAM2 response.");
  }
  function scoreButton(key,code){
    const v=example().options[key][code],agent=key==="agent";
    const b=button(null,()=>setRun(key,code,true),v.kind==="invalid"?"bad":agent?"long":"");
    b.dataset.key=key;b.dataset.code=code;
    b.textContent=(agent?"Released policy · ":"")+v.label;
    if(["invalid","empty"].includes(v.kind))b.append(ui("sup",v.kind==="invalid"?"*":"†"));
    const desc=names[key]+" · "+(agent?"Released policy":code)+" · Dice "+v.label+(v.kind!=="mask"?" · "+v.kind:"");
    b.title=desc;b.setAttribute("aria-label",desc+(code==="D0"?" · compare with D1":""));
    if(state.model===key&&(code===arm()||(direct()&&code==="D0")))b.setAttribute("aria-current","true");
    return b;
  }
  function table(mode){
    const dt=mode==="direct",t=$(mode+"-grid"),keys=dt?codes:policies;
    const fields=dt?keys:["Target","Fixed","Active"];
    const top=ui("thead"),h=ui("tr");top.append(h);
    for(const col of ["Model",...fields]){const x=ui("th",col);x.scope="col";h.append(x)}
    const body=ui("tbody");
    for(const model of (dt?["sol","hy","luna"]:["sol","hy","luna","agent"])){
      const tr=ui("tr"),th=ui("th",labels[model]);th.scope="row";th.title=names[model];tr.append(th);
      for(const code of model==="agent"?["official-512"]:keys){
        const td=ui("td");
        if(model==="agent")td.colSpan=3;
        td.append(scoreButton(model,code));tr.append(td);
      }
      body.append(tr);
    }
    t.replaceChildren(top,body);
  }
  function tables(){
    txt("sheetCase","Case "+state.letter);
    table("direct");table("interactive");
    txt("score-legend",(q("td .bad")?"* Invalid submission, scored as zero. ":"")+
        (qa("td sup").some(e=>e.textContent==="†")?"† Valid empty mask. ":"")+
        "Highlighted cells identify the selected comparison. Interactive scores refer to submitted masks. Differences use unrounded scores.");
  }
  function choices(id,list,value){
    const el=$(id);
    el.replaceChildren(...list.map(([key,label])=>new Option(label,key)));
    el.value=value;el.disabled=list.length===1;
  }
  function refresh(){
    const ex=example(),dt=direct();
    pause();state.view=0;state.version=null;
    qa("[data-case]").forEach(el=>pressed(el,el.dataset.case===state.letter));
    qa("[data-task]").forEach(el=>pressed(el,el.dataset.task===state.task));
    txt("plane-title","ACDC · "+(ex.phase==="ED"?"End-diastole":"End-systole")+" · slice "+ex.slice);
    choices("model",Object.entries(names).filter(([k])=>!dt||k!=="agent"),state.model);
    const opts=dt?codes.slice(1):state.model==="agent"?["official-512"]:policies;
    choices("policy",opts.map(k=>[k,(dt?k+" · ":"")+policy[k]]),arm());
    txt("sequence-label",dt?arm()+" sequence":state.model==="agent"?"Released policy":"Recorded sequence");
    timeline();showView();updatePair();routes();tables();
  }
  function setRun(key,code,bring=false){
    state.model=key;
    state.task=codes.includes(code)?"direct":"interactive";
    if(direct())state.direct=code==="D0"?"D1":code;
    else if(code!=="official-512")state.interactive=code;
    refresh();
    if(bring){
      $("demo").focus({preventScroll:true});
      $("demo").scrollIntoView({block:"start"});
    }
  }
  function chooseCase(letter){
    state.letter=letter;
    state.model="sol";state.task=example().focus;state.direct="D1";state.interactive="active";
    state.prediction=true;state.expert=true;state.action=false;state.full=false;
    refresh();
  }
  qa("[data-case]").forEach(b=>b.addEventListener("click",()=>{
    chooseCase(b.dataset.case);
    if(location.protocol==="https:"||location.protocol==="http:")history.replaceState(null,"","#case-"+state.letter);
  }));
  qa("[data-task]").forEach(b=>b.addEventListener("click",()=>{
    setRun(state.model==="agent"&&b.dataset.task==="direct"?"sol":state.model,state[b.dataset.task]);
  }));
  qa("[data-open]").forEach(b=>b.addEventListener("click",()=>{
    state.action=true;state.prediction=true;
    setRun(state.model==="agent"?"sol":state.model,b.dataset.open==="direct"?"D1":"active",true);
  }));
  $("model").addEventListener("change",()=>setRun($("model").value,state[state.task]));
  $("policy").addEventListener("change",()=>setRun(state.model,$("policy").value));
  $("play").addEventListener("click",play);
  $("reset").addEventListener("click",()=>chooseCase(state.letter));
  for(const key of ["full","action","prediction","expert"]){
    $(key).addEventListener("click",()=>{state[key]=!state[key];showView();updatePair()});
  }
  window.addEventListener("pagehide",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  $("demo").tabIndex=-1;
  const requested=location.hash.match(/^#case-([ABCD])$/);
  chooseCase(requested?requested[1]:"A");
  window.addEventListener("hashchange",()=>{
    const key=location.hash.match(/^#case-([ABCD])$/);
    if(key){chooseCase(key[1]);$("demo").scrollIntoView({block:"start"})}
  });
})();
