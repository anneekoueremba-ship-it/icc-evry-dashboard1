(function(){
"use strict";
var COLORS=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23'];
var MS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.'];
var ML=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre'];
var nf=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
function N(v){return v==null||v===''||isNaN(+v)?null:+v}
function F(v){return v==null||isNaN(v)?'—':nf.format(v)}
function S(a){var v=a.filter(function(x){return x!=null});return v.length?v.reduce(function(s,x){return s+x},0):null}
function M(a){var s=S(a),v=a.filter(function(x){return x!=null});return v.length?s/v.length:null}
function sgn(v,u){if(v==null||isNaN(v))return'—';return(v>0?'+':v<0?'−':'±')+nf.format(Math.abs(v))+(u||'')}

var params={from:1,to:11,excl:false,gran:'week',metric:'tot'};
var DATA={};

function loadCSV(url,cb){
  d3.csv(url).then(function(d){cb(d)}).catch(function(){cb([])});
}

function init(){
  var n=0;
  function done(){if(++n===3)render()}
  loadCSV('data/hebdo.csv',function(d){DATA.hebdo=d;done()});
  loadCSV('data/mensuel.csv',function(d){DATA.mensuel=d;done()});
  loadCSV('data/ministeres.csv',function(d){DATA.ministeres=d;done()});
}

function weeks(p){
  var rows=DATA.hebdo.map(function(r){
    var o={m:N(r.mois_num),s:N(r.semaine),mois:r.mois,tot:N(r.assistance_totale),ad:N(r.adultes),en:N(r.enfants),
      cu:N(r.cultes),vi:N(r.visiteurs),sa:N(r.salut),bap:N(r.baptemes),ins:N(r.inscriptions),ev:N(r.sorties_evangelisation)};
    o.cle=o.m+'-'+o.s;o.label=MS[o.m-1]+' S'+o.s;o.out=false;return o;
  });
  var tots=rows.map(function(r){return r.tot}).filter(function(v){return v!=null}).sort(function(a,b){return a-b});
  var med=tots.length?tots[Math.floor(tots.length/2)]:0;
  rows.forEach(function(r){if(r.tot!=null&&r.tot>1.8*med){r.out=true;if(p.excl){r.tot=null;r.ad=null;r.en=null}}});
  return rows;
}

function moisData(p){
  var all=weeks(p);
  return DATA.mensuel.map(function(r){return N(r.mois_num)}).filter(function(m){return m>=p.from&&m<=p.to}).map(function(m){
    var w=all.filter(function(r){return r.m===m});
    var wb=w.filter(function(r){return r.ad!=null&&r.en!=null});
    var ms=DATA.mensuel.find(function(r){return N(r.mois_num)===m});
    return{m:m,mois:ML[m-1],tick:MS[m-1],
      assist:M(w.map(function(r){return r.tot})),adultes:M(wb.map(function(r){return r.ad})),enfants:M(wb.map(function(r){return r.en})),
      visiteurs:S(w.map(function(r){return r.vi})),salut:S(w.map(function(r){return r.sa})),baptemes:S(w.map(function(r){return r.bap}))||0,
      semaines:w.filter(function(r){return r.tot!=null}).length,star:N(ms.star),fi:N(ms.familles_impact)};
  });
}

function kpiData(p){
  var all=weeks(p);var len=p.to-p.from+1;
  function stats(rows){
    var both=rows.filter(function(r){return r.ad!=null&&r.en!=null});
    var best=rows.filter(function(r){return r.tot!=null}).sort(function(a,b){return b.tot-a.tot})[0];
    var sa=S(both.map(function(r){return r.ad})),se=S(both.map(function(r){return r.en}));
    return{moy:M(rows.map(function(r){return r.tot})),pic:best?best.tot:null,picL:best?best.label:'',
      enf:sa!=null&&se!=null&&sa+se>0?(se/(sa+se))*100:null,
      vi:S(rows.map(function(r){return r.vi})),sa:S(rows.map(function(r){return r.sa})),
      bap:S(rows.map(function(r){return r.bap}))||0,n:rows.filter(function(r){return r.tot!=null}).length,
      nvi:rows.filter(function(r){return r.vi!=null}).length};
  }
  var cur=stats(all.filter(function(r){return r.m>=p.from&&r.m<=p.to}));
  var pf=p.from-len,pt=p.from-1,prev=null,mode='',cmp='';
  var rel=function(a,b){return a!=null&&b!=null&&b>0?((a-b)/b)*100:null};
  var dif=function(a,b){return a!=null&&b!=null?a-b:null};
  var span=function(a,b){return a===b?ML[a-1]:ML[a-1]+' à '+ML[b-1].toLowerCase()};
  var spanS=function(a,b){return a===b?MS[a-1]:MS[a-1]+' à '+MS[b-1]};
  if(pf>=1){prev=stats(all.filter(function(r){return r.m>=pf&&r.m<=pt}));mode='prev'}
  else if(len>=2){var k=Math.floor(len/2);
    var cc=stats(all.filter(function(r){return r.m>p.to-k&&r.m<=p.to}));
    prev=stats(all.filter(function(r){return r.m>p.to-2*k&&r.m<=p.to-k}));
    mode='halves';cmp=spanS(p.to-k+1,p.to)+' vs '+spanS(p.to-2*k+1,p.to-k);
    var rate=function(s){return s.nvi?s.vi/s.nvi:null};
    return compute(cur,prev,cc,mode,cmp,p,rel,dif,span,rate);
  }
  return compute(cur,prev,cur,mode,cmp,p,rel,dif,span,function(s){return s.nvi?s.vi/s.nvi:null});
}
function compute(cur,prev,cc,mode,cmp,p,rel,dif,span,rate){
  var ms=DATA.mensuel.map(function(r){return{m:N(r.mois_num),star:N(r.star),fi:N(r.familles_impact)}});
  var last=function(k){return ms.filter(function(r){return r.m<=p.to&&r[k]!=null}).pop()||null};
  var bm=p.from>1?p.from-1:p.from;
  var base=function(k){var r=ms.find(function(x){return x.m===bm});return r?r[k]:null};
  var ls=last('star'),lf=last('fi');
  return{periode:span(p.from,p.to),ref:mode==='prev'?span(p.from-p.to+p.from-1,p.from-1):'',mode:mode,cmp:cmp,
    moy:cur.moy,d_moy:prev?rel(cc.moy,prev.moy):null,pic:cur.pic,pic_label:cur.picL,
    enf:cur.enf,d_enf:prev&&cc.enf!=null&&prev.enf!=null?cc.enf-prev.enf:null,
    vi:cur.vi,d_vi:prev?(mode==='halves'?rel(rate(cc),rate(prev)):rel(cur.vi,prev.vi)):null,
    sa:cur.sa,d_sa:mode==='prev'?dif(cur.sa,prev.sa):null,
    bap:cur.bap,d_bap:mode==='prev'?cur.bap-prev.bap:null,sem:cur.n,
    star:ls?ls.star:null,star_m:ls?ML[ls.m-1]:'',d_star:ls?dif(ls.star,base('star')):null,
    fi:lf?lf.fi:null,fi_m:lf?ML[lf.m-1]:'',d_fi:lf?dif(lf.fi,base('fi')):null,
    base_m:ML[bm-1]};
}

// --- Chart helpers ---
var LM={t:16,r:16,b:28,l:40};
function setup(el,h){el.replaceChildren();var w=Math.max(260,el.clientWidth||320);
  var wrap=d3.select(el).append('div').style('position','relative');
  var svg=wrap.append('svg').attr('width',w).attr('height',h).attr('viewBox','0 0 '+w+' '+h).style('display','block').style('max-width','100%').attr('role','img');
  var tip=wrap.append('div').attr('class','vz-tip').style('display','none');
  return{w:w,h:h,svg:svg,tip:tip}}
function grid(g,y,iw,ih){y.ticks(4).forEach(function(t){
  g.append('line').attr('class','vz-grid').attr('x1',0).attr('x2',iw).attr('y1',y(t)).attr('y2',y(t));
  g.append('text').attr('class','vz-tick').attr('x',-8).attr('y',y(t)).attr('dy','0.32em').attr('text-anchor','end').text(F(t))});
  g.append('line').attr('class','vz-axis').attr('x1',0).attr('x2',iw).attr('y1',ih).attr('y2',ih)}
function xticks(g,ticks,iw,ih){var per=ticks.length?iw/ticks.length:iw;var step=Math.max(1,Math.ceil(36/per));
  ticks.forEach(function(t,i){if(i%step)return;g.append('text').attr('class','vz-tick').attr('x',t.x).attr('y',ih+18).attr('text-anchor','middle').text(t.text)})}
function showTip(c,x,y,title,rows){var t=c.tip;t.selectAll('*').remove();
  t.append('div').attr('class','vz-tip-t').text(title);
  rows.forEach(function(r){var row=t.append('div').attr('class','vz-tip-r');if(r.color)row.append('i').style('background',r.color);row.append('b').text(r.v);row.append('span').text(r.k)});
  t.style('display','block');var tw=t.node().offsetWidth,th=t.node().offsetHeight;
  var left=x+14;if(left+tw>c.w)left=x-tw-14;if(left<0)left=0;var top=Math.max(0,Math.min(y-th/2,c.h-th));
  t.style('left',left+'px').style('top',top+'px')}

function drawLine(el,o){var c=setup(el,o.h||260);var m=LM,iw=c.w-m.l-m.r,ih=c.h-m.t-m.b;
  var d=o.data;var pts=d.map(function(q,i){return Object.assign({i:i},q)}).filter(function(q){return q.y!=null});
  var ymax=d3.max(pts,function(q){return q.y})||1;var y=d3.scaleLinear([0,ymax*1.12],[ih,0]).nice(4);
  var x=d3.scalePoint(d.map(function(q,i){return i}),[0,iw]).padding(0.4);
  var g=c.svg.append('g').attr('transform','translate('+m.l+','+m.t+')');
  grid(g,y,iw,ih);xticks(g,d.map(function(q,i){return q.tick?{x:x(i),text:q.tick}:null}).filter(Boolean),iw,ih);
  if(!pts.length)return;
  var ar=d3.area().x(function(q){return x(q.i)}).y0(ih).y1(function(q){return y(q.y)});
  var ln=d3.line().x(function(q){return x(q.i)}).y(function(q){return y(q.y)});
  g.append('path').attr('d',ar(pts)).style('fill',o.color).style('opacity',.1);
  if(o.ref&&o.ref.v!=null){g.append('line').attr('class','vz-ref').attr('x1',0).attr('x2',iw).attr('y1',y(o.ref.v)).attr('y2',y(o.ref.v));
    g.append('text').attr('class','vz-reflab').attr('x',iw).attr('y',y(o.ref.v)-5).attr('text-anchor','end').text(o.ref.label+' '+F(o.ref.v))}
  g.append('path').attr('d',ln(pts)).attr('class','vz-line').style('stroke',o.color);
  pts.filter(function(q){return q.out}).forEach(function(q){g.append('circle').attr('class','vz-out').attr('cx',x(q.i)).attr('cy',y(q.y)).attr('r',7)});
  var last=pts[pts.length-1];g.append('circle').attr('class','vz-dot').attr('cx',x(last.i)).attr('cy',y(last.y)).attr('r',4).style('fill',o.color);
  var cross=g.append('line').attr('class','vz-cross').attr('y1',0).attr('y2',ih).style('display','none');
  var dot=g.append('circle').attr('class','vz-dot').attr('r',4.5).style('fill',o.color).style('display','none');
  g.append('rect').attr('width',iw).attr('height',ih).style('fill','transparent').style('cursor',o.onClick?'pointer':'default')
    .on('pointermove',function(ev){var px=d3.pointer(ev,g.node())[0],best=pts[0],bd=1e9;
      pts.forEach(function(q){var dd=Math.abs(x(q.i)-px);if(dd<bd){bd=dd;best=q}});
      cross.style('display',null).attr('x1',x(best.i)).attr('x2',x(best.i));
      dot.style('display',null).attr('cx',x(best.i)).attr('cy',y(best.y));
      showTip(c,m.l+x(best.i),m.t+y(best.y),best.label,best.rows||[{k:o.name,v:F(best.y),color:o.color}])})
    .on('pointerleave',function(){cross.style('display','none');dot.style('display','none');c.tip.style('display','none')})
    .on('click',function(ev){if(!o.onClick)return;var px=d3.pointer(ev,g.node())[0],best=pts[0],bd=1e9;
      pts.forEach(function(q){var dd=Math.abs(x(q.i)-px);if(dd<bd){bd=dd;best=q}});o.onClick(best)})}

function roundTop(x,y,w,h,r){r=Math.min(r,h,w/2);return'M'+x+','+(y+h)+'L'+x+','+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'L'+(x+w-r)+','+y+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'L'+(x+w)+','+(y+h)+'Z'}

function drawStack(el,o){var c=setup(el,o.h||240);var m=LM,iw=c.w-m.l-m.r,ih=c.h-m.t-m.b;
  var cats=o.cats;var tot=function(q){return o.keys.reduce(function(s,k){return s+(q.vals[k.k]||0)},0)};
  var ymax=d3.max(cats,tot)||1;var y=d3.scaleLinear([0,ymax*1.1],[ih,0]).nice(4);
  var x=d3.scaleBand(cats.map(function(q){return q.id}),[0,iw]).paddingInner(.3).paddingOuter(.15);
  var bw=Math.max(6,Math.min(24,x.bandwidth()));
  var g=c.svg.append('g').attr('transform','translate('+m.l+','+m.t+')');
  grid(g,y,iw,ih);xticks(g,cats.map(function(q){return{x:x(q.id)+x.bandwidth()/2,text:q.label}}),iw,ih);
  cats.forEach(function(q){var cg=g.append('g').attr('class','vz-col');
    var x0=x(q.id)+(x.bandwidth()-bw)/2,cum=0;
    var present=o.keys.filter(function(k){return q.vals[k.k]>0});
    present.forEach(function(k,idx){var v=q.vals[k.k],yt=y(cum+v),yb=y(cum),gap=cum>0?2:0;var hh=Math.max(1,yb-yt-gap);
      if(idx===present.length-1)cg.append('path').attr('d',roundTop(x0,yt,bw,hh,4)).style('fill',k.color);
      else cg.append('rect').attr('x',x0).attr('y',yt).attr('width',bw).attr('height',hh).style('fill',k.color);cum+=v});
    g.append('rect').attr('x',x(q.id)).attr('y',0).attr('width',x.bandwidth()).attr('height',ih)
      .style('fill','transparent').style('cursor',o.onClick?'pointer':'default')
      .on('pointermove',function(){g.selectAll('.vz-col').classed('vz-dim',true);cg.classed('vz-dim',false);
        var rows=o.keys.map(function(k){return{k:k.label,v:q.vals[k.k]==null?'—':F(q.vals[k.k]),color:k.color}});
        if(o.keys.length>1)rows.push({k:'Total',v:F(tot(q))});
        showTip(c,m.l+x(q.id)+x.bandwidth()/2,m.t+y(tot(q)),q.title||q.label,rows)})
      .on('pointerleave',function(){g.selectAll('.vz-col').classed('vz-dim',false);c.tip.style('display','none')})
      .on('click',function(){if(o.onClick)o.onClick(q)})})}

var METRICS={tot:{name:'Assistance totale',w:'tot',m:'assist',sum:false,ci:0},ad:{name:'Adultes',w:'ad',m:'adultes',sum:false,ci:0},en:{name:'Enfants',w:'en',m:'enfants',sum:false,ci:1},vi:{name:'Nouveaux visiteurs',w:'vi',m:'visiteurs',sum:true,ci:2},sa:{name:'Appel du salut',w:'sa',m:'salut',sum:true,ci:4}};

function render(){
  var p=params;
  // Sync filters
  var fromEl=document.getElementById('f-from'),toEl=document.getElementById('f-to'),exEl=document.getElementById('f-excl'),mEl=document.getElementById('f-metric');
  if(fromEl)fromEl.value=String(p.from);if(toEl)toEl.value=String(p.to);if(exEl)exEl.checked=p.excl;if(mEl)mEl.value=p.metric;
  document.querySelectorAll('.seg button').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-g')===p.gran))});
  ['sw0','sw1','sw2','sw4'].forEach(function(id,i){var e=document.getElementById(id);if(e)e.style.background=COLORS[[0,1,2,4][i]]});

  var allW=weeks(p);var curW=allW.filter(function(r){return r.m>=p.from&&r.m<=p.to});
  var md=moisData(p);var kpi=kpiData(p);

  // Takeaway
  var ta=document.getElementById('takeaway');
  ta.textContent='Sur la période '+kpi.periode.toLowerCase()+', '+F(kpi.moy)+' personnes en moyenne à chaque dimanche, avec '+F(kpi.vi)+' nouveaux visiteurs et '+F(kpi.sa)+' réponses à l’appel du salut.';

  // KPI cards
  function setKPI(id,v){var e=document.getElementById(id);if(e)e.textContent=v}
  setKPI('v_moy',F(kpi.moy));setKPI('v_pic',F(kpi.pic));setKPI('v_enf',kpi.enf!=null?F(kpi.enf)+' %':'—');
  setKPI('v_vi',F(kpi.vi));setKPI('v_sa',F(kpi.sa));setKPI('v_bap',F(kpi.bap));
  setKPI('v_star',F(kpi.star));setKPI('v_fi',F(kpi.fi));

  function setDelta(id,v,goodUp,text){var e=document.getElementById(id);if(!e)return;e.className='kd';
    if(text){e.textContent=text;return}if(v==null){e.textContent='Pas de comparaison';return}
    var arrow=v>0?'▲ ':v<0?'▼ ':'';e.textContent=arrow+sgn(v);
    if(v!==0&&goodUp!=null)e.classList.add((v>0)===goodUp?'good':'bad')}
  var KD={moy:{d:'d_moy',u:' %',g:true},pic:{d:'d_pic'},enf:{d:'d_enf',u:' pt',g:null},vi:{d:'d_vi',u:' %',g:true},sa:{d:'d_sa',u:'',g:true},bap:{d:'d_bap',u:'',g:true},star:{d:'d_star',u:'',g:true},fi:{d:'d_fi',u:'',g:true}};
  Object.keys(KD).forEach(function(k){var c=KD[k];if(k==='pic'){setDelta('d_pic',null,null,kpi.pic_label||'—');return}
    var v=kpi[c.d],sr=k==='star'||k==='fi',half=!sr&&kpi.mode==='halves';
    var e=document.getElementById('d_'+k);if(!e)return;e.className='kd';
    if(v==null){e.textContent='Pas de comparaison';return}
    var arrow=v>0?'▲ ':v<0?'▼ ':'';var txt=arrow+sgn(v,c.u);
    txt+=half?' · '+kpi.cmp+(k==='vi'?' (par semaine)':''):' vs '+(sr?kpi.base_m:kpi.ref||'').toLowerCase();
    if(sr)txt+=' · relevé de '+(k==='star'?kpi.star_m:kpi.fi_m).toLowerCase();
    e.textContent=txt;if(v!==0&&c.g!=null)e.classList.add((v>0)===c.g?'good':'bad')});

  // Main chart
  var met=METRICS[p.metric]||METRICS.tot,color=COLORS[met.ci],unit=p.gran==='week'?'par semaine':(met.sum?'total par mois':'moyenne par dimanche');
  document.getElementById('main_title').textContent=met.name+' · '+unit;
  var el=document.getElementById('chart_main');
  if(p.gran==='week'){var lastM=null;
    drawLine(el,{h:270,color:color,name:met.name,
      data:curW.map(function(r){var tick=r.m!==lastM?MS[r.m-1]:null;lastM=r.m;
        return{label:r.label,y:r[met.w],out:r.out&&r[met.w]!=null,tick:tick,rows:[{k:met.name,v:F(r[met.w]),color:color}]}}),
      ref:{v:d3.mean(curW.map(function(r){return r[met.w]}).filter(function(v){return v!=null})),label:'Moyenne'}})}
  else{drawLine(el,{h:270,color:color,name:met.name,
    data:md.map(function(r){return{label:r.mois,y:r[met.m],tick:r.tick,m:r.m,rows:[{k:met.name,v:F(r[met.m]),color:color},{k:'Dimanches',v:String(r.semaines)}]}}),
    ref:{v:d3.mean(md.map(function(r){return r[met.m]}).filter(function(v){return v!=null})),label:'Moyenne'},
    onClick:function(q){params.from=q.m;params.to=q.m;params.gran='week';render()}})}

  // Stacked charts
  drawStack(document.getElementById('chart_att'),{h:240,
    keys:[{k:'adultes',label:'Adultes',color:COLORS[0]},{k:'enfants',label:'Enfants',color:COLORS[1]}],
    cats:md.map(function(r){return{id:r.m,label:r.tick,title:r.mois+' · moy. / dim.',vals:{adultes:r.adultes,enfants:r.enfants},m:r.m}}),
    onClick:function(q){params.from=q.m;params.to=q.m;params.gran='week';render()}});
  drawStack(document.getElementById('chart_new'),{h:240,
    keys:[{k:'visiteurs',label:'Nouveaux visiteurs',color:COLORS[2]},{k:'salut',label:'Appel du salut',color:COLORS[4]}],
    cats:md.map(function(r){return{id:r.m,label:r.tick,title:r.mois,vals:{visiteurs:r.visiteurs,salut:r.salut},m:r.m}}),
    onClick:function(q){params.from=q.m;params.to=q.m;params.gran='week';render()}});
  drawLine(document.getElementById('chart_star'),{h:200,color:COLORS[5],name:'STAR',
    data:md.map(function(r){return{label:r.mois,y:r.star,tick:r.tick}})});

  // Ministères
  var minEl=document.getElementById('list_min');minEl.replaceChildren();
  var minD=DATA.ministeres.map(function(r){return{nom:r.ministere,jan:N(r.janvier),dec:N(r.decembre),delta:N(r.decembre)-N(r.janvier)}}).sort(function(a,b){return a.delta-b.delta});
  var maxD=Math.max(1,d3.max(minD,function(r){return Math.abs(r.delta)}));
  minD.forEach(function(r){var li=document.createElement('div');li.className='mn-row';
    var nm=document.createElement('span');nm.textContent=r.nom;li.appendChild(nm);
    var tr=document.createElement('span');tr.className='mn-track';
    var neg=document.createElement('span');neg.className='mn-half neg';var pos=document.createElement('span');pos.className='mn-half pos';
    if(r.delta<0){var bi=document.createElement('i');bi.style.width=(Math.abs(r.delta)/maxD)*100+'%';neg.appendChild(bi)}
    if(r.delta>0){var bi2=document.createElement('i');bi2.style.width=(r.delta/maxD)*100+'%';pos.appendChild(bi2)}
    tr.appendChild(neg);tr.appendChild(pos);li.appendChild(tr);
    var v=document.createElement('span');v.className='mn-val';var b=document.createElement('b');b.textContent=sgn(r.delta);b.className=r.delta<0?'bad':r.delta>0?'good':'';
    v.appendChild(b);var sp=document.createElement('span');sp.textContent=' ('+r.jan+' → '+r.dec+')';v.appendChild(sp);li.appendChild(v);minEl.appendChild(li)});

  // Quality
  var qEl=document.getElementById('list_quality');qEl.replaceChildren();
  var allRaw=weeks({from:1,to:11,excl:false});
  allRaw.filter(function(r){return r.m>=p.from&&r.m<=p.to}).forEach(function(r){
    if(r.tot==null&&(r.bap||r.vi||r.sa)){var li=document.createElement('li');li.innerHTML='<b>'+r.label+' · Effectif non renseigné</b>';qEl.appendChild(li)}
    else if(r.tot!=null){if(r.out){var li2=document.createElement('li');li2.innerHTML='<b>'+r.label+' · Pic exceptionnel</b> — Effectif de '+r.tot;qEl.appendChild(li2)}
      if(r.ad!=null&&r.en!=null&&r.ad+r.en!==r.tot){var li3=document.createElement('li');li3.innerHTML='<b>'+r.label+' · Total ≠ adultes + enfants</b> — '+r.ad+' + '+r.en+' = '+(r.ad+r.en)+' pour '+r.tot;qEl.appendChild(li3)}}});
  if(!qEl.children.length){var li0=document.createElement('li');li0.textContent='Aucun point d’attention.';qEl.appendChild(li0)}

  // Weekly table
  var tb=document.getElementById('tbody_weeks');tb.replaceChildren();
  curW.forEach(function(r){var tr=document.createElement('tr');
    [r.label,F(r.tot),F(r.ad),F(r.en),F(r.cu),F(r.vi),F(r.sa),F(r.bap)].forEach(function(v){var td=document.createElement('td');td.textContent=v;tr.appendChild(td)});
    tb.appendChild(tr)});
}

// --- Bind filters ---
function bind(){
  var fromEl=document.getElementById('f-from'),toEl=document.getElementById('f-to'),exEl=document.getElementById('f-excl'),mEl=document.getElementById('f-metric');
  if(fromEl)fromEl.addEventListener('change',function(){params.from=Number(fromEl.value);render()});
  if(toEl)toEl.addEventListener('change',function(){params.to=Number(toEl.value);render()});
  if(exEl)exEl.addEventListener('change',function(){params.excl=exEl.checked;render()});
  if(mEl)mEl.addEventListener('change',function(){params.metric=mEl.value;render()});
  document.querySelectorAll('.seg button').forEach(function(b){b.addEventListener('click',function(){params.gran=b.getAttribute('data-g');render()})});
  document.getElementById('f-reset').addEventListener('click',function(){params={from:1,to:11,excl:false,gran:'week',metric:'tot'};render()});
  window.addEventListener('resize',render);
}

bind();
init();
})();
