/* Liburu digitalaren script-ak: ariketen zuzenketa, irudiak handitzea, aurrerapena gordetzea */
(function(){
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='dbt1-';
const store={get(k,d){try{const v=localStorage.getItem(KEY+k);return v===null?d:JSON.parse(v)}catch(e){return d}},
             set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}};
const norm=s=>String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')
  .replace(/[€%\s]/g,'').replace(/,/g,'.').replace(/\.0+$/,'').replace(/(\.\d*?)0+$/,'$1');

/* option sets for selects */
const OPTS={
  types:['INT','DECIMAL','VARCHAR','CHAR','TEXT','DATE','TIME','DATETIME','BOOLEAN'],
  cia:['Konfidentzialtasuna','Osotasuna','Eskuragarritasuna'],
  ops:['Gehitu','Kontsultatu','Aldatu','Ezabatu'],
  phase:['Sarrera','Prozesua','Irteera'],
  depts:['Administrazioa','Giza baliabideak','Merkataritza','Biltegia','Kontabilitatea','Erosketak','Zuzendaritza'],
  probs:['Erredundantzia','Inkoherentzia','Informazio-galera','Eguneratze-arazoa','Sarbide-arazoa','Segurtasun-arazoa'],
  cons:['NOT NULL','UNIQUE','PRIMARY KEY','FOREIGN KEY','CHECK','DEFAULT'],
  nul:['0','\'\' (testu hutsa)','NULL'],
  tbl3:['BEZEROAK','FAKTURAK','PRODUKTUAK'],
  perm:['—','Ez','Ikusi','Ikusi/aldatu']
};
$$('select[data-opts]').forEach(s=>{
  const o=s.dataset.opts; const list=o.startsWith('@')?OPTS[o.slice(1)]:o.split('|');
  s.innerHTML='<option value="">— aukeratu —</option>'+list.map(v=>`<option>${v}</option>`).join('');
});

/* unique names for radio groups */
$$('fieldset.mc').forEach((f,i)=>$$('input[type=radio]',f).forEach(r=>r.name='mc'+i));

/* true / false buttons */
$$('.tf').forEach(t=>{
  const q=t.querySelector('.tf-q'); const b=document.createElement('span'); b.className='tf-b';
  b.innerHTML='<button type="button" data-v="E" title="Egia">E</button><button type="button" data-v="G" title="Gezurra">G</button>';
  t.insertBefore(b,q.nextSibling);
});
document.addEventListener('click',e=>{
  const bt=e.target.closest('.tf-b button'); if(!bt) return;
  const t=bt.closest('.tf'); t.dataset.v=bt.dataset.v;
  $$('button',t).forEach(x=>x.classList.toggle('on',x===bt));
  t.classList.remove('ok','bad','answered');
});

/* sorter: click + drag */
let selChip=null, uid=0;
$$('.chip').forEach(c=>{c.id=c.id||('chip'+(uid++)); c.draggable=true;});
$$('.sorter').forEach(s=>{const p=$('.pool',s); s._chips=$$('.chip',p);});
document.addEventListener('click',e=>{
  const chip=e.target.closest('.chip');
  if(chip){ if(selChip===chip){chip.classList.remove('sel');selChip=null;return;}
    if(selChip) selChip.classList.remove('sel'); selChip=chip; chip.classList.add('sel'); return; }
  const tgt=e.target.closest('.bucket, .pool');
  if(tgt && selChip && tgt.closest('.sorter')===selChip.closest('.sorter')){
    tgt.appendChild(selChip); selChip.classList.remove('sel','ok','bad'); selChip=null;
  }
});
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.chip'); if(c){e.dataTransfer.setData('text/plain',c.id);}});
document.addEventListener('dragover',e=>{const t=e.target.closest&&e.target.closest('.bucket, .pool'); if(t){e.preventDefault(); t.classList.add('hot');}});
document.addEventListener('dragleave',e=>{const t=e.target.closest&&e.target.closest('.bucket, .pool'); if(t) t.classList.remove('hot');});
document.addEventListener('drop',e=>{const t=e.target.closest&&e.target.closest('.bucket, .pool'); if(!t) return; e.preventDefault(); t.classList.remove('hot');
  const c=document.getElementById(e.dataTransfer.getData('text/plain')); if(c && c.closest('.sorter')===t.closest('.sorter')){t.appendChild(c); c.classList.remove('sel','ok','bad');}});

/* find-the-error tables */
document.addEventListener('click',e=>{
  const td=e.target.closest('table.find td.pk'); if(!td) return;
  td.classList.toggle('picked'); td.classList.remove('ok','bad','miss');
});

/* grading */
const done=new Set(store.get('done',[]));
function mark(el,g){el.classList.toggle('ok',g);el.classList.toggle('bad',!g);}
function check(ex){
  let ok=0,n=0,wrong=0;
  $$('[data-answer]',ex).forEach(el=>{n++; const acc=el.dataset.answer.split('|').map(norm); const v=norm(el.value);
    const g=v!==''&&acc.includes(v); mark(el,g); ok+=g;});
  $$('fieldset.mc',ex).forEach(f=>{n++; const c=$('input:checked',f); const g=!!c&&c.hasAttribute('data-c');
    f.classList.remove('ok','bad'); if(c){mark(f,g); f.classList.add('answered');} else f.classList.add('bad'); ok+=g;});
  $$('.tf',ex).forEach(t=>{n++; const g=t.dataset.v===t.dataset.a; t.classList.remove('ok','bad');
    if(t.dataset.v){mark(t,g); t.classList.add('answered');} else t.classList.add('bad'); ok+=g;});
  $$('.sorter',ex).forEach(s=>{(s._chips||[]).forEach(c=>{n++; const b=c.closest('.bucket'); const g=!!b&&b.dataset.cat===c.dataset.cat;
    c.classList.remove('ok','bad'); if(b) mark(c,g); ok+=g;});});
  $$('table.find',ex).forEach(t=>{
    $$('td[data-err]',t).forEach(c=>{n++; const g=c.classList.contains('picked'); c.classList.toggle('ok',g); c.classList.toggle('miss',false); ok+=g;});
    $$('td.picked:not([data-err])',t).forEach(c=>{c.classList.add('bad'); wrong++;});
  });
  const r=$('.ex-res',ex);
  if(n){
    const all=ok===n&&!wrong;
    r.textContent=`${ok} / ${n} zuzen`+(wrong?` · ${wrong} hautaketa oker`:'')+(all?' — Bikain!':'');
    r.className='ex-res '+(all?'good':'mid');
    if(all&&ex.id){done.add(ex.id); ex.classList.add('done'); store.set('done',[...done]); updateScore();}
  }
}
function solve(ex){
  $$('[data-answer]',ex).forEach(el=>{const first=el.dataset.answer.split('|')[0];
    if(el.tagName==='SELECT'){const o=[...el.options].find(o=>el.dataset.answer.split('|').map(norm).includes(norm(o.value))); if(o) el.value=o.value;}
    else el.value=first;});
  $$('fieldset.mc',ex).forEach(f=>{const c=$('input[data-c]',f); if(c) c.checked=true;});
  $$('.tf',ex).forEach(t=>{t.dataset.v=t.dataset.a; $$('button',t).forEach(b=>b.classList.toggle('on',b.dataset.v===t.dataset.a));});
  $$('.sorter',ex).forEach(s=>(s._chips||[]).forEach(c=>{const b=$(`.bucket[data-cat="${c.dataset.cat}"]`,s); if(b) b.appendChild(c);}));
  $$('table.find',ex).forEach(t=>{$$('td.pk',t).forEach(c=>c.classList.toggle('picked',c.hasAttribute('data-err')));});
  $$('details.sol',ex).forEach(d=>d.open=true);
  ex.classList.add('show-why');
  check(ex); const r=$('.ex-res',ex); r.textContent='Soluzioak erakusten'; r.className='ex-res mid';
  if(ex.id){done.delete(ex.id); ex.classList.remove('done'); store.set('done',[...done]); updateScore();}
}
function reset(ex){
  $$('[data-answer]',ex).forEach(el=>{el.value=''; el.classList.remove('ok','bad');});
  $$('fieldset.mc',ex).forEach(f=>{$$('input',f).forEach(i=>i.checked=false); f.classList.remove('ok','bad','answered');});
  $$('.tf',ex).forEach(t=>{delete t.dataset.v; t.classList.remove('ok','bad','answered'); $$('button',t).forEach(b=>b.classList.remove('on'));});
  $$('.sorter',ex).forEach(s=>{const p=$('.pool',s); (s._chips||[]).forEach(c=>{c.classList.remove('ok','bad','sel'); p.appendChild(c);});});
  $$('table.find td',ex).forEach(c=>c.classList.remove('picked','ok','bad','miss'));
  ex.classList.remove('show-why');
  const r=$('.ex-res',ex); r.textContent=''; r.className='ex-res';
}
$$('.ex').forEach(ex=>{
  const auto=ex.querySelector('[data-answer],fieldset.mc,.tf,.sorter,table.find');
  const foot=document.createElement('div'); foot.className='ex-foot';
  if(auto) foot.innerHTML='<button class="btn chk" type="button">Zuzendu</button><button class="btn ghost slv" type="button">Soluzioak</button><button class="btn ghost rst" type="button">Berrabiarazi</button><span class="ex-res"></span>';
  if(auto) ex.appendChild(foot);
  if(done.has(ex.id)) ex.classList.add('done');
});
document.addEventListener('click',e=>{
  const b=e.target.closest('.ex-foot .btn'); if(!b) return; const ex=b.closest('.ex');
  if(b.classList.contains('chk')) check(ex); else if(b.classList.contains('slv')) solve(ex); else reset(ex);
});
const autoEx=$$('.ex').filter(ex=>ex.querySelector('.ex-foot'));
function updateScore(){
  const d=autoEx.filter(x=>done.has(x.id)).length;
  $('#scoreTxt').textContent=`${d} / ${autoEx.length}`;
  $('#scoreBar').style.width=(100*d/autoEx.length)+'%';
}
updateScore();
$('#resetAll').addEventListener('click',()=>{ if(!confirmReset()) return; done.clear(); store.set('done',[]); autoEx.forEach(x=>{x.classList.remove('done'); reset(x);}); updateScore();});
function confirmReset(){ const b=$('#resetAll'); if(b.dataset.armed){delete b.dataset.armed; b.textContent='Aurrerapena ezabatu'; return true;}
  b.dataset.armed=1; b.textContent='Ziur? Sakatu berriro'; setTimeout(()=>{delete b.dataset.armed; b.textContent='Aurrerapena ezabatu';},3000); return false;}

/* autosave textareas + student name */
$$('textarea').forEach((t,i)=>{const k='ta'+i; t.value=store.get(k,''); t.addEventListener('input',()=>store.set(k,t.value)); if(!t.placeholder) t.placeholder='Idatzi zure erantzuna hemen (nabigatzaile honetan gordetzen da)…';});
const nm=$('#student'); if(nm){nm.value=store.get('name',''); nm.addEventListener('input',()=>store.set('name',nm.value));}

/* lab */
window.markLab=function(m){
  const rows=$$('#demo tr');
  rows.forEach((r,i)=>[...r.children].forEach((c,j)=>c.classList.toggle('hlx',
    m==='field'?(j===2&&i>0):m==='record'?i===2:m==='value'?(i===3&&j===3):m==='pk'?(j===0&&i>0):false)));
  $('#explain').textContent={field:'Eremua: “Prezioa” zutabe osoa (produktu guztien prezioa).',record:'Erregistroa: Saguaren errenkada osoa (produktu bati buruzko datu guztiak).',value:'Balioa: 8 — Monitorearen stocka. Erregistro baten eta eremu baten gurutzea.',pk:'Gako primarioa: ID zutabea. Ez da errepikatzen eta ez da inoiz hutsik geratzen.'}[m];
};

/* checklist */
const cks=$$('.check input'); const cs=store.get('checks',[]);
function upd(){const n=cks.filter(c=>c.checked).length; $('#ckBar').style.width=(100*n/cks.length)+'%'; $('#ckTxt').textContent=`${n} / ${cks.length}`; store.set('checks',cks.map(c=>c.checked));}
cks.forEach((c,i)=>{c.checked=!!cs[i]; c.addEventListener('change',upd);}); upd();

/* glossary search */
const gs=$('#gsearch'); if(gs) gs.addEventListener('input',()=>{const q=norm(gs.value); $$('#gloss tbody tr').forEach(r=>r.style.display=norm(r.textContent).includes(q)?'':'none');});

/* lightbox */
const lb=$('#lb');
document.addEventListener('click',e=>{
  const f=e.target.closest('figure.fig'); if(f){ const im=$('img',f); $('.in',lb).innerHTML=`<img src="${im.getAttribute('src')}" alt="${im.alt}">`; $('.cap',lb).innerHTML=($('figcaption',f)||{}).innerHTML||''; lb.classList.add('on'); return; }
  if(e.target.closest('#lb')) lb.classList.remove('on');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape') lb.classList.remove('on');});

/* scrollspy + progress */
const links=$$('nav.toc a'); const secs=links.map(a=>document.querySelector(a.getAttribute('href')));
const io=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){links.forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+en.target.id));}});},{rootMargin:'-20% 0px -70% 0px'});
secs.forEach(s=>s&&io.observe(s));
const pr=$('#progress');
addEventListener('scroll',()=>{const h=document.documentElement; pr.style.width=(100*h.scrollTop/(h.scrollHeight-h.clientHeight))+'%';},{passive:true});
})();
