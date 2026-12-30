'use strict';
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));

// Keep anchors usable when opening the article directly at a result.
const groups=$$('article section');
const toc=$('.toc'),compact=matchMedia('(max-width:1000px)');
function setMenu(){toc.open=!compact.matches}
$('.jump').addEventListener('toggle',e=>{
 if(e.target.open) $('aside').scrollTop=$('aside').scrollHeight;
});
$('.jump').addEventListener('click',e=>{
 const link=e.target.closest('a');
 if(!link)return;
 e.preventDefault();
 $('.jump').open=false;
 if(compact.matches)toc.open=false;
 history.pushState(null,'',link.hash);
 route();
});
setMenu();
compact.addEventListener('change',setMenu);
$('.toc>summary').addEventListener('click',e=>{if(!compact.matches)e.preventDefault()});
document.addEventListener('click',e=>{
  const authors=$('.authors');
  if(!authors.contains(e.target)) authors.open=false;
  if(compact.matches&&(!toc.contains(e.target)||e.target.closest('a')))toc.open=false;
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){
 $('.authors').open=false;
 $('.jump').open=false;
 if(compact.matches)toc.open=false;
}});
let pending=false, last='';
function highlight(){
 pending=false;
 let y=window.scrollY, total=document.documentElement.scrollHeight-innerHeight;
 $('#progress').style.transform='scaleX('+Math.min(1,y/Math.max(total,1))+')';
 let current=groups[0];
 for(const el of groups)if(el.getBoundingClientRect().top<Math.min(225,innerHeight*.32))current=el;
 if(total-y<3)current=groups.at(-1);
 if(last===current.id)return;
 last=current.id;
 for(const a of $$('.toc nav a')){
  const match=a.hash==='#'+(last==='references'?'evaluation':last);
  a.classList.toggle('active',match);
  if(match)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  if(match&&!compact.matches){
   const aside=$('aside');
   if(a.offsetTop<aside.scrollTop+25||a.offsetTop+a.offsetHeight>aside.clientHeight+aside.scrollTop)
    aside.scrollTop=Math.max(0,a.offsetTop-aside.clientHeight/2);
  }
 }
 let active=last==='references'?'references':['leaderboard','proteins','per-protein'].includes(last)?'leaderboard':'introduction';
 for(const a of $$('.bar nav a')) a.classList.toggle('current',a.hash==='#'+active);
}
for(const type of ['scroll','resize','load'])addEventListener(type,()=>{if(!pending){pending=true;requestAnimationFrame(highlight)}},{passive:true});
highlight();

// Expandable leaderboard. All rows and links are bundled with the page.
const scores=JSON.parse($('#scores').textContent),size=12;
let page=0,key=0,dir=1;
const search=$('#search'),family=$('#family'),setting=$('#setting');
const clean=str=>str.toLowerCase().replace(/[^a-z0-9α]/g,'');
function showScores(){
 const term=clean(search.value);
 const rows=scores.filter(r=>(!family.value||r[8]===family.value)&&(!setting.value||r[2]===setting.value)&&clean([r[1],r[2],r[8]].join(' ')).includes(term));
 const numeric=key!==1&&key!==2;
 rows.sort((a,b)=>dir*(numeric?parseFloat(a[key])-parseFloat(b[key]):a[key].localeCompare(b[key]))||Number(a[0])-Number(b[0]));
 page=Math.min(page,Math.max(0,Math.ceil(rows.length/size)-1));
 const first=page*size, end=Math.min(rows.length,first+size);
 const body=$('#results tbody');
 body.replaceChildren();
 for(const row of rows.slice(first,end)){
  const tr=body.insertRow();
  if(row[0]==='1')tr.className='win';
  row.slice(0,8).forEach(text=>{tr.insertCell().textContent=text});
 }
 $('#count').textContent=rows.length?(first+1)+'–'+end+' of '+rows.length+' entries':'No matches. Try a different model or reset the filters.';
 $('#previous').disabled=page===0;
 $('#next').disabled=end===rows.length;
 for(const b of $$('#results th button')){
  if(Number(b.dataset.key)===key)b.parentNode.setAttribute('aria-sort',dir===1?'ascending':'descending');
  else b.parentNode.removeAttribute('aria-sort');
 }
}
for(const node of [search,family,setting])node.addEventListener('input',()=>{page=0;showScores()});
for(const b of $$('#results button'))b.onclick=()=>{
 const k=Number(b.dataset.key);
 dir=key===k?-dir:([3,4,5,6].includes(k)?-1:1);
 key=k;page=0;showScores();
};
$('#next').onclick=()=>{page++;showScores()};
$('#previous').onclick=()=>{page--;showScores()};
$('#reset').onclick=()=>{search.value=family.value=setting.value='';key=page=0;dir=1;showScores()};
showScores();

const which=$('#which'),panels=$$('.protein');
function protein(n,update){
 n=(n+panels.length)%panels.length;
 which.selectedIndex=n;
 panels.forEach((p,i)=>p.hidden=i!==n);
 if(update)history.replaceState(null,'','#'+panels[n].id);
}
which.addEventListener('change',()=>protein(which.selectedIndex,true));
$('#prev-prot').onclick=()=>protein(which.selectedIndex-1,true);
$('#next-prot').onclick=()=>protein(which.selectedIndex+1,true);
function route(){
 const id=location.hash.slice(1);
 const i=panels.findIndex(p=>p.id===id);
 if(i>=0){
  protein(i,false);
  $('#per-protein').scrollIntoView();
 }
 const dst=document.getElementById(id);
 if(dst&&dst.matches('details')){dst.open=true;dst.scrollIntoView()}
}
protein(0,false);route();
window.addEventListener('hashchange',route);
window.addEventListener('load',()=>{if(location.hash.startsWith('#protein-'))route()});
$('a[href="#supplement"].more').onclick=()=>{$('#supp-233').open=true};

// Image links still open the original PNG if dialogs are unavailable.
const box=$('#lightbox'),full=$('.viewer img'),view=$('.viewer');
function zoom(b){
 view.classList.toggle('big',b);
 $('#expand').textContent=b?'Fit image':'Zoom in';
 view.scrollLeft=0;view.scrollTop=0;
}
if(typeof box.showModal==='function')for(const link of $$('.zoom')){
 link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  full.src=link.href;full.alt=$('img',link).alt;
  $('.tools a').href=link.href;zoom(false);box.showModal();
 });
}
full.onclick=$('#expand').onclick=()=>zoom(!view.classList.contains('big'));
$('#close').onclick=()=>box.close();
box.addEventListener('click',e=>{if(e.target===box)box.close()});
