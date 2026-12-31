(function(){
'use strict';
var LIMITS={seedMax:999999,seedChars:6,totalProblems:12};
var MODES={
  twoDigit:{label:'2-digit − 2-digit (regrouping)',short:'2-digit − 2-digit'},
  threeDigit:{label:'3-digit − 3-digit (regrouping)',short:'3-digit − 3-digit'},
  twoMinusOne:{label:'2-digit − 1-digit (regrouping)',short:'2-digit − 1-digit'},
  mixed:{label:'Mixed — 2-digit, 3-digit and 2-digit − 1-digit'}
};
var ALL_KEYS=['twoDigit','threeDigit','twoMinusOne'];
var PER_PAGE=[4,6,9];
function el(id){return document.getElementById(id);}
function mulberry32(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function digitAt(n,place){return Math.floor(n/Math.pow(10,place))%10;}
function borrowsFor(a,b){
  var borrowIn=0,ones=0,tens=0,hundreds=0,p;
  for(p=0;p<3;p++){
    var top=digitAt(a,p)-borrowIn;
    var need=(top<digitAt(b,p))?1:0;
    if(p===0)ones=need; else if(p===1)tens=need; else hundreds=need;
    borrowIn=need;
  }
  return {ones:ones,tens:tens,hundreds:hundreds,regroups:ones+tens+hundreds};
}
function makeOne(rnd,modeKey){
  var a=0,b=0,tries=0;
  while(tries<800){
    tries++;
    if(modeKey==='twoDigit'){a=21+Math.floor(rnd()*79);b=11+Math.floor(rnd()*89);}
    else if(modeKey==='threeDigit'){a=101+Math.floor(rnd()*899);b=11+Math.floor(rnd()*989);}
    else if(modeKey==='twoMinusOne'){a=11+Math.floor(rnd()*89);b=1+Math.floor(rnd()*9);}
    else return null;
    if(a<=b)continue;
    var br=borrowsFor(a,b);
    var ok=false;
    if(modeKey==='twoDigit')ok=(br.ones===1);
    else if(modeKey==='threeDigit')ok=(br.regroups>=1);
    else if(modeKey==='twoMinusOne')ok=(br.ones===1);
    if(ok)return {a:a,b:b,borrows:br};
  }
  return null;
}
function makeProblems(modeKey,seed){
  if(!MODES[modeKey])return [];
  var rnd=mulberry32(seed),seen={},out=[],attempts=0;
  while(out.length<LIMITS.totalProblems&&attempts<10000){
    attempts++;
    var sk=modeKey==='mixed'?ALL_KEYS[Math.floor(rnd()*ALL_KEYS.length)]:modeKey;
    var made=makeOne(rnd,sk);
    if(!made)continue;
    var key=sk+':'+made.a+'-'+made.b;
    if(seen[key])continue;
    seen[key]=1;
    out.push({mode:sk,modeLabel:MODES[sk].short,label:MODES[sk].short,a:made.a,b:made.b,diff:made.a-made.b,sum:made.a-made.b,borrows:made.borrows});
  }
  return out;
}
function parseSeed(raw){var s=String(raw||'').trim();if(!s)return{valid:false,error:'Type a seed from 0 to 999999.'};if(!/^[0-9]{1,6}$/.test(s))return{valid:false,error:'Use a seed from 0 to 999999 (digits only).'};return{valid:true,seed:parseInt(s,10)};}
function collect(){
  var modeKey=el('modeSelect').value;
  var perPage=parseInt(el('perPageSelect').value,10);
  var paper=el('paperSelect').value;
  var showHeader=!!el('headerCheck').checked;
  var showAnswerKey=!!el('answerKeyCheck').checked;
  var seedParsed=parseSeed(el('seedInput').value);
  var error='';
  if(!MODES[modeKey])error='Pick a problem type.';
  else if(!seedParsed.valid)error=seedParsed.error;
  else if(PER_PAGE.indexOf(perPage)<0)error='Pick 4, 6 or 9 problems per page.';
  else if(paper!=='Letter'&&paper!=='A4')error='Pick US Letter or A4 paper.';
  var problems=error?[]:makeProblems(modeKey,seedParsed.seed);
  if(!error&&problems.length<LIMITS.totalProblems)error='Could not generate 12 problems for this seed. Try another seed.';
  var problemPages=problems.length?Math.ceil(problems.length/perPage):0;
  var pages=problemPages+(showAnswerKey?problemPages:0);
  return {valid:!error,error:error,mode:modeKey,modeLabel:MODES[modeKey]?MODES[modeKey].label:'',seed:seedParsed.valid?seedParsed.seed:null,perPage:perPage,paper:paper,showHeader:showHeader,showAnswerKey:showAnswerKey,problems:problems,numbers:problems.map(function(p){return p.a;}),problemPages:problemPages,pages:pages};
}
function addHeader(page,state,title){
  if(state.showHeader){var nd=document.createElement('div');nd.className='name-date';var n=document.createElement('span');n.className='nd';n.textContent='Name:';var dd=document.createElement('span');dd.className='nd date';dd.textContent='Date:';nd.appendChild(n);nd.appendChild(dd);page.appendChild(nd);}
  var head=document.createElement('div');head.className='page-head';var ht=document.createElement('span');ht.className='head-title';ht.textContent=title;head.appendChild(ht);page.appendChild(head);
}
function paddedDigits(n,width){
  var s=String(n),out=[],i;
  for(i=0;i<width;i++){var idx=i-(width-s.length);out.push(idx<0?'':s.charAt(idx));}
  return out;
}
function makeProblemCard(p,num,answer){
  var card=document.createElement('div');card.className='problem-card add-card';
  card.setAttribute('data-a',String(p.a));card.setAttribute('data-b',String(p.b));card.setAttribute('data-diff',String(p.diff));card.setAttribute('data-sum',String(p.diff));card.setAttribute('data-mode',p.mode);
  var top=document.createElement('div');top.className='problem-top';
  var no=document.createElement('span');no.className='problem-no';no.textContent=String(num)+'.';
  var expr=document.createElement('span');expr.className='problem-number add-label';expr.textContent=p.label;
  top.appendChild(no);top.appendChild(expr);card.appendChild(top);
  var diffStr=String(p.diff);
  var width=String(p.a).length;
  var table=document.createElement('div');table.className='add-table cols-'+width;
  function cell(cls,text,dataVal){
    var c=document.createElement('span');c.className='add-cell '+cls;
    if(dataVal!==undefined)c.setAttribute('data-value',String(dataVal));
    c.textContent=text;return c;
  }
  var borrowByPlace={1:p.borrows.ones,2:p.borrows.tens,3:p.borrows.hundreds};
  var i,place;
  table.appendChild(cell('sign-cell',''));
  for(i=0;i<width;i++){
    place=width-1-i;
    var bv=borrowByPlace[place]||0;
    var bc=cell('carry-cell mono'+(answer&&bv?' filled':''),answer&&bv?String(bv):'',bv);
    bc.setAttribute('data-place',String(place));
    table.appendChild(bc);
  }
  var aDigits=paddedDigits(p.a,width),bDigits=paddedDigits(p.b,width);
  table.appendChild(cell('sign-cell',''));
  aDigits.forEach(function(d){table.appendChild(cell('digit-cell',d,d));});
  table.appendChild(cell('sign-cell minus','−'));
  bDigits.forEach(function(d){table.appendChild(cell('digit-cell',d,d));});
  var sep=document.createElement('div');sep.className='add-separator';table.appendChild(sep);
  table.appendChild(cell('sign-cell',''));
  for(i=0;i<width;i++){
    place=width-1-i;
    var sd=digitAt(p.diff,place);
    // leading places beyond diff length stay blank in both modes
    var hasDigit = place < diffStr.length;
    var sc=cell('sum-cell mono'+(answer&&hasDigit?' filled':' blank'),(answer&&hasDigit)?String(sd):'',sd);
    sc.setAttribute('data-place',String(place));
    table.appendChild(sc);
  }
  card.appendChild(table);
  return card;
}
function makePage(state,problems,startIndex,answer){
  var page=document.createElement('div');page.className='sheet-page per-'+state.perPage+(answer?' answer-page':'');page.setAttribute('data-paper',state.paper);
  addHeader(page,state,answer?'Answer key — subtraction with regrouping':'Subtraction with regrouping practice');
  var grid=document.createElement('div');grid.className='problem-grid add-grid';
  problems.forEach(function(p,i){grid.appendChild(makeProblemCard(p,startIndex+i+1,answer));});
  page.appendChild(grid);return page;
}
function render(){
  var state=collect();var sheet=el('sheet');sheet.setAttribute('data-paper',state.paper);
  document.getElementById('pageRule').textContent='@page { size: '+state.paper+' portrait; margin: 0; }';
  var err=el('formError');if(state.error){err.textContent=state.error;err.hidden=false;}else{err.hidden=true;err.textContent='';}
  el('printBtn').disabled=!state.valid;
  while(sheet.firstChild)sheet.removeChild(sheet.firstChild);
  if(!state.valid){var box=document.createElement('div');box.className='chart-error';box.textContent=state.error;sheet.appendChild(box);el('sheetInfo').textContent='Fix the highlighted field and the sheet will redraw.';window.__subState=state;return state;}
  for(var start=0;start<state.problems.length;start+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(start,start+state.perPage),start,false));}
  if(state.showAnswerKey){for(var a=0;a<state.problems.length;a+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(a,a+state.perPage),a,true));}}
  el('sheetInfo').textContent=state.problems.length+' problems ('+state.perPage+' per page, '+state.problemPages+' problem page'+(state.problemPages===1?'':'s')+(state.showAnswerKey?', plus '+state.problemPages+' answer key page'+(state.problemPages===1?'':'s'):'')+') for '+state.modeLabel.toLowerCase()+'.';
  window.__subState=state;return state;
}
['modeSelect','seedInput','perPageSelect','paperSelect','headerCheck','answerKeyCheck'].forEach(function(id){var n=el(id);if(!n)return;n.addEventListener('input',render);n.addEventListener('change',render);n.addEventListener('click',function(){setTimeout(render,0);});});
el('printBtn').addEventListener('click',function(){if((window.__subState||collect()).valid)window.print();});
window.SubRegroup={getState:function(){return window.__subState||collect();},parseSeed:parseSeed,makeProblems:makeProblems,borrowsFor:borrowsFor,digitAt:digitAt,limits:LIMITS,modes:MODES};
// backwards-friendly alias for tests
window.__addState=window.__subState;
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}
render();
})();
