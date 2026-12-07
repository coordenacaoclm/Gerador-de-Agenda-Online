import type { AgendaState } from '../types/agenda';

/**
 * Generates a self-contained single-file HTML version of the school agenda generator
 * with zero external network dependencies so teachers can save it on a computer or
 * USB flash drive and run it 100% offline.
 */
export function buildStandaloneOfflineHtml(currentState: AgendaState): string {
  const serialized = JSON.stringify(currentState)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Agenda Escolar Offline</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: #f4f5f7; color: #111827; }
  header { background: #fff; border-bottom: 1px solid #e2e5ea; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; position: sticky; top: 0; z-index: 10; }
  header h1 { margin: 0; font-size: 18px; font-weight: 700; color: #1e3a5f; }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1px solid #cbd5e1; background: #fff; color: #1f2937; }
  .btn:hover { background: #f1f5f9; }
  .btn-primary { background: #1e3a5f; border-color: #1e3a5f; color: #fff; }
  .btn-primary:hover { background: #162d4b; }
  .wrap { max-width: 1380px; margin: 0 auto; padding: 20px; display: grid; grid-template-columns: 300px 1fr; gap: 20px; }
  @media (max-width: 960px) { .wrap { grid-template-columns: 1fr; } }
  .panel { background: #fff; border: 1px solid #e2e5ea; border-radius: 10px; padding: 18px; }
  .panel h2 { margin: 0 0 12px; font-size: 14px; font-weight: 700; }
  label { display: block; font-size: 12px; font-weight: 600; color: #374151; margin: 10px 0 4px; }
  input[type=text], input[type=date], select, textarea { width: 100%; border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 10px; font-size: 13px; font-family: inherit; color: #111827; background: #fff; }
  textarea { resize: vertical; min-height: 115px; line-height: 1.5; }
  .days { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
  .day-tab { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }
  .day-tab.active { background: #1e3a5f; color: #fff; border-color: #1e3a5f; }
  .editor-grid { display: grid; grid-template-columns: 1fr 380px; gap: 20px; align-items: start; }
  @media (max-width: 1180px) { .editor-grid { grid-template-columns: 1fr; } }
  canvas { width: 100%; height: auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 4px; display: block; }
  .gallery { margin-top: 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
  .sheet-card { background: #fff; border: 1px solid #e2e5ea; border-radius: 8px; padding: 10px; }
  .sheet-card img { width: 100%; height: auto; border: 1px solid #e5e7eb; display: block; border-radius: 3px; }
  .sheet-card .meta { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 12px; font-weight: 600; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .check { display: flex; align-items: center; gap: 8px; font-size: 12px; margin-top: 10px; cursor: pointer; }
  .check input { width: auto; }
  .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; margin-top: 8px; }
  .cal-head { font-size: 11px; color: #6b7280; padding: 4px 0; }
  .cal-btn { height: 30px; border: 0; background: transparent; border-radius: 4px; font-size: 12px; cursor: pointer; font-variant-numeric: tabular-nums; }
  .cal-btn:hover { background: #eef3f8; }
  .cal-btn.muted { color: #9ca3af; }
  .cal-btn.sel { background: #1e3a5f; color: #fff; font-weight: 700; border-radius: 0; }
  .cal-btn.sel-l { border-radius: 5px 0 0 5px; }
  .cal-btn.sel-r { border-radius: 0 5px 5px 0; }
  .print-only { display: none; }
  @media print {
    @page { size: A4 portrait; margin: 0; }
    .no-print { display: none !important; }
    .print-only { display: block !important; }
    .p-sheet { page-break-after: always; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; }
    .p-sheet:last-child { page-break-after: auto; }
    .p-sheet img { width: 100%; height: 100%; object-fit: contain; }
  }
</style>
</head>
<body>
<header class="no-print">
  <h1>Agenda Escolar Offline</h1>
  <div class="row">
    <button class="btn" id="btnPrint">Imprimir folhas</button>
    <button class="btn btn-primary" id="btnGenAll">Gerar e baixar todas (.PNG)</button>
  </div>
</header>

<div class="wrap no-print">
  <aside style="display:flex;flex-direction:column;gap:16px;">
    <div class="panel">
      <h2>Dados da escola</h2>
      <label for="fSchool">Nome da escola</label>
      <input id="fSchool" type="text" />
      <label for="fGrade">Série / Turma</label>
      <input id="fGrade" type="text" />
      <label for="fTeacher">Nome do(a) professor(a)</label>
      <input id="fTeacher" type="text" />
      <label for="fShift">Turno</label>
      <input id="fShift" type="text" placeholder="Manhã / Tarde / Integral" />
      <label for="fMode">Modo das imagens</label>
      <select id="fMode">
        <option value="combined">1 folha por dia (Classe + Casa)</option>
        <option value="separate">Folhas separadas (Classe / Casa)</option>
      </select>
      <label for="fTheme">Cor da folha</label>
      <select id="fTheme">
        <option value="navy">Azul Caderno</option>
        <option value="forest">Verde Quadro</option>
        <option value="burgundy">Vinho Editorial</option>
        <option value="mono">Preto e Branco</option>
      </select>
      <label for="fPattern">Fundo do papel</label>
      <select id="fPattern">
        <option value="lined">Pautado</option>
        <option value="grid">Quadriculado</option>
        <option value="plain">Liso</option>
      </select>
      <label class="check"><input type="checkbox" id="fSig" /> Linha de assinatura no rodapé</label>
    </div>
    <div class="panel">
      <div class="row" style="justify-content:space-between;">
        <h2 style="margin:0;" id="calTitle">Calendário</h2>
        <div class="row" style="gap:4px;">
          <button class="btn" style="padding:4px 8px;" id="calPrev">&lt;</button>
          <button class="btn" style="padding:4px 8px;" id="calNext">&gt;</button>
        </div>
      </div>
      <div class="cal-grid" id="calGrid"></div>
      <div style="margin-top:8px;font-size:12px;color:#4b5563;" id="weekRangeText"></div>
    </div>
  </aside>

  <main>
    <div class="panel">
      <div class="days" id="dayTabs"></div>
      <div class="editor-grid">
        <div>
          <div class="row" style="justify-content:space-between;margin-bottom:6px;">
            <strong id="activeDayHeading" style="font-size:16px;"></strong>
            <label class="check" style="margin:0;"><input type="checkbox" id="fDayEnabled" /> Incluir este dia</label>
          </div>
          <label for="fClasse">Atividades de CLASSE</label>
          <textarea id="fClasse" placeholder="Digite uma atividade por linha..."></textarea>
          <label for="fCasa">Atividades de CASA</label>
          <textarea id="fCasa" placeholder="Digite uma tarefa por linha..."></textarea>
          <label for="fNotes">Recados / Observações (opcional)</label>
          <textarea id="fNotes" style="min-height:68px;" placeholder="Avisos aos responsáveis..."></textarea>
        </div>
        <div>
          <div class="row" style="justify-content:space-between;margin-bottom:8px;">
            <span style="font-size:12px;font-weight:700;color:#374151;">Pré-visualização</span>
            <button class="btn" style="padding:5px 10px;font-size:12px;" id="btnDownloadOne">Baixar folha</button>
          </div>
          <canvas id="previewCanvas" width="1240" height="1754"></canvas>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-top:20px;">
      <div class="row" style="justify-content:space-between;">
        <h2 style="margin:0;">Folhas da semana (uma por imagem)</h2>
        <button class="btn" id="btnRefreshGallery">Atualizar galeria</button>
      </div>
      <div class="gallery" id="gallery"></div>
    </div>
  </main>
</div>

<div class="print-only" id="printRoot"></div>

<script>
(function(){
  var INITIAL = ${serialized};
  var KEY = 'agenda_escolar_standalone_v1';
  var state;
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null') || INITIAL; } catch(e) { state = INITIAL; }
  var DAYS = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira'];
  var SHORT = ['Seg','Ter','Qua','Qui','Sex'];
  var SLUGS = ['segunda','terca','quarta','quinta','sexta'];
  var MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  var THEMES = {
    navy: { primary:'#1E3A5F', tint:'#EEF3F8', tintAlt:'#F6F9FC', border:'#C5D3E2', line:'#DCE5EE', muted:'#4A607A', ink:'#132236', c1:'#1E3A5F', c2:'#2F6690' },
    forest: { primary:'#1B4D3E', tint:'#ECF4F1', tintAlt:'#F5FAF8', border:'#BFD6CD', line:'#D7E7E1', muted:'#43695D', ink:'#122E25', c1:'#1B4D3E', c2:'#2E705B' },
    burgundy: { primary:'#6B2737', tint:'#F7EEF0', tintAlt:'#FCF7F8', border:'#DEC3C9', line:'#EBD9DD', muted:'#7B4A56', ink:'#2F1219', c1:'#6B2737', c2:'#924052' },
    mono: { primary:'#1F2937', tint:'#F3F4F6', tintAlt:'#F9FAFB', border:'#CBD2D9', line:'#E2E5EA', muted:'#4B5563', ink:'#111827', c1:'#1F2937', c2:'#4B5563' }
  };
  var activeDay = 0;
  function parseIso(s){ var p=s.split('-').map(Number); return new Date(p[0],p[1]-1,p[2],12,0,0); }
  function toIso(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function addDays(s,n){ var d=parseIso(s); d.setDate(d.getDate()+n); return toIso(d); }
  function mondayOf(d){ var x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12); var w=x.getDay(); x.setDate(x.getDate()+(w===0?-6:1-w)); return toIso(x); }
  function fmtShort(s){ var p=s.split('-'); return p[2]+'/'+p[1]; }
  function fmtFull(s){ var p=s.split('-'); return p[2]+'/'+p[1]+'/'+p[0]; }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }
  function getWeek(){
    if(!state.weeks[state.weekMondayIso]){
      state.weeks[state.weekMondayIso]={0:{enabled:true,classe:'',casa:'',notes:''},1:{enabled:true,classe:'',casa:'',notes:''},2:{enabled:true,classe:'',casa:'',notes:''},3:{enabled:true,classe:'',casa:'',notes:''},4:{enabled:true,classe:'',casa:'',notes:''}};
    }
    return state.weeks[state.weekMondayIso];
  }
  var calDate = parseIso(state.weekMondayIso);
  var viewY = calDate.getFullYear(), viewM = calDate.getMonth();

  function rrect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function wrap(ctx,txt,maxW){
    if(!txt.trim()) return [];
    var out=[]; txt.replace(/\\r\\n/g,'\\n').split('\\n').forEach(function(p){
      var c=p.trim(); if(!c){ out.push({t:'',b:false,e:true}); return; }
      var words=c.replace(/^[-•*]\\s+/,'').split(/\\s+/), line='', first=true;
      words.forEach(function(w){
        var cand=line?line+' '+w:w;
        if(ctx.measureText(cand).width<=maxW-26){ line=cand; }
        else { if(line){ out.push({t:line,b:first,e:false}); first=false; } line=w; }
      });
      if(line) out.push({t:line,b:first,e:false});
    });
    return out;
  }
  function drawBlock(ctx,x,y,w,h,label,sub,badge,content,empty,th,pat){
    var hh=62; ctx.save(); rrect(ctx,x,y,w,h,14); ctx.fillStyle='#fff'; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=th.border; ctx.stroke(); ctx.clip();
    ctx.fillStyle=th.tintAlt; ctx.fillRect(x,y,w,hh); ctx.beginPath(); ctx.moveTo(x,y+hh); ctx.lineTo(x+w,y+hh); ctx.stroke();
    ctx.font='700 21px system-ui,sans-serif'; var lw=ctx.measureText(label).width+32;
    rrect(ctx,x+24,y+13,lw,36,7); ctx.fillStyle=badge; ctx.fill();
    ctx.fillStyle='#fff'; ctx.textBaseline='middle'; ctx.textAlign='left'; ctx.fillText(label,x+40,y+31);
    ctx.font='500 18px system-ui,sans-serif'; ctx.fillStyle=th.muted; ctx.fillText(sub,x+40+lw,y+31);
    var by=y+hh, bh=h-hh, lh=46, fs=26, lines=[];
    if(content.trim()){
      [26,24,22,20,18,16].some(function(sz){
        ctx.font='400 '+sz+'px system-ui,sans-serif'; var l=Math.round(sz*1.72), wr=wrap(ctx,content,w-68);
        fs=sz; lh=l; lines=wr; return wr.length*l<=bh-48;
      });
    }
    if(pat==='lined'){
      ctx.strokeStyle=th.line; ctx.lineWidth=1.2;
      for(var ly=by+14+lh; ly<by+bh-8; ly+=lh){ ctx.beginPath(); ctx.moveTo(x+16,ly); ctx.lineTo(x+w-16,ly); ctx.stroke(); }
    } else if(pat==='grid'){
      ctx.strokeStyle=th.line; ctx.lineWidth=1;
      for(var gx=x+36; gx<x+w; gx+=36){ ctx.beginPath(); ctx.moveTo(gx,by); ctx.lineTo(gx,by+bh); ctx.stroke(); }
      for(var gy=by+36; gy<by+bh; gy+=36){ ctx.beginPath(); ctx.moveTo(x,gy); ctx.lineTo(x+w,gy); ctx.stroke(); }
    }
    if(content.trim()){
      ctx.font='400 '+fs+'px system-ui,sans-serif'; ctx.textBaseline='alphabetic';
      var fb=by+14+lh-Math.round(lh*0.24), maxL=Math.floor((bh-24)/lh);
      for(var i=0;i<Math.min(lines.length,maxL);i++){
        if(lines[i].e) continue;
        var yy=fb+i*lh;
        if(lines[i].b){ ctx.fillStyle=badge; ctx.beginPath(); ctx.arc(x+41,yy-fs*0.31,4.2,0,Math.PI*2); ctx.fill(); }
        ctx.fillStyle=th.ink; ctx.fillText(lines[i].t,x+60,yy);
      }
    } else {
      ctx.font='400 20px system-ui,sans-serif'; ctx.fillStyle=th.muted; ctx.globalAlpha=0.6; ctx.textBaseline='top'; ctx.fillText(empty,x+34,by+28);
    }
    ctx.restore();
  }
  function renderSheet(canvas, dayIdx, kind){
    var W=1240,H=1754; canvas.width=W; canvas.height=H;
    var ctx=canvas.getContext('2d'), th=THEMES[state.settings.theme]||THEMES.navy;
    var iso=addDays(state.weekMondayIso,dayIdx), entry=getWeek()[dayIdx];
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,W,H);
    var m=54, cw=W-m*2;
    ctx.strokeStyle=th.border; ctx.lineWidth=2; rrect(ctx,m-18,m-18,cw+36,H-(m-18)*2,18); ctx.stroke();
    rrect(ctx,m,m,cw,172,14); ctx.fillStyle=th.primary; ctx.fill();
    rrect(ctx,m+cw-212,m+28,184,116,12); ctx.fillStyle='rgba(255,255,255,0.14)'; ctx.fill();
    ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='600 14px system-ui,sans-serif'; ctx.fillText('DATA DA FOLHA',m+cw-120,m+54);
    ctx.font='700 40px system-ui,sans-serif'; ctx.fillText(fmtShort(iso),m+cw-120,m+94);
    ctx.font='500 16px system-ui,sans-serif'; ctx.fillText(iso.slice(0,4),m+cw-120,m+126);
    ctx.textAlign='left'; ctx.textBaseline='top';
    ctx.fillStyle='rgba(255,255,255,0.82)'; ctx.font='600 17px system-ui,sans-serif';
    ctx.fillText(kind==='combined'?'Agenda Escolar Diária':kind==='classe'?'Agenda Escolar · Classe':'Agenda Escolar · Casa',m+34,m+32);
    ctx.fillStyle='#fff'; ctx.font='700 36px system-ui,sans-serif';
    ctx.fillText(state.school.schoolName||'Nome da Escola',m+34,m+64,cw-270);
    ctx.fillStyle='rgba(255,255,255,0.82)'; ctx.font='400 18px system-ui,sans-serif';
    ctx.fillText('Semana: '+fmtFull(state.weekMondayIso)+' a '+fmtFull(addDays(state.weekMondayIso,4)),m+34,m+116);
    var my=m+194; rrect(ctx,m,my,cw,82,12); ctx.fillStyle=th.tint; ctx.fill(); ctx.strokeStyle=th.border; ctx.stroke();
    var cols=[{l:'Série / Turma',v:state.school.grade||'—'},{l:'Professor(a)',v:state.school.teacherName||'—'},{l:'Turno',v:state.school.shift||'—'}];
    cols.forEach(function(c,i){
      var cx=m+(cw/3)*i;
      if(i>0){ ctx.beginPath(); ctx.moveTo(cx,my+16); ctx.lineTo(cx,my+66); ctx.stroke(); }
      ctx.fillStyle=th.muted; ctx.font='600 15px system-ui,sans-serif'; ctx.fillText(c.l,cx+22,my+16);
      ctx.fillStyle=th.ink; ctx.font='600 22px system-ui,sans-serif'; ctx.fillText(c.v,cx+22,my+40,cw/3-40);
    });
    var dy=my+108; ctx.fillStyle=th.primary; ctx.font='700 35px system-ui,sans-serif'; ctx.textBaseline='middle';
    ctx.fillText(DAYS[dayIdx],m+4,dy+24);
    ctx.textAlign='right'; ctx.fillStyle=th.muted; ctx.font='500 20px system-ui,sans-serif'; ctx.fillText(fmtFull(iso),m+cw-4,dy+24);
    ctx.strokeStyle=th.primary; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(m,dy+52); ctx.lineTo(m+cw,dy+52); ctx.stroke();
    var top=dy+76, hasN=entry.notes.trim().length>0, nh=hasN?134:0, ng=hasN?22:0, fh=state.settings.showSignature?90:40, av=H-m-top-nh-ng-fh-20;
    if(kind==='combined'){
      var bh=Math.floor((av-24)/2);
      drawBlock(ctx,m,top,cw,bh,'CLASSE','Atividades realizadas em sala',th.c1,entry.classe,'Sem atividades de classe.',th,state.settings.pattern);
      drawBlock(ctx,m,top+bh+24,cw,av-bh-24,'CASA','Tarefas para fazer em casa',th.c2,entry.casa,'Sem atividades de casa.',th,state.settings.pattern);
    } else if(kind==='classe'){
      drawBlock(ctx,m,top,cw,av,'CLASSE','Atividades realizadas em sala',th.c1,entry.classe,'Sem atividades de classe.',th,state.settings.pattern);
    } else {
      drawBlock(ctx,m,top,cw,av,'CASA','Tarefas para fazer em casa',th.c2,entry.casa,'Sem atividades de casa.',th,state.settings.pattern);
    }
    if(hasN){
      var ny=top+av+ng; rrect(ctx,m,ny,cw,nh,12); ctx.fillStyle=th.tint; ctx.fill(); ctx.strokeStyle=th.border; ctx.lineWidth=1.5; ctx.stroke();
      ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillStyle=th.primary; ctx.font='700 17px system-ui,sans-serif'; ctx.fillText('Recados e observações',m+24,ny+16);
      ctx.fillStyle=th.ink; ctx.font='400 19px system-ui,sans-serif';
      wrap(ctx,entry.notes,cw-48).slice(0,3).forEach(function(ln,i){ ctx.fillText(ln.t,m+24,ny+46+i*27); });
    }
    if(state.settings.showSignature){
      var ly=H-m-42, hw=(cw-48)/2; ctx.strokeStyle=th.muted; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(m,ly); ctx.lineTo(m+hw,ly); ctx.moveTo(m+hw+48,ly); ctx.lineTo(m+cw,ly); ctx.stroke();
      ctx.fillStyle=th.muted; ctx.font='500 16px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
      ctx.fillText('Nome do(a) estudante',m+hw/2,ly+10); ctx.fillText('Visto do(a) responsável',m+hw+48+hw/2,ly+10);
    }
  }
  function listSheets(){
    var wk=getWeek(), list=[];
    [0,1,2,3,4].forEach(function(i){
      var e=wk[i]; if(!e.enabled) return;
      var iso=addDays(state.weekMondayIso,i), ds=fmtShort(iso).replace('/','-');
      if(state.settings.sheetMode==='combined'){
        if(e.classe.trim()||e.casa.trim()||e.notes.trim()) list.push({i:i,k:'combined',t:DAYS[i]+' · '+fmtShort(iso),fn:'0'+(i+1)+'-'+SLUGS[i]+'-'+ds+'.png'});
      } else {
        if(e.classe.trim()) list.push({i:i,k:'classe',t:DAYS[i]+' · Classe',fn:'0'+(i+1)+'-'+SLUGS[i]+'-'+ds+'-classe.png'});
        if(e.casa.trim()) list.push({i:i,k:'casa',t:DAYS[i]+' · Casa',fn:'0'+(i+1)+'-'+SLUGS[i]+'-'+ds+'-casa.png'});
      }
    });
    return list;
  }
  function drawCal(){
    document.getElementById('calTitle').textContent=MONTHS[viewM]+' '+viewY;
    var g=document.getElementById('calGrid'); g.innerHTML='';
    ['D','S','T','Q','Q','S','S'].forEach(function(h){ var el=document.createElement('div'); el.className='cal-head'; el.textContent=h; g.appendChild(el); });
    var f=new Date(viewY,viewM,1,12), st=new Date(viewY,viewM,1-f.getDay(),12), fri=addDays(state.weekMondayIso,4);
    for(var k=0;k<42;k++){
      var d=new Date(st.getFullYear(),st.getMonth(),st.getDate()+k,12), iso=toIso(d), dow=d.getDay(), we=dow===0||dow===6;
      var b=document.createElement('button'); b.className='cal-btn'; b.textContent=d.getDate();
      if(d.getMonth()!==viewM||we) b.classList.add('muted');
      if(!we&&iso>=state.weekMondayIso&&iso<=fri){ b.classList.add('sel'); if(iso===state.weekMondayIso) b.classList.add('sel-l'); if(iso===fri) b.classList.add('sel-r'); }
      b.onclick=(function(dt){ return function(){ state.weekMondayIso=mondayOf(dt); save(); syncAll(); }; })(d);
      g.appendChild(b);
    }
    document.getElementById('weekRangeText').textContent='Semana: Seg '+fmtShort(state.weekMondayIso)+' a Sex '+fmtShort(fri);
  }
  function drawTabs(){
    var box=document.getElementById('dayTabs'); box.innerHTML='';
    [0,1,2,3,4].forEach(function(i){
      var b=document.createElement('button'); b.className='day-tab'+(i===activeDay?' active':'');
      b.textContent=SHORT[i]+' '+fmtShort(addDays(state.weekMondayIso,i));
      b.onclick=function(){ activeDay=i; syncEditor(); };
      box.appendChild(b);
    });
  }
  function syncEditor(){
    drawTabs();
    var e=getWeek()[activeDay], iso=addDays(state.weekMondayIso,activeDay);
    document.getElementById('activeDayHeading').textContent=DAYS[activeDay]+' · '+fmtFull(iso);
    document.getElementById('fDayEnabled').checked=e.enabled;
    document.getElementById('fClasse').value=e.classe;
    document.getElementById('fCasa').value=e.casa;
    document.getElementById('fNotes').value=e.notes;
    renderSheet(document.getElementById('previewCanvas'),activeDay,state.settings.sheetMode==='combined'?'combined':'classe');
  }
  function renderGallery(){
    var box=document.getElementById('gallery'), pr=document.getElementById('printRoot');
    box.innerHTML=''; pr.innerHTML='';
    var sheets=listSheets();
    if(!sheets.length){ box.innerHTML='<p style="font-size:13px;color:#6b7280;">Preencha ao menos um dia para gerar as folhas.</p>'; return; }
    var c=document.createElement('canvas');
    sheets.forEach(function(s){
      renderSheet(c,s.i,s.k); var url=c.toDataURL('image/png');
      var card=document.createElement('div'); card.className='sheet-card';
      card.innerHTML='<img src="'+url+'" alt="'+s.t+'" /><div class="meta"><span>'+s.t+'</span><a class="btn" style="padding:4px 8px;font-size:11px;text-decoration:none;" download="'+s.fn+'" href="'+url+'">Baixar</a></div>';
      box.appendChild(card);
      var ps=document.createElement('div'); ps.className='p-sheet'; ps.innerHTML='<img src="'+url+'" />'; pr.appendChild(ps);
    });
  }
  function syncAll(){
    document.getElementById('fSchool').value=state.school.schoolName||'';
    document.getElementById('fGrade').value=state.school.grade||'';
    document.getElementById('fTeacher').value=state.school.teacherName||'';
    document.getElementById('fShift').value=state.school.shift||'';
    document.getElementById('fMode').value=state.settings.sheetMode||'combined';
    document.getElementById('fTheme').value=state.settings.theme||'navy';
    document.getElementById('fPattern').value=state.settings.pattern||'lined';
    document.getElementById('fSig').checked=!!state.settings.showSignature;
    drawCal(); syncEditor(); renderGallery();
  }
  ['fSchool','fGrade','fTeacher','fShift'].forEach(function(id){
    document.getElementById(id).oninput=function(){
      state.school.schoolName=document.getElementById('fSchool').value;
      state.school.grade=document.getElementById('fGrade').value;
      state.school.teacherName=document.getElementById('fTeacher').value;
      state.school.shift=document.getElementById('fShift').value;
      save(); renderSheet(document.getElementById('previewCanvas'),activeDay,state.settings.sheetMode==='combined'?'combined':'classe');
    };
  });
  ['fMode','fTheme','fPattern','fSig'].forEach(function(id){
    document.getElementById(id).onchange=function(){
      state.settings.sheetMode=document.getElementById('fMode').value;
      state.settings.theme=document.getElementById('fTheme').value;
      state.settings.pattern=document.getElementById('fPattern').value;
      state.settings.showSignature=document.getElementById('fSig').checked;
      save(); syncEditor(); renderGallery();
    };
  });
  document.getElementById('fDayEnabled').onchange=function(ev){ getWeek()[activeDay].enabled=ev.target.checked; save(); renderGallery(); };
  ['fClasse','fCasa','fNotes'].forEach(function(id){
    document.getElementById(id).oninput=function(){
      var e=getWeek()[activeDay];
      e.classe=document.getElementById('fClasse').value;
      e.casa=document.getElementById('fCasa').value;
      e.notes=document.getElementById('fNotes').value;
      save(); renderSheet(document.getElementById('previewCanvas'),activeDay,state.settings.sheetMode==='combined'?'combined':'classe');
    };
  });
  document.getElementById('calPrev').onclick=function(){ viewM--; if(viewM<0){viewM=11;viewY--;} drawCal(); };
  document.getElementById('calNext').onclick=function(){ viewM++; if(viewM>11){viewM=0;viewY++;} drawCal(); };
  document.getElementById('btnRefreshGallery').onclick=renderGallery;
  document.getElementById('btnDownloadOne').onclick=function(){
    var c=document.getElementById('previewCanvas'), a=document.createElement('a');
    a.download='0'+(activeDay+1)+'-'+SLUGS[activeDay]+'.png'; a.href=c.toDataURL('image/png'); a.click();
  };
  document.getElementById('btnGenAll').onclick=function(){
    renderGallery();
    var sheets=listSheets(), c=document.createElement('canvas');
    sheets.forEach(function(s,idx){
      setTimeout(function(){ renderSheet(c,s.i,s.k); var a=document.createElement('a'); a.download=s.fn; a.href=c.toDataURL('image/png'); a.click(); }, idx*240);
    });
  };
  document.getElementById('btnPrint').onclick=function(){ renderGallery(); setTimeout(function(){ window.print(); }, 150); };
  syncAll();
})();
</script>
</body>
</html>`;
}
