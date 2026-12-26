'use strict';
/* true só na prévia dentro do Claude: lá não há acesso ao Banco Central nem modo sem internet */
const PREVIA=!!window.PREVIA, VERSAO='1.2';
/* ================= estado ================= */
const HOJE=new Date(), mesDe=(d,k=0)=>{const x=new Date(d.getFullYear(),d.getMonth()+k,1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')};
const TX_HOJE={selic:13.75,cdi:13.65,ipca:4.82,tr:.1705,cen:'hoje',ref:'dez/2026'};
const TX_LONGO={selic:10.5,cdi:10.4,ipca:4,tr:.1,cen:'longo',ref:'Focus 2029'};
const PADRAO=()=>({
  tema:1,nome:'Elisson',foto:'',off:-5,offW:0,viu2:false,
  tx:{...TX_HOJE},txHoje:{...TX_HOJE},
  j:{modo:'final',ini:0,dep:1000,taxa:1,un:'m',de:mesDe(HOJE,1),n:60,alvo:100000,comeco:true,ir:false,inf:false,wa:1,wb:60},
  a:{modo:'montante',prod:'cdb',pct:100,ali:15,X:10000,M:1000000,M0:50000,D:2000,anos:20,dur:30,ir:true,inf:true,cor:true},
  salvas:[],ativa:{j:'',a:''}
});
let S=PADRAO();
try{const g=JSON.parse(localStorage.getItem('rende')||'null');if(g){const p=PADRAO();S={...p,...g,tx:{...p.tx,...g.tx},txHoje:{...p.txHoje,...g.txHoje},j:{...p.j,...g.j},a:{...p.a,...g.a}}}}catch(e){}
const guarda=()=>{try{localStorage.setItem('rende',JSON.stringify(S))}catch(e){}};
/* navegação (não fica salva) */
const U={rota:'home',sub:'res',det:false,sheet:null,sc:{},anos:{},hj:'j'};

/* ================= formatos ================= */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n0=v=>Math.round(v).toLocaleString('pt-BR');
const n2=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const pc=(v,d=2)=>v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})+'%';
const curto=v=>{const a=Math.abs(v);const f=(x,d)=>x.toLocaleString('pt-BR',{maximumFractionDigits:d});return a>=1e9?f(v/1e9,1)+' bi':a>=1e6?f(v/1e6,a>=1e7?0:1)+' mi':a>=1e4?f(v/1e3,0)+' mil':a>=1e3?f(v/1e3,1)+' mil':f(v,0)};
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESG=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const somaMes=(ym,k)=>{const[a,m]=ym.split('-').map(Number);return mesDe(new Date(a,m-1,1),k)};
const difMes=(a,b)=>{const[x,y]=a.split('-').map(Number),[z,w]=b.split('-').map(Number);return(z-x)*12+w-y};
const mesT=ym=>{const[a,m]=ym.split('-').map(Number);return MES[m-1]+'/'+a};
const mesC=ym=>{const[a,m]=ym.split('-').map(Number);return MES[m-1]+'/'+String(a).slice(2)};
const pl=(n,s,p)=>n+' '+(n===1?s:p);
const prazoT=n=>{const a=Math.floor(n/12),m=n%12;return[a?pl(a,'ano','anos'):'',m||!a?pl(m,'mês','meses'):''].filter(Boolean).join(' e ')};
const cx=document.createElement('canvas').getContext('2d');
const FONTE={1:'800 100px Montserrat',2:'600 100px Poppins',3:'700 100px Arial',4:'600 100px Montserrat'};
const fit=(t,txt,max,w)=>{cx.font=FONTE[t];const m=cx.measureText(txt).width/100;return Math.max(10,Math.min(max,Math.floor(w/m*10)/10))};
/* número grande com R$ pequeno em cima, do jeito das fotos */
const RS=v=>`<sup>R$</sup>${v}`;
function big(t,h,max,w){
  const pl0=(h.pre?'R$':'').replace('R$','R')+h.txt+(h.suf?h.suf.slice(0,4):'');
  const f=fit(t,pl0,max,w);
  return`<span class="big" style="font-size:${f}px">${h.pre?'<sup>R$</sup>':''}${h.html||h.txt}${h.suf?`<small>${h.suf}</small>`:''}</span>`;
}

/* ================= contas ================= */
const MJ={final:'Quanto terei',dep:'Quanto depositar',taxa:'Qual taxa preciso',prazo:'Quanto tempo leva'};
const MJD={final:'Deposito X por mês e vejo o total',dep:'Quero chegar em um valor até tal mês',taxa:'Quanto precisa render para eu chegar lá',prazo:'Em quantos meses chego no valor'};
const MA={montante:'Quanto preciso ter',renda:'Quanto vou receber',taxa:'Qual taxa preciso',dep:'Quanto juntar por mês',quando:'Quando me aposento',dura:'Quanto tempo dura',gastar:'Gastar até o fim'};
const MAD={montante:'Quero X por mês sem mexer no capital',renda:'Tenho um montante, quanto pinga por mês',taxa:'Tenho um montante e quero X por mês',dep:'Depósito mensal até a aposentadoria',quando:'Deposito tanto por mês, em quanto tempo chego',dura:'Retiro X por mês até o capital acabar',gastar:'Capital para receber X por mês durante N anos'};
const taxaMes=()=>S.j.un==='m'?S.j.taxa/100:C.a2m(S.j.taxa/100);
const inflM=()=>C.a2m(S.tx.ipca/100);

function rj(){
  const j=S.j,b={ini:j.ini,dep:j.dep,i:taxaMes(),n:j.n,comeco:j.comeco,ir:j.ir,f:inflM()};
  let h,erro='',p={...b};
  if(j.modo==='dep'){p.dep=C.depositoPara(b,j.alvo);h={lab:'Depósito por mês',txt:n0(p.dep),pre:1}}
  else if(j.modo==='taxa'){
    const t=C.taxaPara(b,j.alvo);
    if(t===null){erro='Nem 100% ao mês chega nesse valor';p.i=b.i;h={lab:'Taxa necessária',txt:'—'}}
    else{p.i=t;h={lab:'Taxa necessária',txt:pc(j.un==='m'?t*100:C.m2a(t)*100),suf:j.un==='m'?' ao mês':' ao ano'}}
  }else if(j.modo==='prazo'){
    const n=C.prazoPara(b,j.alvo);
    if(n===null){erro='Não chega nesse valor nem em 100 anos';p.n=12;h={lab:'Tempo necessário',txt:'—'}}
    else{p.n=Math.max(1,n);h={lab:'Tempo necessário',txt:String(n),suf:n===1?' mês':' meses'}}
  }
  const s=C.juros(p);
  if(!h)h={lab:'Valor final',txt:n0(s.liquido),pre:1};
  const fim=somaMes(j.de,p.n-1),rend=s.liquido-s.depositado;
  let msg=erro?{ok:0,t:erro}:j.modo==='prazo'?{ok:1,t:`Você chega lá em ${mesT(fim)}`}:j.modo==='dep'&&p.dep===0?{ok:1,t:'O valor inicial já chega lá sozinho'}:p.i<=b.f?{ok:0,t:'Essa taxa perde para a inflação'}:{ok:1,t:`Rendeu R$ ${n0(rend)} em ${pl(p.n,'mês','meses')}`};
  return{h,s,p,fim,rend,erro,msg,vals:[p.ini,...s.linhas.map(l=>l.saldo)],rot:k=>k?mesC(somaMes(j.de,k-1)):'início',f:b.f};
}
function cfg(prod){
  const a=S.a,x=S.tx;
  return prod==='cdb'?{i:C.a2m(x.cdi/100*a.pct/100),t:a.ir?a.ali/100:0,f:a.inf?inflM():0}:{i:C.poupMes(x.selic/100,x.tr/100),t:0,f:a.inf?inflM():0};
}
const NP={cdb:'CDB',pou:'Poupança'};
function ra(prod=S.a.prod){
  const a=S.a,c=cfg(prod),alvo=C.montantePara(a.X,c),anos30=Array.from({length:361},(_,k)=>k);
  let h,M=0,X=a.X,erro='',vals=null,cap=0,cc=c,n=null,num=0,vt='Seu saque ao longo dos anos';
  const naoDa='Rende menos que a inflação: só gastando o capital';
  const saque=x=>anos30.map(k=>x*Math.pow(1+c.f,k));
  switch(a.modo){
    case'montante':M=alvo||0;num=M;if(alvo===null)erro=naoDa;h={lab:'Você precisa ter',txt:erro?'—':n0(M),pre:!erro};vals=saque(X);break;
    case'renda':M=a.M;X=C.rendaDe(M,c);num=X;if(X<=0){erro=naoDa;X=0;num=0}h={lab:'Você recebe por mês',txt:n0(X),pre:1};vals=saque(X);break;
    case'taxa':{M=a.M;const t=C.taxaRenda(X,M,c);
      if(t===null||t>1){erro='Informe um montante maior';h={lab:'Precisa render',txt:'—'};}
      else{num=C.m2a(t)*100;cc={...c,i:t};h={lab:prod==='cdb'?`Precisa render (${n0(num/S.tx.cdi*100)}% do CDI)`:'Precisa render',txt:pc(num),suf:' ao ano'};}
      vals=saque(X);break}
    case'dep':{M=alvo||0;if(alvo===null){erro=naoDa;h={lab:'Juntar por mês',txt:'—'};vals=[0,0]}
      else{n=a.anos*12;num=C.depositoAposentar(M,a.M0,n,c,a.cor);h={lab:'Juntar por mês',txt:n0(num),pre:1};vals=C.juntar(a.M0,num,n,c,a.cor)}vt='Seu capital, em dinheiro de hoje';break}
    case'quando':{M=alvo||0;if(alvo===null){erro=naoDa;h={lab:'Tempo até lá',txt:'—'};vals=[0,0]}
      else{n=C.quandoAposentar(M,a.M0,a.D,c,a.cor);num=n;
        if(n===null){erro='Com esse depósito não chega nem em 100 anos';h={lab:'Tempo até lá',txt:'—'};vals=C.juntar(a.M0,a.D,360,c,a.cor)}
        else{h={lab:`Tempo até lá, em ${mesT(mesDe(HOJE,n))}`,...tempo(n)};vals=C.juntar(a.M0,a.D,Math.max(1,n),c,a.cor)}}vt='Seu capital, em dinheiro de hoje';break}
    case'dura':{M=a.M;const d=C.duracao(M,X,c);vals=d.linhas;num=d.meses;h=d.meses===null?{lab:'O capital',txt:'Não acaba'}:{lab:'O capital dura',...tempo(d.meses)};if(vals.length<2)vals=[M,0];vt='Seu capital, em dinheiro de hoje';break}
    case'gastar':n=a.dur*12;M=C.montantePrazo(X,n,c);num=M;h={lab:`Para receber por ${pl(a.dur,'ano','anos')}`,txt:n0(M),pre:1};vals=C.duracao(M*(1+1e-9),X,c).linhas;vt='Seu capital, em dinheiro de hoje';break;
  }
  const q=C.quebra(M,cc);cap=Math.max(0,X-q.livre);if(cap<.5)cap=0;
  let msg;
  if(erro)msg={ok:0,t:erro};
  else if(a.modo==='taxa')msg=cc.i<=c.i?{ok:1,t:`${NP[prod]} de hoje já paga isso`}:{ok:0,t:`${NP[prod]} de hoje rende menos: ${pc(C.m2a(c.i)*100)} ao ano`};
  else if(cap)msg={ok:0,t:'O capital vai sendo usado aos poucos'};
  else if(!a.inf)msg={ok:0,t:'Sem descontar a inflação, a renda perde valor'};
  else msg={ok:1,t:'O capital acompanha a inflação'};
  return{h,M,X,q,cap,c:cc,erro,msg,vals,vt,num,prod,rot:k=>k%12?`${Math.floor(k/12)}a ${k%12}m`:k?pl(k/12,'ano','anos'):'hoje'};
}
function tempo(n){const a=Math.floor(n/12),m=n%12;return{txt:(a?a+'anos':'')+(m||!a?' '+m+'mes':''),html:(a?`${a}<small>${a===1?'ano':'anos'}</small>`:'')+(m||!a?` ${m}<small>${m===1?'mês':'meses'}</small>`:'')}}
const heroT=h=>(h.pre?'R$ ':'')+h.txt.replace('anos',' anos').replace('mes',' m')+(h.suf||'');
/* rendimento entre dois meses */
function janela(r){
  const n=r.p.n,a=Math.min(Math.max(1,S.j.wa),n),b=Math.min(Math.max(a,S.j.wb),n);
  let v=0;for(let k=a;k<=b;k++)v+=r.s.linhas[k-1].juro;
  return{a,b,v,m1:somaMes(S.j.de,a-1),m2:somaMes(S.j.de,b-1)};
}
const partes=r=>{const b=r.q.bruto||1;return{ir:r.q.ir/b,inf:Math.min(1,r.q.inf/b),eu:Math.max(0,r.q.livre/b)}};

/* ================= campos ================= */
function campos(tab){
  if(tab==='j'){
    const j=S.j,r=rj(),m=j.modo,o=[];
    if(m!=='final')o.push({k:'j.alvo',lab:'Quero chegar em',ty:'brl',ic:'alvo'});
    o.push({k:'j.ini',lab:'Valor inicial',ty:'brl',ic:'cofre'});
    if(m!=='dep')o.push({k:'j.dep',lab:'Depósito por mês',ty:'brl',ic:'moeda'});
    if(m!=='taxa')o.push({k:'j.taxa',lab:'Taxa de juros',ty:'pct',ic:'pct',sub:j.un==='m'?`= ${pc(C.m2a(j.taxa/100)*100)} ao ano`:`= ${pc(C.a2m(j.taxa/100)*100,4)} ao mês`});
    o.push({k:'j.un',lab:'Taxa por',ty:'opt',ic:'troca',val:j.un==='m'?'Mês':'Ano'});
    o.push({k:'j.de',lab:'Mês de início',ty:'mes',ic:'cal',val:mesT(j.de)});
    if(m!=='prazo'){o.push({k:'j.ate',lab:'Mês final',ty:'mes',ic:'cal',val:mesT(r.fim)});o.push({k:'j.n',lab:'Quantos meses',ty:'int',ic:'rel'})}
    o.push({k:'j.comeco',lab:'Deposito no',ty:'opt',ic:'cal',val:j.comeco?'Começo do mês':'Fim do mês'});
    o.push({k:'j.ir',lab:'Descontar IR',ty:'tog',ic:'doc',sub:'como no CDB'});
    o.push({k:'j.inf',lab:'Ver inflação',ty:'tog',ic:'sobe',sub:'valor em dinheiro de hoje'});
    return o.map(val);
  }
  const a=S.a,m=a.modo,o=[],cdb=a.prod==='cdb';
  if(m!=='renda')o.push({k:'a.X',lab:'Quero por mês',ty:'brl',ic:'moeda'});
  if(['renda','taxa','dura'].includes(m))o.push({k:'a.M',lab:'Montante que tenho',ty:'brl',ic:'cofre'});
  if(['dep','quando'].includes(m))o.push({k:'a.M0',lab:'Já tenho guardado',ty:'brl',ic:'cofre'});
  if(m==='quando')o.push({k:'a.D',lab:'Deposito por mês',ty:'brl',ic:'moeda'});
  if(m==='dep')o.push({k:'a.anos',lab:'Aposentar em',ty:'int',ic:'rel',uni:['ano','anos']});
  if(m==='gastar')o.push({k:'a.dur',lab:'Receber durante',ty:'int',ic:'rel',uni:['ano','anos']});
  o.push({k:'a.prod',lab:'Onde aplico',ty:'opt',ic:'banco',val:NP[a.prod]});
  if(cdb){o.push({k:'a.pct',lab:'CDB paga',ty:'pct0',ic:'pct',sub:'do CDI'});o.push({k:'tx.cdi',lab:'CDI ao ano',ty:'pct',ic:'sobe'})}
  else{o.push({k:'tx.selic',lab:'Selic ao ano',ty:'pct',ic:'sobe'});o.push({k:'tx.tr',lab:'TR ao mês',ty:'pct4',ic:'pct'})}
  o.push({k:'a.inf',lab:'Descontar inflação',ty:'tog',ic:'sobe',sub:'repõe todo mês'});
  if(a.inf)o.push({k:'tx.ipca',lab:'Inflação ao ano',ty:'pct',ic:'pct'});
  if(cdb){o.push({k:'a.ir',lab:'Descontar IR',ty:'tog',ic:'doc',sub:'desligue para LCI/LCA'});if(a.ir)o.push({k:'a.ali',lab:'Alíquota do IR',ty:'opt',ic:'doc',val:pc(a.ali,a.ali%1?1:0),sub:{15:'acima de 2 anos',17.5:'1 a 2 anos',20:'6 meses a 1 ano',22.5:'até 6 meses'}[a.ali]})}
  if(['dep','quando'].includes(m))o.push({k:'a.cor',lab:'Depósito sobe com a inflação',ty:'tog',ic:'sobe'});
  return o.map(val);
}
const pega=k=>{const[g,c]=k.split('.');return S[g][c]};
function val(f){
  if(f.val===undefined){const v=pega(f.k);f.val=f.ty==='brl'?n0(v):f.ty==='int'?(f.uni?pl(v,...f.uni):String(v)):f.ty==='tog'?(v?'Sim':'Não'):f.ty==='pct0'?pc(v,v%1?1:0):f.ty==='pct4'?pc(v,4):pc(v)}
  f.act=f.ty==='tog'||f.ty==='opt'?`gira|${f.k}`:`edita|${f.k}`;
  f.vh=f.ty==='brl'?RS(f.val):f.val;
  return f;
}
/* linhas de resultado: s = sinal, tom */
function linhas(tab){
  if(tab==='j'){
    const r=rj(),s=r.s,o=[{lab:'Depositado',sub:pl(r.p.n,'mês','meses'),v:s.depositado,tom:''},{lab:'Juros',sub:s.depositado?'+'+pc(s.juros/s.depositado*100,1):'',v:s.juros,tom:'mais'}];
    if(S.j.ir){o.push({lab:'IR no resgate',sub:s.juros?pc(s.imposto/s.juros*100,1)+' dos juros':'',v:-s.imposto,tom:'menos'});o.push({lab:'Líquido',sub:mesT(r.fim),v:s.liquido,tom:'tot'})}
    else o.push({lab:'Total',sub:mesT(r.fim),v:s.liquido,tom:'tot'});
    if(S.j.inf)o.push({lab:'Em dinheiro de hoje',sub:`inflação ${pc(S.tx.ipca)} a.a.`,v:s.hoje,tom:''});
    return o;
  }
  const r=ra(),q=r.q,o=[{lab:'Rende bruto',sub:pm(q.bruto,r),v:q.bruto,tom:'mais'}];
  o.push(r.prod==='cdb'&&S.a.ir?{lab:`IR de ${pc(r.c.t*100,r.c.t*100%1?1:0)}`,sub:pm(q.ir,r),v:-q.ir,tom:'menos'}:{lab:'IR',sub:'isento',v:0,tom:''});
  if(S.a.inf)o.push({lab:'Inflação',sub:pm(q.inf,r),v:-q.inf,tom:'menos'});
  if(r.cap)o.push({lab:'Sai do capital',sub:pm(r.cap,r),v:r.cap,tom:'mais'});
  o.push({lab:'Fica para você',sub:pm(r.erro?0:r.X,r),v:r.erro?0:r.X,tom:'tot'});
  return o;
}
/* quanto um valor mensal representa do montante */
const pm=(v,r)=>pc(r.M?v/r.M*100:0,3)+' ao mês';
/* CDB e poupança lado a lado, em % do montante por mês */
function tabCmp(){
  const [c,p]=['cdb','pou'].map(cfg),l=(t,f,k='')=>`<tr class="${k}"><th scope="row">${t}</th><td>${f(c)}</td><td>${f(p)}</td></tr>`,x=(v,g='')=>(v?g:'')+pc(v*100,3);
  return`<table class="tbc"><thead><tr><th>Ao mês</th><th>CDB</th><th>Poupança</th></tr></thead><tbody>${l('Rende bruto',k=>x(k.i))}${l('IR',k=>k.t?x(k.i*k.t,'− '):'isento')}${S.a.inf?l('Inflação',k=>x(k.f,'− ')):''}${l('Sobra',k=>(C.sobra(k)<0?'− ':'')+x(Math.abs(C.sobra(k))),'tt')}</tbody></table>`;
}
const sinal=(v,d=n2)=>(v<0?'− ':'')+d(Math.abs(v));

/* ================= ícones ================= */
const I={
 chevB:'<path d="M6 9l6 6 6-6"/>',chevC:'<path d="M6 15l6-6 6 6"/>',chevE:'<path d="M15 5l-7 7 7 7"/>',chevD:'<path d="M9 5l7 7-7 7"/>',
 seta:'<path d="M4 12h15M13 6l6 6-6 6"/>',lapis:'<path d="M5 4.5l3-1 11 13 .5 4-4-.8L4.300 7z"/><path d="M8 9l3-2.500"/>',gira:'<path d="M12 19H8.500a7 7 0 1 1 7-7v4"/><path d="M11.500 12.500l4 4 4-4"/>',
 nuvem:'<path d="M7 17a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 9a4 4 0 0 1 0 8"/><path d="M12 11v9M9 17l3 3 3-3"/>',
 casa:'<path d="M4 10.500L12 4l8 6.500V20h-5v-6H9v6H4z"/>',doc:'<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M9 11h6M9 14h6M9 17h4M14 3.500V8h4.500"/>',
 sol:'<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 5v3.500M4.500 9.500l2 2M19.500 9.500l-2 2"/>',grade:'<circle cx="7.500" cy="7.500" r="3.300"/><circle cx="16.500" cy="7.500" r="3.300"/><circle cx="7.500" cy="16.500" r="3.300"/><circle cx="16.500" cy="16.500" r="3.300"/>',
 mais:'<path d="M12 4v16M4 12h16"/>',eng:'<circle cx="12" cy="12" r="3.200"/><path d="M12 2.800l1.200 2.700 2.200.9 2.800-1 1.600 1.600-1 2.800.9 2.200 2.700 1.200-2.700 1.200-.9 2.200 1 2.800-1.600 1.600-2.800-1-2.200.9L12 21.200l-1.200-2.700-2.200-.9-2.800 1-1.600-1.600 1-2.800-.9-2.200L1.600 12l2.700-1.200.9-2.200-1-2.800 1.600-1.600 2.800 1 2.200-.9z" transform="translate(1.200 1.200) scale(.9)"/>',
 cima:'<path d="M12 20V5M6 11l6-6 6 6"/>',baixo:'<path d="M12 4v15M6 13l6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',ok:'<path d="M5 12.500l4.500 4.500L19 7"/>',apaga:'<path d="M9 6h11v12H9l-5-6z"/><path d="M12 10l4 4M16 10l-4 4"/>',
 moeda:'<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9c-.5-1-1.500-1.400-2.800-1.400-1.600 0-2.700.8-2.700 2 0 3 5.600 1.600 5.600 4.600 0 1.300-1.200 2.200-2.900 2.200-1.500 0-2.600-.6-3-1.700M12 5.800v12.400"/>',
 cofre:'<path d="M4 7.500h16v11H4zM4 7.500l2-3h11l1 3"/><path d="M15 12h5v3h-5z"/>',pct:'<path d="M6 18L18 6"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>',cal:'<path d="M4 6h16v14H4zM4 10h16M8 3.500V7M16 3.500V7"/>',rel:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
 alvo:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',troca:'<path d="M4 9h15l-4-4M20 15H5l4 4"/>',sobe:'<path d="M4 17l5.500-6 4 3.500L20 7M15 7h5v5"/>',banco:'<path d="M4 9.500L12 4l8 5.500zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.500h16"/>',marca:'<path d="M6.500 4h11v16.500L12 16l-5.500 4.500z"/>',cmp:'<path d="M5 20V10M10 20V5M15 20v-8M20 20V8"/>',cam:'<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.200"/>'
};
const ic=(n,s=24,w=2)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
/* ícones de duas cores da barra da foto 1 */
const D1={
 j:'<path class="a" d="M15 33C8 29 4 23 4 9c5 0 8-2 11-5 3 3 6 5 11 5v3"/><g class="b"><path d="M17 16h7l5-4M17 23h15M17 30h7l5 4"/><circle cx="32" cy="11" r="2.400"/><circle cx="34" cy="23" r="2.400"/><circle cx="32" cy="35" r="2.400"/></g>',
 a:'<path class="a" d="M29 16V4H4v28h13M4 27h12M10 4v23"/><path class="b f" d="M28 20l2.500 5.200 5.700.7-4.200 3.900 1.100 5.700-5.100-2.800-5.100 2.800 1.100-5.700-4.200-3.900 5.700-.7z"/>',
 s:'<circle class="a" cx="17" cy="11" r="7.500"/><path class="a" d="M4 34c0-8 5-13 13-13 4 0 7 1 9 3M4 34h10"/><path class="b" d="M22 27h9a3.500 3.500 0 1 1 0 7h-9a3.500 3.500 0 1 1 0-7z"/>',
 c:'<path class="a" d="M8 12H4V7a3 3 0 0 1 3-3h20a3 3 0 0 0-3 3v8M8 5v22h7M28 27h7v-5h-6"/><circle class="b" cx="21" cy="22" r="5"/><path class="b" d="M18 27v8l3-2 3 2v-8"/>'
};
let uid=0;

/* ================= gráficos ================= */
const GR={};
function caminho(P){
  if(P.length<3)return'M'+P.map(p=>p.join(' ')).join('L');
  const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  let s=`M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for(let i=0;i<n-1;i++){const h=(P[i+1][0]-P[i][0])/3;s+=`C${(P[i][0]+h).toFixed(1)} ${(P[i][1]+m[i]*h).toFixed(1)} ${(P[i+1][0]-h).toFixed(1)} ${(P[i+1][1]-m[i+1]*h).toFixed(1)} ${P[i+1][0].toFixed(1)} ${P[i+1][1].toFixed(1)}`}
  return s;
}
/* devolve o bloco arrastável; id guarda a posição do dedo */
function grafico(t,id,r,o={}){
  const W=o.w||402,H=o.h||200,l=o.l||0,ri=o.r||0,tp=o.t||20,bt=o.b||30,v=r.vals,n=v.length-1;
  const des=()=>{
    const k=Math.min(n,U.sc[id]??n),mx=Math.max(...v)*1.02||1,mn=o.zero===false?Math.min(...v)*.98:0;
    const X=i=>l+(W-l-ri)*(n?i/n:0),Y=x=>tp+(H-tp-bt)*(1-(x-mn)/((mx-mn)||1));
    const pt=[],q=Math.min(n,36);for(let i=0;i<=q;i++){const a=Math.round(i*n/q);pt.push([X(a),Y(v[a])])}
    const p=caminho(pt),kx=X(k),ky=Y(v[k]),g='g'+(++uid);let s='';
    const dica=(x,y,c)=>`<text x="${Math.max(l+34,Math.min(W-ri-38,x))}" y="${y}" text-anchor="middle" class="${c}">${curto(v[k])}</text>`;
    if(t===2){
      for(let i=0;i<4;i++){const y=tp+(H-tp-bt)*i/3;s+=`<text x="0" y="${y+4}" class="ey">${curto(mx-(mx-mn)*i/3)}</text><line x1="${l-8}" x2="${W}" y1="${y}" y2="${y}" class="gr"/>`}
      s=`<defs><linearGradient id="${g}" x1="0" x2="1"><stop stop-color="#3E63E8"/><stop offset="1" stop-color="#A5E9F5"/></linearGradient><filter id="${g}f" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7"/></filter></defs>`+s+
       `<path d="${p}" stroke="url(#${g})" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="${kx}" cy="${ky}" r="15" fill="#5E8BF6" opacity=".9" filter="url(#${g}f)"/><circle cx="${kx}" cy="${ky}" r="13" fill="#fff"/>`;
      s+=`<text x="${kx<W/2?Math.max(l,kx-8):kx-22}" y="${kx<W/2?ky-24:ky+(v[k]<v[0]?-18:3)}" text-anchor="${kx<W/2?'start':'end'}" class="ev">${curto(v[k])}<tspan class="ed"> ${r.rot(k)}</tspan></text>`;
    }else if(t===3){
      s=`<defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#6BF6FB" stop-opacity=".62"/><stop offset="1" stop-color="#6BF6FB" stop-opacity=".05"/></linearGradient></defs><path d="${p}L${X(n)} ${H-bt}L${X(0)} ${H-bt}Z" fill="url(#${g})"/><path d="${p}" stroke="#6BF6FB" stroke-width="3" fill="none" stroke-linejoin="round"/>
       <line x1="${kx}" x2="${kx}" y1="${tp-26}" y2="${H-bt+4}" stroke="#0E1322" stroke-width="2"/><circle cx="${kx}" cy="${ky}" r="14" fill="#6BF6FB"/><text x="${kx>W*.6?kx-12:kx+12}" y="${tp-12}" text-anchor="${kx>W*.6?'end':'start'}" class="ev">R$ ${curto(v[k])}</text><line x1="0" x2="${W}" y1="${H-bt+22}" y2="${H-bt+22}" stroke="#C9D3DE" stroke-width="1.300"/>`;
      const q5=Math.min(4,n),ks=[...Array(q5+1)].map((_,i)=>Math.round(i*n/(q5||1)));let pr=0;ks.forEach((a,i)=>{if(Math.abs(a-k)<Math.abs(ks[pr]-k))pr=i});
      ks.forEach((a,i)=>{const x=l+14+(W-l-ri-28)*i/(q5||1);s+=`<text x="${x}" y="${H-bt+46}" text-anchor="middle" class="ex">${i===pr?r.rot(k):r.rot(a)}</text><circle cx="${x}" cy="${H-bt+68}" r="8" fill="${i===pr?'#6BF6FB':'#46506C'}"/>`});
    }else{
      s=`<defs><linearGradient id="${g}" x1="0" x2="1"><stop stop-color="#3C5FB4"/><stop offset=".5" stop-color="#52C3E0"/><stop offset="1" stop-color="#6FE0E8"/></linearGradient></defs><path d="${p}" stroke="url(#${g})" stroke-width="3.500" fill="none"/>`;
      const mx2=Math.max(l+24,Math.min(W-ri-24,kx));
      s+=`<line x1="${mx2}" x2="${mx2}" y1="${ky}" y2="${H-22}" stroke="#52C3E0" stroke-width="3"/><circle cx="${mx2}" cy="${ky}" r="7" fill="#52C3E0"/>`+dica(mx2,ky-18,'ev');
      const q6=Math.min(5,n);for(let i=0;i<=q6;i++){const a=Math.round(i*n/(q6||1)),x=l+24+(W-l-ri-48)*i/(q6||1);if(Math.abs(x-mx2)>36)s+=`<text x="${x}" y="${H-16}" text-anchor="middle" class="ex">${o.ano?r.rot(a).replace(/ anos?/,'a').replace('hoje','0'):a}</text>`}
      s+=`<circle cx="${mx2}" cy="${H-22}" r="21" fill="#52C3E0"/><text x="${mx2}" y="${H-17}" text-anchor="middle" class="en">${o.ano?Math.round(k/12)+'a':k}</text>`;
    }
    return`<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" role="img" aria-label="Gráfico: ${curto(v[k])} em ${r.rot(k)}">${s}</svg>`;
  };
  GR[id]={des,n,l:l/W,r:ri/W};
  return`<div class="graf" data-g="${id}">${des()}</div>`;
}
const arco=(cx0,cy,r,a,b)=>{b=Math.min(b,a+359.9);const f=x=>[cx0+r*Math.sin(x*Math.PI/180),cy-r*Math.cos(x*Math.PI/180)].map(z=>z.toFixed(2)).join(' ');return`M${f(a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${f(b)}`};
function rosca1(u,p1,p2,c1,c2){ /* foto 1: lavanda, dois trechos marinho, bolinha branca */
  const R=66,g1=Math.max(0,p1)*360,g2=Math.max(0,p2)*360,i1=Math.min(62,Math.max(0,360-g1-g2)*.35),kn=360-g2;
  const k=[78+R*Math.sin(kn*Math.PI/180),78-R*Math.cos(kn*Math.PI/180)];
  return`<div class="ros"><svg width="156" height="156" viewBox="0 0 156 156" aria-hidden="true"><circle cx="78" cy="78" r="${R}" stroke="#98A6F9" stroke-width="20" fill="none"/>${g1>.5?`<path d="${arco(78,78,R,i1,i1+g1)}" stroke="#323D59" stroke-width="20" fill="none"/>`:''}${g2>.5?`<path d="${arco(78,78,R,kn,360)}" stroke="#323D59" stroke-width="20" fill="none"/>`:''}<circle cx="${k[0]}" cy="${k[1]}" r="10.500" fill="#fff"/></svg><div class="roc"><b>${c1}</b><span>${c2}</span></div></div>`;
}
const gota=t=>`<div class="gota"><svg width="48" height="42" viewBox="0 0 48 42"><path d="M1 27L12 9a19 19 0 1 1 3 26z" fill="#323D59"/></svg><b>${t}</b><i></i></div>`;
function anel2(f,dentro){
  const g='g'+(++uid),a=Math.max(4,Math.min(1,f)*360),k=[125+113*Math.sin(a*Math.PI/180),125-113*Math.cos(a*Math.PI/180)];
  return`<div class="anel"><svg width="250" height="250" viewBox="0 0 250 250" aria-hidden="true"><defs><linearGradient id="${g}" x1=".7" y1="0" x2=".2" y2="1"><stop stop-color="#3D63EC"/><stop offset=".55" stop-color="#6A97F5"/><stop offset="1" stop-color="#A5E9F5"/></linearGradient><filter id="${g}f" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7"/></filter></defs><circle cx="125" cy="125" r="113" stroke="#3A3B50" stroke-width="7" fill="none"/><path d="${arco(125,125,113,0,a)}" stroke="url(#${g})" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="${k[0]}" cy="${k[1]}" r="15" fill="#6BA0F8" filter="url(#${g}f)"/><circle cx="${k[0]}" cy="${k[1]}" r="13" fill="#fff"/></svg><div class="anc">${dentro}</div></div>`;
}
const faisca=(tom)=>`<svg class="fa ${tom}" width="62" height="28" viewBox="0 0 62 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 25C14 27 14 16 23 18S33 8 41 10 50 4 57 4"/><circle cx="58" cy="4" r="2.500" fill="currentColor"/></svg>`;
const anel4=(f,cor,i)=>`<svg width="142" height="142" viewBox="0 0 142 142" aria-hidden="true"><circle cx="71" cy="71" r="47" fill="#203D75"/><path d="${arco(71,71,65,-40,-40+Math.max(8,f*359))}" stroke="${cor}" stroke-width="7" fill="none" stroke-linecap="round"/><g transform="translate(56 56) scale(1.250)" stroke="#fff" stroke-width="2.400" fill="none" stroke-linecap="round" stroke-linejoin="round">${I[i]}</g></svg>`;

/* ================= telas ================= */
const b=(a,h,c='',l='')=>`<button data-a="${a}" class="${c}"${l?` aria-label="${l}"`:''}>${h}</button>`;
const av=()=>S.foto?`<img src="${S.foto}" alt="">`:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="18" r="8.500"/><path d="M8 41c0-10 7-14 16-14s16 4 16 14z"/></svg>';
const prim=()=>esc((S.nome||'').trim().split(' ')[0]||'');
/* ---- simulações com nome: 5 de juros e 5 de aposentadoria, guardadas no aparelho ---- */
const VAGAS=5,NTAB={j:'Juros',a:'Aposentadoria'};
const doTab=t=>S.salvas.filter(x=>x.tab===t), ativa=t=>S.salvas.find(x=>x.id===S.ativa[t]);
const TXK=['selic','cdi','ipca','tr'];
/* a simulação aberta foi mexida depois de salva? */
function mudou(t){
  const s=ativa(t);if(!s)return false;
  return Object.keys(s.st).some(k=>k!=='wa'&&k!=='wb'&&s.st[k]!==S[t][k])||(t==='a'&&TXK.some(k=>s.tx[k]!==S.tx[k]));
}
const quem=t=>{const s=ativa(t);return s?`<span class="who"><u>${esc(s.nome)}</u>${mudou(t)?' (alterada)':''}</span>`:''};
function retrato(t){
  const r=t==='j'?rj():ra(),a=S.a;
  return{tab:t,modo:modoT(t),val:heroT(r.h),st:{...S[t]},tx:{...S.tx},det:t==='j'?`R$ ${n0(r.p.dep)} por mês, ${pc(r.p.i*100)} ao mês, ${mesC(S.j.de)} a ${mesC(r.fim)}`:`${a.prod==='cdb'?`CDB ${n0(a.pct)}% do CDI`:'Poupança'}, R$ ${n0(r.X)} por mês, inflação ${a.inf?pc(S.tx.ipca):'não descontada'}`};
}
function grava(t,nome,id){
  const n=retrato(t);
  if(id)Object.assign(S.salvas.find(x=>x.id===id),n);
  else{id=Date.now().toString(36);S.salvas.push({id,nome,...n})}
  S.ativa[t]=id;avisa(`${S.salvas.find(x=>x.id===id).nome}: simulação salva`);
}
const troca=(t,x)=>({t:'conf',lab:`Substituir ${x.nome}?`,sub:`O que está salvo em ${x.nome} (${x.val}) dá lugar à simulação da tela.`,ok:'Substituir',a:`vaga2|${t}|${x.id}`});
const chave=on=>`<i class="sw ${on?'on':''}"></i>`;
const MODOS={j:MJ,a:MA};
const modoT=tab=>MODOS[tab][S[tab].modo];

function campoV(f){return f.ty==='tog'?chave(pega(f.k)):f.vh}
/* bloco "quanto rendeu entre dois meses" + meses */
function blocoMeses(t){
  const r=rj(),w=janela(r),L=r.s.linhas;
  const anos={};L.forEach(l=>{const m=somaMes(S.j.de,l.k-1),y=m.slice(0,4);(anos[y]=anos[y]||[]).push({...l,m})});
  let h=`<div class="jan"><h3>Quanto rendeu entre</h3><div class="jab">${b('mesj|wa',`<span>de</span>${mesT(w.m1)}`)}${b('mesj|wb',`<span>até</span>${mesT(w.m2)}`)}</div><p class="jav"><sup>R$</sup>${n2(w.v)}</p><p class="mu">${pl(w.b-w.a+1,'mês','meses')}, antes do IR</p></div><div class="ext">`;
  for(const y in anos){const A=anos[y],ab=!!U.anos[y];
    h+=b('ano|'+y,`<span>${y}</span><span class="mu">+ ${n2(A.reduce((s,l)=>s+l.juro,0))}</span><strong>${n2(A[A.length-1].saldo)}</strong>${ic(ab?'chevC':'chevB',16)}`,'any');
    if(ab)h+=A.map(l=>`<div class="mel"><span>${MES[+l.m.slice(5)-1]}</span><span class="mu">+ ${n2(l.juro)}</span><strong>${n2(l.saldo)}</strong></div>`).join('')}
  return h+'</div>';
}
function blocoCmp(){
  const a=ra('cdb'),p=ra('pou'),um=r=>`<button data-a="prod|${r.prod}" class="cm ${S.a.prod===r.prod?'on':''}"><span>${NP[r.prod]}</span><b style="font-size:${fit(S.tema,heroT(r.h),19,[0,102,120,122,110][S.tema])}px">${heroT(r.h)}</b><em>${pc(C.m2a(cfg(r.prod).i)*100)} ao ano</em></button>`;
  return`<div class="cmp">${um(a)}${um(p)}</div>`;
}
const nota=()=>`<p class="nota">${S.a.prod==='cdb'?'O IR é descontado todo mês sobre o rendimento inteiro. Na prática o banco cobra só no resgate, então o resultado real tende a ser um pouco melhor.':'A poupança só rende no aniversário mensal do depósito.'} O saque sobe junto com a inflação.</p>`;

/* ---------- visual 1: névoa ---------- */
const T1={
  nav(){return[['j','Juros'],['a','Aposentar'],['s','Salvas'],['c','Ajustes']].map(([k,l])=>{const at=this.rt===k;return`<button data-a="ir|${k}" class="${at?'on':''}" aria-label="${l}"><svg width="36" height="38" viewBox="0 0 38 38" fill="none" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D1[k]}</svg></button>`}).join('')},
  logo:'<svg width="40" height="48" viewBox="0 0 40 48" aria-hidden="true"><path d="M20 47L9 36A19.500 19.500 0 1 1 31 36z" fill="#2B3654"/><circle cx="20" cy="20" r="12.500" fill="none" stroke="#98A6F9" stroke-width="3"/><path d="M15.500 24.500l9-9" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><circle cx="16" cy="16.300" r="2" fill="#fff"/><circle cx="24" cy="23.700" r="2" fill="#fff"/></svg>',
  topo(m){return`<div class="t1top">${this.logo}<div class="toast"><i class="${m.ok?'ok':''}"></i><p>${m.t}</p></div></div><div class="fio"></div>`},
  tela(rt){
    if(rt==='home')rt='j';this.rt=rt;
    if(rt==='c')return[this.topo({ok:1,t:'Quatro visuais para escolher'})+`<div class="pd">${ajustes(1)}</div>`];
    if(rt==='s')return[this.topo({ok:1,t:S.salvas.length?pl(S.salvas.length,'simulação guardada','simulações guardadas'):'Nada guardado ainda'})+`<div class="pd">${salvas(1)}</div>`];
    return[U.det?this.detalhe(rt):this.lista(rt)];
  },
  lista(rt){
    const r=rt==='j'?rj():ra(),M=MODOS[rt];let h=this.topo(r.msg);
    for(const m in M){
      if(m!==S[rt].modo){h+=`<div class="ac">${b('modo|'+rt+'|'+m,ic('chevB',18,3)+`<span>${M[m]}</span>`,'acb')}${b('salvar|'+rt+'|'+m,ic('nuvem',25,2.2),'aci','Salvar')}${b('abrir|'+rt+'|'+m,ic('seta',24,2.6),'aci f','Abrir')}</div>`;continue}
      let g;
      if(rt==='j'){const T=r.s.bruto||1;g=rosca1(0,r.s.imposto/T,(r.s.juros-r.s.imposto)/T,r.p.n+'M',r.p.n===1?'Mês':'Meses')+`<div class="lad">${gota(Math.round((r.s.juros)/T*100)+'%')}<p><i style="background:#98A6F9"></i>Depositado<b>${n0(r.s.depositado)}</b></p><p><i style="background:#323D59"></i>Rendeu<b>${n0(r.rend)}</b></p></div>`}
      else{const p=partes(r);g=rosca1(0,p.ir,p.inf,Math.round(p.eu*100)+'%','fica com você')+`<div class="lad">${gota(Math.round((p.ir+p.inf)*100)+'%')}<p><i style="background:#98A6F9"></i>Rende bruto<b>${n0(r.q.bruto)}</b></p><p><i style="background:#323D59"></i>IR e inflação<b>− ${n0(r.q.ir+r.q.inf)}</b></p></div>`}
      h+=`<div class="acO"><div class="ac">${b('abrir|'+rt+'|'+m,ic('chevC',18,3)+`<span>${M[m]}</span>`,'acb')}${b('abrir|'+rt+'|'+m,ic('lapis',24,2.4),'aci f','Editar')}${b('zera|'+rt,ic('gira',25,2.6),'aci f','Voltar ao padrão')}</div><div class="acn">${big(1,r.h,56,300)}<div class="hlr"><small class="hl">${r.h.lab}${quem(rt)}</small>${b('salvar|'+rt,ic('nuvem',20,2.2)+'Salvar','sal1')}</div></div><div class="acg">${g}</div></div><div class="fio"></div>`;
    }
    return h;
  },
  detalhe(rt){
    const r=rt==='j'?rj():ra(),subs=rt==='j'?[['dad','Dados'],['res','Resultado'],['mes','Meses']]:[['dad','Dados'],['res','Resultado'],['cmp','Comparar']];
    let sb=subs.some(s=>s[0]===U.sub)?U.sub:'dad';
    const e=rt==='j'?n0(r.rend):n0(r.X),d=rt==='j'?n0(r.s.liquido):n0(r.M),usaF=(rt==='j'&&S.j.modo==='final')||(rt==='a'&&['montante','renda','gastar'].includes(S.a.modo)&&!r.erro);
    const fr=rt==='j'?r.rend/(r.s.liquido||1):partes(r).eu;
    const num=usaF?`<span class="big" style="font-size:${fit(1,e+'/'+d,46,250)}px"><em>${e}</em>/${d}</span>`:big(1,r.h,46,230);
    let h=`<div class="t1h">${b('volta',ic('chevE',18,3.2)+'<span>Voltar</span>','vol')}${b('modos|'+rt,modoT(rt),'tit')}</div>
    <div class="nvw"><div class="nv"><i class="pt ${r.msg.ok?'ok':''}"></i><p class="ms">${r.msg.t}${quem(rt)}</p><p class="lb">${usaF?(rt==='j'?'Rendeu / valor final:':'Por mês / montante:'):r.h.lab+':'}</p>${num}<svg class="mini" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="13" stroke="#3f4b6b" stroke-width="4" fill="none"/><path d="${arco(17,17,13,0,Math.max(10,fr*360))}" stroke="#98A6F9" stroke-width="4" fill="none" stroke-linecap="round"/></svg></div></div>
    <div class="tabs1">${subs.map(([k,l])=>b('sub|'+k,l,sb===k?'on':'')).join('')}</div>`;
    const cel=(l,v,a,c='')=>`<${a?`button data-a="${a}"`:'div'} class="cel ${c}"><span>${l}${a?' ›':''}</span><b style="font-size:${fit(1,String(v).replace(/<[^>]+>/g,''),21,128)}px">${v}</b></${a?'button':'div'}>`;
    if(sb==='dad')h+=`<div class="gr2">${campos(rt).map(f=>cel(f.lab,f.vh,f.act,f.val==='Não'?'ro':'')).join('')}</div>`;
    else if(sb==='res')h+=`${rt==='a'?`<div class="pd cmt">${blocoCmp()}</div>`:''}<div class="gr2">${linhas(rt).map(l=>cel(l.lab+(l.sub?`<br><small>${l.sub}</small>`:''),sinal(l.v),'',l.v<0?'ro':l.tom==='tot'?'la':'')).join('')}</div>${rt==='a'?`<div class="pd">${nota()}</div>`:''}`;
    else if(sb==='mes')h+=`<div class="pd">${blocoMeses(1)}</div>`;
    else h+=`<div class="pd">${blocoCmp()}${tabCmp()}${nota()}</div>`;
    return h+`<div class="pd">${b('salvar|'+rt,'Salvar simulação','bt1')}</div>`;
  }
};
/* ---------- visual 2: noite ---------- */
const T2={
  nav(){return[['home','casa','Início'],['j','doc','Juros'],['a','sol','Aposentar'],['c','grade','Ajustes']].map(([k,i,l])=>b('ir|'+k,ic(i,30,2),this.rt===k?'on':'',l)).join('')},
  topo:()=>`<div class="t2top">${b('menu','<i></i><i></i><i></i><i></i>','bur','Menu')}${b('ir|c',av(),'av','Perfil')}</div>`,
  tela(rt){
    this.rt=rt;let h=this.topo();
    if(rt==='c')return[h+'<h1 class="t2h">AJUSTES</h1><div class="pd">'+ajustes(2)+'</div>'];
    if(rt==='s')return[h+'<h1 class="t2h">SALVAS</h1><div class="pd">'+salvas(2)+'</div>'];
    if(rt==='home'){
      const q=U.hj,r=q==='j'?rj():ra(),de=q==='j'?r.rend:r.q.bruto,fr=q==='j'?r.rend/(r.s.depositado||1):partes(r).eu;
      const cd=q==='j'?[['DEPOSITADO',r.p.n+'x',r.s.depositado,1],['RENDEU','+'+pc(fr*100,0),r.rend,1]]:[['RENDE BRUTO','mês',r.q.bruto,1],['DESCONTOS','−'+Math.round(100*(partes(r).ir+partes(r).inf))+'%',r.q.ir+r.q.inf,0]];
      h+=`<div class="t2ol"><h2>Olá${prim()?', '+prim():''}!</h2><p>${r.h.lab}<br>${q==='j'?`em ${pl(r.p.n,'mês','meses')}, até ${mesT(r.fim)}`:`${NP[S.a.prod]}, ${modoT('a').toLowerCase()}`}</p>${quem(q)}</div>
      <div class="t2v">${big(2,r.h,54,246)}<div class="dl"><span>+${curto(de)}</span><i></i></div></div>
      <div class="pan"><div class="pas">${b('hj|j','Juros',q==='j'?'on':'')}${b('hj|a','Aposentar',q==='a'?'on':'')}</div>${grafico(2,'h2'+q,r,{w:342,h:228,l:66,r:14,t:18,b:18})}
      <div class="pab">${b('dados|'+q,'Dados','bg')}${b('ir|'+q,'Simular','bz')}</div>
      <div class="t2c">${cd.map(c=>`<div><p><span>${c[0]}</span><em class="${c[3]?'ve':'vm'}">${c[1]}</em></p><b style="font-size:${fit(2,'R'+n0(c[2]),22,108)}px">${RS(n0(c[2]))}</b><i class="${c[3]?'tu':'td'}"></i></div>`).join('')}</div></div>`;
      return[h];
    }
    const r=rt==='j'?rj():ra(),subs=rt==='j'?[['res','Resultado'],['dad','Dados'],['mes','Meses']]:[['res','Resultado'],['dad','Dados'],['cmp','Comparar']],sb=subs.some(s=>s[0]===U.sub)?U.sub:'res';
    h+=`<h1 class="t2h">${b('modos|'+rt,modoT(rt)+ic('chevB',17,2.6))}</h1><div class="seg2">${subs.map(([k,l])=>b('sub|'+k,l,sb===k?'on':'')).join('')}</div>`;
    const lin=(l,s,m,v,a)=>`<${a?`button data-a="${a}"`:'div'} class="ro2"><span><b>${l}</b><em>${s||'&nbsp;'}</em></span>${m}<strong style="font-size:${fit(2,String(v).replace(/<[^>]+>/g,''),21,a?150:122)}px">${v}</strong></${a?'button':'div'}>`;
    const fr=rt==='j'?r.rend/(r.s.liquido||1):partes(r).eu;
    h+=`<div class="${sb==='dad'?'peq':''}">`+anel2(fr,big(2,r.h,42,168)+`<p>${r.h.lab}<br><b>${pc(fr*100,0)} ${rt==='j'?'é rendimento':'do bruto fica com você'}</b></p>`)+'</div>';
    h+=`<div class="pd"><p class="ms2 ${r.msg.ok?'ok':''}">${r.msg.t}${quem(rt)}</p>`;
    if(sb==='dad')h+=campos(rt).map(f=>lin(f.lab,f.sub,'',campoV(f),f.act)).join('');
    else if(sb==='res')h+=(rt==='a'?blocoCmp():'')+linhas(rt).map(l=>lin(l.lab,l.sub,l.tom==='mais'?faisca('ve'):l.tom==='menos'?faisca('vm'):'',(l.v<0?'−':'')+RS(n2(Math.abs(l.v))))).join('')+(rt==='a'?nota():'');
    else if(sb==='mes')h+=`<div class="caixa">${grafico(2,'m2',r,{w:320,h:200,l:62,r:14,t:18,b:16})}</div>`+blocoMeses(2);
    else h+=blocoCmp()+tabCmp()+`<div class="caixa"><p class="mu">${r.vt}</p>${grafico(2,'c2',r,{w:320,h:200,l:62,r:14,t:18,b:16})}</div>`+nota();
    return[h+b('salvar|'+rt,'Salvar simulação','bz lg')+'</div>'];
  }
};
/* ---------- visual 3: turquesa ---------- */
const T3={
  nav(){return b('modos|'+(this.rt==='a'?'a':'j'),ic('mais',30,3),'','Nova simulação')+b('ir|home','<svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><path d="M4 18L19 6l15 12" stroke="#1B2136" stroke-width="3.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 19l11-8.500L30 19v13h-8v-8h-6v8H8z" fill="#1B2136"/></svg>','cas','Início')+b('ir|c',ic('eng',34,2.2),this.rt==='c'?'on':'','Ajustes')},
  topo(s){return`<div class="t3top">${b('ir|c',av(),'av','Perfil')}<div><b>${esc(S.nome||'Rende')}</b><span>${s}</span></div>${b('menu','<i></i><i></i><i></i>','sq','Menu')}</div>`},
  lin:(i,l,v,d,a)=>`<${a?`button data-a="${a}"`:'div'} class="ro3"><i>${ic(i,24,2.2)}</i><span><em>${l}</em><b>${v}</b></span><span class="dr">${d}</span></${a?'button':'div'}>`,
  cpos(rt){return campos(rt).map(f=>this.lin(f.ic,f.lab,f.ty==='tog'?(pega(f.k)?'Sim':'Não'):f.ty==='brl'?'R$ '+f.val:f.val,f.ty==='tog'?chave(pega(f.k)):`<em>${f.sub||''}</em>${ic(f.ty==='opt'?'troca':'lapis',18,2.2)}`,f.act)).join('')},
  res(rt){return linhas(rt).map(l=>this.lin(l.v<0?'baixo':l.tom==='tot'?'moeda':'cima',l.lab,(l.v<0?'− ':'')+'R$ '+n2(Math.abs(l.v)),`<em>${l.sub||''}</em>`)).join('')},
  tela(rt){
    this.rt=rt;
    if(rt==='c')return[this.topo('Ajustes')+`<div class="pd">${ajustes(3)}</div>`];
    if(rt==='s')return[this.topo('Simulações salvas')+`<div class="pd">${salvas(3)}</div>`];
    const lz='<i class="lz a"></i><i class="lz b"></i><i class="lz c"></i>';
    if(rt==='home'){
      const r=rj(),c=ra('cdb'),p=ra('pou');
      const tl=(i,t,s,v,a)=>b(a,`<i>${ic(i,26,2.2)}</i><span><b>${t}</b><em>${s}</em><b>${v}</b></span>`,'tl');
      return[this.topo('Simulador de juros')+`<p class="t3p">Depositando R$ ${n0(r.p.dep)} por mês, você terá R$ ${n0(r.s.liquido)} em ${mesT(r.fim)}.${quem('j')}</p>
      <div class="pd">${b('ir|j',lz+`<b class="q1">${modoT('j')}</b><span class="q2">VALOR FINAL<br><strong>R$ ${n0(r.s.liquido)}</strong></span><span class="q3"><b>${pc(S.j.un==='m'?r.p.i*100:C.m2a(r.p.i)*100)}</b> ao ${S.j.un==='m'?'mês':'ano'}</span><span class="q4">Simular ${ic('chevD',16,2.6)}</span>`,'ct')}
      <div class="t3g">${tl('moeda','Aposentar','renda por mês','R$ '+n0(c.X),'ir|a')}${tl('cofre','No CDB',c.h.lab.toLowerCase().split(' (')[0],heroT(c.h),'prod|cdb|ir')}${tl('banco','Poupança',p.h.lab.toLowerCase().split(' (')[0],heroT(p.h),'prod|pou|ir')}${tl('marca','Salvas','simulações',S.salvas.length||'Nenhuma','ir|s')}</div></div>`];
    }
    if(rt==='j'){
      const r=rj();
      return[this.topo('Juros')+`<div class="t3v">${b('modos|j',modoT('j')+ic('chevB',16,2.6),'md3')}${big(3,{...r.h},46,330)}<p class="ms3 ${r.msg.ok?'ok':''}">${r.msg.t}${quem('j')}</p></div>
      <div class="t3u"><i>${ic('cima',28,2.4)}</i><span><b>R$ ${n0(r.rend)}</b><em>Rendeu</em></span><i>${ic('baixo',28,2.4)}</i><span><b>R$ ${n0(r.s.depositado)}</b><em>Depositado</em></span></div>
      <div class="pn3">${grafico(3,'j3',r,{w:342,h:282,l:4,r:4,t:46,b:80})}<div class="ls3">${this.cpos('j')}<h3>Resultado</h3>${this.res('j')}${blocoMeses(3)}${b('salvar|j','Salvar simulação','bt3')}</div></div>`];
    }
    const r=ra(),xs=[.25,.5,.75,1,1.25,1.5,1.75,2],c1=cfg('cdb'),c2=cfg('pou'),X0=r.X||S.a.X,mv=xs.map(x=>[C.montantePara(X0*x,c1)||0,C.montantePara(X0*x,c2)||0]),mx=Math.max(1,...mv.flat());
    const bars=mv.map((p,i)=>p.map((v,q)=>{const x=22+i*40+q*13,H=v?Math.max(4,122*v/mx):0;return`<line x1="${x}" x2="${x}" y1="${140-H+2}" y2="138" stroke="${q?'#3E8E99':'#6BF6FB'}" stroke-width="5.500" stroke-linecap="round" opacity="${v?1:0}"/>`}).join('')).join('')+[1,3,5,7].map(i=>`<text x="${28+i*40-(i===7?10:0)}" y="166" text-anchor="middle" class="ex">${curto(X0*xs[i])}</text>`).join('')+'<line x1="0" x2="342" y1="184" y2="184" stroke="#C9D3DE" stroke-width="1.300"/><line x1="126" x2="170" y1="184" y2="184" stroke="#6BF6FB" stroke-width="5"/>';
    return[this.topo('Aposentadoria')+`<div class="pd"><div class="ct cc">${lz}<span class="k1">${r.h.lab}</span>${b('gira|a.prod',NP[S.a.prod],'k2')}<span class="k3" style="font-size:${fit(3,heroT(r.h)+'xxx',32,300)}px">${r.h.html?`<span class="tm">${r.h.html}</span>`:heroT(r.h)}</span><span class="k4"><b>R$ ${n0(r.erro?0:r.X)}</b>por mês</span><span class="k5"><b>${pc(C.m2a(r.c.i)*100)}</b>ao ano</span></div>
    ${b('modos|a',`<i>${ic('mais',26,2.6)}</i><span><b>${modoT('a')}</b><em>Trocar a pergunta</em></span>`,'mx3')}<p class="ms3 ${r.msg.ok?'ok':''}">${r.msg.t}${quem('a')}</p></div>
    <div class="pn3"><svg viewBox="0 0 342 190" width="100%" role="img" aria-label="Montante necessário no CDB e na poupança para cada renda mensal">${bars}</svg><p class="lg3"><i style="background:#6BF6FB"></i>CDB <i style="background:#3E8E99"></i>Poupança<span>montante por renda mensal</span></p><div class="ls3">${this.cpos('a')}<h3>CDB ou poupança</h3>${blocoCmp()}<h3>Todo mês</h3>${this.res('a')}${nota()}${b('salvar|a','Salvar simulação','bt3')}</div></div>`];
  }
};
/* ---------- visual 4: banco ---------- */
const T4={
  nav:null,
  topo:()=>`<div class="t4top"><b>Rende</b>${b('menu','<i></i><i></i><i></i>','bur','Menu')}</div>`,
  pts:'<i class="p3"></i>',
  pares(rt){const F=campos(rt),tg=F.filter(f=>f.ty==='tog'),o=F.filter(f=>f.ty!=='tog');
    return`<div class="pr4">${o.map(f=>b(f.act,`${this.pts}<span>${f.lab}</span><b style="font-size:${fit(4,f.val+'RR',22,118)}px">${f.vh}</b><em>${f.sub||''}</em>`,'cd4')).join('')}</div><div class="tg4">${tg.map(f=>b(f.act,chave(pega(f.k))+`<span>${f.lab}</span>`)).join('')}</div>`},
  lst(rt){return`<div class="ls4">${linhas(rt).map(l=>`<div><span><b>${l.lab}</b><em>${l.sub||''}</em></span><strong class="${l.tom==='mais'?'ci':''}">${l.v<0?'− ':l.tom==='mais'?'+ ':''}${RS(n2(Math.abs(l.v)))}</strong></div>`).join('')}</div>`},
  tela(rt){
    let h=this.topo();const sec=(t,a)=>a?b(a,t+ic('chevB',14,2.6),'sec'):`<h2 class="sec">${t}</h2>`;
    if(rt==='c')return[h+`<div class="pd">${sec('Ajustes')}${ajustes(4)}</div>`];
    if(rt==='s')return[h+`<div class="pd">${sec('Salvas')}${salvas(4)}</div>`];
    if(rt==='home'){
      const r=rj(),c=ra('cdb'),p=ra('pou'),cz=(i,l,a)=>b(a,`<i>${ic(i,30,2)}</i>${l}`,'cz');
      return[h+`<div class="pd">${sec('Juros')}${b('ir|j',`${this.pts}<span>${modoT('j')}</span><em>${pl(r.p.n,'mês','meses')}, ${pc(r.p.i*100)} ao mês</em>${quem('j')}${big(4,r.h,34,250)}`,'cd4 gd')}
      <div class="b24">${b('ir|j','Simular','b4')}${b('salvar|j','Salvar','b4 esc4')}</div>${sec('Aposentadoria')}${quem('a')}<div class="pr4">${[c,p].map(x=>b('prod|'+x.prod+'|ir',`${this.pts}<span>${NP[x.prod]}</span><b style="font-size:${fit(4,heroT(x.h),24,118)}px">${x.h.pre?RS(x.h.txt):heroT(x.h)}</b><em>${x.h.lab.split(' (')[0]}</em>`,'cd4')).join('')}</div><div class="cz3">${cz('moeda','Juros','ir|j')}${cz('sol','Aposentar','ir|a')}${cz('marca','Salvas','ir|s')}</div></div>`];
    }
    if(rt==='j'){
      const r=rj(),T=r.s.bruto||1;
      return[h+`<div class="pd">${sec(modoT('j'),'modos|j')}<div class="cd4 gd">${this.pts}<span>${r.h.lab}</span><u>${pc(r.p.i*100)} a.m.</u>${big(4,r.h,34,270)}<em class="ms4 ${r.msg.ok?'':'no'}">${r.msg.t}${quem('j')}</em></div><div class="dir">${b('salvar|j','Salvar','b4')}</div></div>
      ${grafico(4,'j4',r,{h:236,l:0,r:0,t:44,b:66})}
      <div class="pd">${this.pares('j')}
      <div class="ie4"><i class="ci">${ic('cima',26,2.4)}</i><span>Depositado<b>${RS(n0(r.s.depositado))}</b><u><s style="width:${r.s.depositado/T*100}%"></s></u></span></div>
      <div class="ie4"><i class="mg">${ic('sobe',26,2.4)}</i><span>Rendeu<b>${RS(n0(r.rend))}</b><u><s class="mg" style="width:${r.s.juros/T*100}%"></s></u></span></div>
      ${this.lst('j')}${sec('Mês a mês')}${blocoMeses(4)}</div>`];
    }
    const r=ra(),p=partes(r),de=r.q.ir+r.q.inf,y=U.t4==='ano'?12:1;
    return[h+`<div class="pd"><div class="an4"><div>${anel4(p.eu,'#52C3E0','cima')}<b>+ ${RS(n0(r.q.bruto))}</b><em>rende bruto</em></div><div>${anel4(p.ir+p.inf,'#E94BEB','baixo')}<b>− ${RS(n0(de))}</b><em>IR e inflação</em></div></div>
    ${sec(modoT('a'),'modos|a')}<div class="br4"><u><s style="width:${p.eu*100}%"></s></u><u><s class="mg" style="width:${(p.ir+p.inf)*100}%"></s></u></div>
    <p class="hl4">${r.h.lab}</p>${big(4,r.h,46,320)}<p class="ms4 ${r.msg.ok?'':'no'}">${r.msg.t}${quem('a')}</p>
    <div class="b24">${b('prod|cdb','CDB','b4 '+(S.a.prod==='cdb'?'':'az'))}${b('prod|pou','Poupança','b4 '+(S.a.prod==='pou'?'':'az'))}</div>${this.pares('a')}
    ${sec('CDB ou poupança')}${blocoCmp()}${sec('Para onde vai o rendimento')}<div class="do4"><svg width="172" height="172" viewBox="0 0 172 172" aria-hidden="true"><circle cx="86" cy="86" r="72" stroke="#203D75" stroke-width="16" fill="none"/>${(()=>{let a=0;return[[p.eu,'#52C3E0'],[p.ir,'#8D7BF0'],[p.inf,'#E94BEB']].map(([f,c])=>{const s=f>.005?`<path d="${arco(86,86,72,a+3,a+Math.max(5,f*360-3))}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`:'';a+=f*360;return s}).join('')})()}</svg><div><p><i></i>${RS(n0(r.q.livre))}<em>fica com você</em></p>${S.a.prod==='cdb'&&S.a.ir?`<p><i style="background:#8D7BF0"></i>− ${RS(n0(r.q.ir))}<em>IR</em></p>`:''}<p><i class="mg"></i>− ${RS(n0(r.q.inf))}<em>inflação</em></p></div></div>
    <div class="tb4">${b('t4|mes','Mês',y===1?'on':'')}${b('t4|ano','Ano',y===12?'on':'')}</div><div class="tv4"><p>− ${RS(n0(de*y))}<em>descontos</em></p><p class="ci">+ ${RS(n0(r.q.livre*y))}<em>livre${r.cap?', sem o capital':''}</em></p></div>
    ${this.lst('a')}<h2 class="sec">${r.vt}</h2></div>${grafico(4,'a4',r,{h:220,l:0,r:0,t:44,b:66,ano:1})}<div class="pd">${nota()}${b('salvar|a','Salvar simulação','b4 lg')}</div>`];
  }
};
const T={1:T1,2:T2,3:T3,4:T4},NT={1:'Névoa',2:'Noite',3:'Turquesa',4:'Banco'};

function tela(t,rt){
  const[c]=T[t].tela(rt),nv=T[t].nav;
  return`<div class="tema t${t}"><div class="rol">${c}</div>${nv?`<nav>${T[t].nav()}</nav>`:''}</div>`;
}
/* ---------- ajustes e salvas (vestem o visual ativo) ---------- */
function ajustes(t){
  const x=S.tx,li=(l,s,v,a)=>`<${a?`button data-a="${a}"`:'div'} class="li"><span><b>${l}</b>${s?`<em>${s}</em>`:''}</span><strong>${v}</strong></${a?'button':'div'}>`;
  return`<h3>Visual</h3><div class="tms">${[1,2,3,4].map(k=>b('tema|'+k,`<img class="mol" src="visual-${k}.jpg" alt="" width="402" height="874"><span>${NT[k]}${S.tema===k?ic('ok',16,3):''}</span>`,'tm'+(S.tema===k?' on':''))).join('')}</div>
  <h3>Taxas</h3><div class="sg">${b('cen|hoje','Hoje',x.cen==='hoje'?'on':'')}${b('cen|longo','Longo prazo',x.cen==='longo'?'on':'')}</div>
  <p class="nota">${x.cen==='longo'?'Projeção do mercado para 2029 (Boletim Focus): Selic 10,50% e inflação 4,00%. CDI e TR são estimativas.':x.cen==='hoje'?`Valores de ${esc(x.ref)}. Os juros de hoje estão altos: para aposentadoria, veja também o cenário Longo prazo.`:'Taxas alteradas por você.'}</p>
  ${li('CDI ao ano','base do CDB',pc(x.cdi),'edita|tx.cdi')}${li('Selic ao ano','define a regra da poupança',pc(x.selic),'edita|tx.selic')}${li('TR ao mês','somada à poupança',pc(x.tr,4),'edita|tx.tr')}${li('Inflação ao ano','IPCA em 12 meses',pc(x.ipca),'edita|tx.ipca')}${li('Poupança hoje','resultado da regra',pc(cfg('pou').i*100,4)+' a.m.')}
  ${PREVIA?'<p class="nota">O botão que busca as taxas no Banco Central só aparece na versão publicada no GitHub. Aqui, toque em uma taxa para mudar.</p>':b('bcb',U.bcb?'Buscando...':'Atualizar pelo Banco Central','bta')}
  <h3>Você</h3>${li('Nome','aparece na tela inicial',esc(S.nome||'Sem nome'),'nome')}<label class="li"><span><b>Foto</b><em>${S.foto?'toque para trocar':'toque para escolher'}</em></span><strong class="av">${av()}</strong><input type="file" accept="image/*" data-foto></label>${S.foto?b('semfoto','Tirar a foto','lk'):''}
  <h3>Tela</h3><div class="tl0"><b>Posição da barra de baixo</b><em>− desce a barra, + sobe a barra (de 5 em 5 px)</em></div>
  <div class="tlr">${b('off|0','Padrão')}${b('off|-5','−','','Descer 5 px')}<span>${S[chOff()]} px</span>${b('off|5','+','','Subir 5 px')}</div>
  ${b('recarrega','Recarregar o app (buscar versão nova)','bta sec2')}<p class="nota dg">Versão ${VERSAO}, ${PREVIA?'prévia no Claude':cheia()?'na tela inicial':'no navegador'}. Tela ${screen.width}×${screen.height}, janela ${innerWidth}×${innerHeight}, margens ${margens().join('/')}.</p>
  ${b('limpar','Apagar tudo e recomeçar','lk')}<p class="nota">Simulação para estudo. Não é recomendação de investimento.</p>`;
}
function salvas(t){
  return['j','a'].map(k=>{const L=doTab(k);
    return`<h3 class="cnt">${NTAB[k]}<em>${L.length} de ${VAGAS}</em></h3>`+(L.length?L.map(s=>`<div class="sv ${s.id===S.ativa[k]?'on':''}">${b('carrega|'+s.id,`<b>${esc(s.nome)}${s.id===S.ativa[k]?`<small>${mudou(k)?'aberta, alterada':'aberta'}</small>`:''}</b><strong style="font-size:${fit(t,s.val,24,230)}px">${esc(s.val)}</strong><em>${esc(s.modo||'')}<br>${esc(s.det)}</em>`,'svb')}<div>${b('renomeia|'+s.id,ic('lapis',20),'','Mudar o nome')}${b('apaga|'+s.id,ic('x',20),'','Apagar')}</div></div>`).join(''):`<div class="vz"><p class="mu">Nada salvo ainda. Faça a conta, toque em Salvar e dê um nome.</p>${b('ir|'+k,k==='j'?'Simular juros':'Simular aposentadoria','bta sec2')}</div>`)}).join('');
}

/* ================= painel de baixo ================= */
function folha(){
  const f=U.sheet;if(!f)return'';let h='';
  if(f.t==='num'){
    const m=f.ty==='brl',ch=m?[['+1 mil',1e3],['+10 mil',1e4],['+100 mil',1e5]]:f.ty==='int'?(f.uni?[5,10,20,30]:[12,24,60,120,240]).map(v=>[String(v),v]):f.k==='a.pct'?[90,100,110,120].map(v=>[v+'%',v]):[];
    const r=f.k.startsWith('j')?rj().h:U.rota==='a'||U.rota==='home'?ra().h:null;
    h=`<div class="fh"><span>${f.lab}</span>${b('fecha','Pronto','pk')}</div><p class="fv">${m?'<sup>R$</sup>':''}${mostra(f)}${f.ty.startsWith('pct')?'%':f.uni?`<small> ${f.uni[1]}</small>`:f.ty==='int'?'<small> meses</small>':''}</p><p class="fr">${r?`${r.lab}: <b>${heroT(r)}</b>`:'&nbsp;'}</p>
    ${ch.length?`<div class="fc">${ch.map(([l,v])=>b('chip|'+v,l)).join('')}</div>`:''}<div class="fk">${['1','2','3','4','5','6','7','8','9',f.ty==='int'?'':',','0','<'].map(k=>k===''?'<i></i>':b('tecla|'+k,k==='<'?ic('apaga',28,1.8):k,'',k==='<'?'Apagar':'')).join('')}</div>`;
  }else if(f.t==='mes'){
    const[y]=f.v.split('-').map(Number),yy=f.y||y;
    h=`<div class="fh"><span>${f.lab}</span>${b('fecha','Pronto','pk')}</div><div class="fy">${b('fano|-1',ic('chevE',24,2.6),'','Ano anterior')}<b>${yy}</b>${b('fano|1',ic('chevD',24,2.6),'','Próximo ano')}</div><div class="fm">${MES.map((m,i)=>{const v=yy+'-'+String(i+1).padStart(2,'0'),no=(f.min&&v<f.min)||(f.max&&v>f.max);return`<button data-a="fmes|${v}" class="${v===f.v?'on':''}" ${no?'disabled':''} aria-label="${MESG[i]} ${yy}">${m}</button>`}).join('')}</div>`;
  }else if(f.t==='modo'){
    const M=MODOS[f.tab],D=f.tab==='j'?MJD:MAD;
    h=`<div class="fh"><span>${f.tab==='j'?'Juros':'Aposentadoria'}</span>${b('fecha','Fechar','pk')}</div><div class="fl">${Object.keys(M).map(m=>b('modo|'+f.tab+'|'+m+'|ir',`<b>${M[m]}</b><em>${D[m]}</em>`,S[f.tab].modo===m?'on':'')).join('')}</div>`;
  }else if(f.t==='menu'){
    h=`<div class="fh"><span>Menu</span>${b('fecha','Fechar','pk')}</div><div class="fl mn">${[['home','casa','Início'],['j','moeda','Juros'],['a','sol','Aposentar'],['s','marca','Salvas'],['c','eng','Ajustes']].map(([k,i,l])=>b('ir|'+k,ic(i,24)+`<b>${l}</b>`,U.rota===k?'on':'')).join('')}</div>`;
  }else if(f.t==='texto')h=`<div class="fh"><span>${f.lab}</span>${b('fecha','Cancelar','pk')}</div><form data-f><input type="text" maxlength="${f.max||40}" placeholder="${f.vazio?'Ex.: Henrique':''}" autocomplete="off" value="${esc(f.v)}" aria-label="${f.lab}" enterkeyhint="done">${f.sug?.length?`<div class="fc sg5">${f.sug.map((n,i)=>`<button type="button" data-a="nomec|${i}">${esc(n)}</button>`).join('')}</div>`:''}<button class="bta">Salvar</button></form>`;
  else if(f.t==='salvar'){
    const L=doTab(f.tab),liv=Math.max(0,VAGAS-L.length);
    h=`<div class="fh"><span>${f.lab}</span>${b('fecha','Fechar','pk')}</div><p class="fr">${liv?'Escolha uma vaga.':'As 5 vagas estão ocupadas. Toque em uma para substituir.'}</p><div class="fl vg">${L.map((x,i)=>b(`vaga|${f.tab}|${x.id}`,`<i>${i+1}</i><span><b>${esc(x.nome)}</b><em>${esc(x.val)}</em></span><strong>${x.id===S.ativa[f.tab]?'Atualizar':'Substituir'}</strong>`,x.id===S.ativa[f.tab]?'on':'')).join('')}${[...Array(liv)].map((_,i)=>b(`vaga|${f.tab}|`,`<i>${L.length+i+1}</i><span><b class="mu">Vaga livre</b></span><strong>Dar nome</strong>`)).join('')}</div>`;
  }
  else if(f.t==='conf')h=`<div class="fh"><span>${esc(f.lab)}</span></div><p class="fr">${esc(f.sub)}</p><div class="b2">${b('fecha','Cancelar','bta sec2')}${b(f.a,f.ok,'bta')}</div>`;
  return`<div class="fundo" data-a="fecha"></div><div class="folha ${f.t==='texto'?'topo':''}" role="dialog" aria-label="${esc(f.lab||'Menu')}">${h}</div>`;
}
const mostra=f=>{const[a,c]=f.s.split(',');return(+a||0).toLocaleString('pt-BR')+(c!==undefined?','+c:'')};
const LIM={brl:999999999,int:1200,pct:200,pct0:500,pct4:5};
function aplica(f){
  let v=parseFloat(f.s.replace(',','.'))||0;const mx=f.uni?70:LIM[f.ty];v=Math.min(v,mx);if(f.ty==='int')v=Math.max(1,Math.round(v));
  const[g,c]=f.k.split('.');S[g][c]=v;
  if(g==='tx')S.tx.cen='meu';
  if(f.k==='j.n'){S.j.wa=1;S.j.wb=S.j.n}
}

/* ================= desenho ================= */
const $=q=>document.querySelector(q);
let anima=true,ultima='';
function render(){
  const id=[S.tema,U.rota,U.det].join(),ro=$('#page .rol'),y=ro&&ultima===id?ro.scrollTop:0;
  uid=0;$('#page').innerHTML=tela(S.tema,U.rota);
  const nr=$('#page .rol');nr.scrollTop=y;if(ultima!==id)nr.classList.add('ent');ultima=id;
  cabe();
  document.body.className='fundo-'+S.tema;$('#sheet').className='tema t'+S.tema;$('#aviso').className=($('#aviso').classList.contains('v')?'v ':'')+'t'+S.tema;
  guarda();
}
function sheet(novo){
  const e=$('#sheet');e.innerHTML=folha();if(novo)e.firstElementChild&&e.classList.add('abre');else e.classList.remove('abre');
  if(novo)setTimeout(()=>e.classList.remove('abre'),320);
}
/* encolhe números que não cabem no espaço */
function cabe(){
  const L=[...document.querySelectorAll('#page .big,.cel b,.cm b,.pr4 b,.ro3 b,.t2c b,.tl b,.svb strong,.any>*:not(svg),.mel>*,.t3u b,.k3,.k1,.q2 strong,.jav,.do4 p,.an4 b,.tv4 p,.lad b,.cd4 b,.ie4 b')].map(e=>{
    const r=document.createRange();r.selectNodeContents(e);const p=e.matches('.big,.k3,.q2 strong')?e.parentElement:e,q=getComputedStyle(p);
    let c=p.clientWidth-parseFloat(q.paddingLeft)-parseFloat(q.paddingRight);if(e.matches('.k3'))c-=50;if(e.matches('.t2c b'))c-=24;if(e.matches('.nv .big,.cd4 .big'))c-=4;
    return[e,r.getBoundingClientRect().width,c]});
  for(const[e,w,c]of L)if(c>20&&w>c+.5)e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*c/w*.985)+'px';
}
let av0;const avisa=t=>{const e=$('#aviso');e.textContent=t;e.className='v t'+S.tema;clearTimeout(av0);av0=setTimeout(()=>e.classList.remove('v'),2600)};
/* margens do iPhone (relógio em cima, risco embaixo) */
function margens(){
  const e=document.createElement('div');e.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
  document.body.append(e);const c=getComputedStyle(e),m=[parseFloat(c.paddingTop)||0,parseFloat(c.paddingBottom)||0];e.remove();return m;
}
/* tela cheia: instalado na tela inicial, ou aberto dentro do app do Claude no iPhone.
   Nos dois casos a janela informa menos altura do que a tela tem. */
function cheia(){
  if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)return true;
  return PREVIA&&/iPhone/.test(navigator.userAgent)&&innerHeight>innerWidth&&(margens()[0]>40||!/Safari\//.test(navigator.userAgent));
}
const chOff=()=>cheia()?'off':'offW';
function medida(){
  /* padrão "Full B" com -5 px: o app passa da janela, com a altura da tela inteira */
  $('#app').style.height=((cheia()?Math.max(screen.height,screen.width):innerHeight)-S[chOff()])+'px';
}

/* ================= ações ================= */
const cam=k=>[...campos('j'),...campos('a')].find(f=>f.k===k);
const NOMEF={'tx.cdi':['CDI ao ano','pct'],'tx.selic':['Selic ao ano','pct'],'tx.ipca':['Inflação ao ano','pct'],'tx.tr':['TR ao mês','pct4']};
const A={
  ir(k){U.rota=k;U.det=false;U.sub=S.tema===1?'dad':'res';U.sheet=null},
  sub(k){U.sub=k},hj(k){U.hj=k},t4(k){U.t4=k},
  dados(k){U.rota=k;U.sub='dad'},
  modo(tab,m,ir){S[tab].modo=m;U.sc={};U.sheet=null;if(ir&&U.rota!==tab)U.rota=tab},
  modos(tab){U.sheet={t:'modo',tab,lab:'Escolher conta'}},
  abrir(tab,m){S[tab].modo=m;U.rota=tab;U.det=true;U.sub='dad';U.sc={}},
  volta(){U.det=false},
  zera(tab){U.sheet={t:'conf',lab:'Voltar ao padrão?',sub:'Os números desta conta voltam aos valores iniciais.',ok:'Voltar',a:'zera2|'+tab}},
  zera2(tab){const m=S[tab].modo;S[tab]={...PADRAO()[tab],modo:m};S.ativa[tab]='';U.sc={};U.sheet=null},
  prod(p,ir){S.a.prod=p;if(ir){U.rota='a';U.sub='res'}},
  menu(){U.sheet={t:'menu',lab:'Menu'}},fecha(){U.sheet=null},
  ano(y){U.anos[y]=!U.anos[y]},
  gira(k){const[g,c]=k.split('.'),v=S[g][c];
    if(k==='j.un'){S.j.taxa=+(v==='m'?C.m2a(S.j.taxa/100)*100:C.a2m(S.j.taxa/100)*100).toFixed(6);S.j.un=v==='m'?'a':'m'}
    else if(k==='a.prod')S.a.prod=v==='cdb'?'pou':'cdb';
    else if(k==='a.ali'){const L=[15,17.5,20,22.5];S.a.ali=L[(L.indexOf(v)+1)%4]}
    else S[g][c]=!v},
  edita(k){const f=cam(k)||{k,lab:NOMEF[k][0],ty:NOMEF[k][1]};
    if(f.ty==='mes'){const r=rj();U.sheet={t:'mes',lab:f.lab,k,v:k==='j.de'?S.j.de:r.fim,min:k==='j.ate'?S.j.de:null}}
    else U.sheet={t:'num',k,lab:f.lab,ty:f.ty,uni:f.uni,nova:true,s:String(+pega(k).toFixed(4)).replace('.',',')}},
  mesj(q){const w=janela(rj()),fim=somaMes(S.j.de,rj().p.n-1);U.sheet={t:'mes',lab:q==='wa'?'Rendeu de':'Rendeu até',k:q,v:q==='wa'?w.m1:w.m2,min:q==='wa'?S.j.de:w.m1,max:fim}},
  fano(d){const f=U.sheet;f.y=(f.y||+f.v.slice(0,4))+ +d},
  fmes(v){const f=U.sheet;
    if(f.k==='j.de'){S.j.de=v}else if(f.k==='j.ate'){S.j.n=Math.min(1200,difMes(S.j.de,v)+1);S.j.wa=1;S.j.wb=S.j.n}
    else{const k=difMes(S.j.de,v)+1;S.j[f.k]=k;if(f.k==='wa'&&S.j.wb<k)S.j.wb=k}
    U.sheet=null;U.sc={}},
  tecla(k){const f=U.sheet;let s=f.nova?(k==='<'?'':''):f.s;f.nova=false;
    if(k==='<')s=f.s.slice(0,-1);
    else if(k===','){if(!s.includes(','))s=(s||'0')+','}
    else{const d=s.split(',')[1],mx=f.ty==='pct4'?4:f.ty==='brl'?2:3;if((d===undefined&&s.length<9)||(d!==undefined&&d.length<mx))s=(s==='0'?'':s)+k}
    f.s=s||'0';aplica(f);U.sc={}},
  chip(v){const f=U.sheet;f.nova=false;f.s=String(f.ty==='brl'?Math.min(LIM.brl,(parseFloat(f.s.replace(',','.'))||0)+ +v):v).replace('.',',');aplica(f);U.sc={}},
  salvar(tab,m){if(m)S[tab].modo=m;U.sheet={t:'salvar',tab,lab:`Salvar em ${NTAB[tab]}`}},
  vaga(tab,id){
    if(id){if(id===S.ativa[tab]){grava(tab,'',id);U.sheet=null}else U.sheet=troca(tab,S.salvas.find(x=>x.id===id));return}
    const usados=doTab(tab).map(x=>x.nome.toLowerCase());
    U.sheet={t:'texto',lab:'Nome da simulação',v:'',max:24,vazio:true,sug:[...new Set([S.nome,...S.salvas.map(x=>x.nome)])].filter(n=>n&&!usados.includes(n.toLowerCase())).slice(0,4),
      ok(v){v=v||'Simulação '+(doTab(tab).length+1);const x=doTab(tab).find(q=>q.nome.toLowerCase()===v.toLowerCase());if(x)return troca(tab,x);grava(tab,v)}};
  },
  vaga2(tab,id){grava(tab,'',id);U.sheet=null},
  nomec(i){U.sheet.v=U.sheet.sug[i]},
  carrega(id){const s=S.salvas.find(x=>x.id===id);S[s.tab]={...S[s.tab],...s.st};if(s.tab==='a')S.tx={...s.tx};S.ativa[s.tab]=id;U.sc={};U.rota=s.tab;U.det=S.tema===1;U.sub='res'},
  apaga(id){U.sheet={t:'conf',lab:`Apagar ${S.salvas.find(x=>x.id===id).nome}?`,sub:'Ela sai da lista e não dá para recuperar.',ok:'Apagar',a:'apaga2|'+id}},
  apaga2(id){S.salvas=S.salvas.filter(x=>x.id!==id);for(const t in S.ativa)if(S.ativa[t]===id)S.ativa[t]='';U.sheet=null},
  renomeia(id){U.sheet={t:'texto',lab:'Nome da simulação',max:24,v:S.salvas.find(x=>x.id===id).nome,ok(v){S.salvas.find(x=>x.id===id).nome=v}}},
  nome(){U.sheet={t:'texto',lab:'Seu nome',v:S.nome,ok(v){S.nome=v}}},
  tema(k){S.tema=+k;U.det=false;if(+k===2&&!S.viu2)splash()},
  cen(c){S.tx=c==='longo'?{...TX_LONGO}:{...S.txHoje}},
  off(d){const k=chOff();S[k]=d==='0'?PADRAO()[k]:Math.max(-200,Math.min(200,S[k]+ +d));medida()},
  recarrega(){location.reload()},
  semfoto(){S.foto=''},
  limpar(){U.sheet={t:'conf',lab:'Apagar tudo?',sub:'Somem as simulações salvas, o nome, a foto e as taxas que você mudou.',ok:'Apagar tudo',a:'limpar2'}},
  limpar2(){const t=S.tema;S=PADRAO();S.tema=t;S.viu2=true;U.sheet=null;U.rota='home';medida()},
  comecar(){S.viu2=true;$('#splash').innerHTML=''},
  bcb(){if(U.bcb)return;U.bcb=true;buscaBCB()}
};
async function buscaBCB(){
  const um=async s=>{const r=await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s}/dados/ultimos/1?formato=json`);if(!r.ok)throw 0;const[d]=await r.json(),v=parseFloat(d.valor);if(!isFinite(v))throw 0;return{v,d:d.data}};
  try{const[se,cd,tr,ip]=await Promise.all([432,4389,226,13522].map(um));
    S.txHoje={selic:se.v,cdi:cd.v,tr:tr.v,ipca:ip.v,cen:'hoje',ref:cd.d};S.tx={...S.txHoje};avisa('Taxas atualizadas')}
  catch(e){avisa('O Banco Central não respondeu. As taxas ficaram como estavam.')}
  U.bcb=false;render();
}
function splash(){
  const e=$('#splash');
  if(S.tema===2&&!S.viu2){const g='s';e.innerHTML=`<div class="sp2"><svg viewBox="0 0 402 560" width="100%" aria-hidden="true"><defs><linearGradient id="${g}1" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#6D8CAB"/><stop offset=".45" stop-color="#7FB2F5"/><stop offset="1" stop-color="#3754BC"/></linearGradient><linearGradient id="${g}2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#A9DDE0"/><stop offset=".5" stop-color="#4F75B8"/><stop offset="1" stop-color="#101322"/></linearGradient></defs><circle cx="352" cy="112" r="142" stroke="url(#${g}1)" stroke-width="105" fill="none"/><circle cx="0" cy="428" r="132" stroke="url(#${g}2)" stroke-width="88" fill="none"/></svg><div><h1>O melhor jeito de planejar</h1><p>Simule juros, CDB, poupança e a sua aposentadoria.</p>${b('comecar','Começar','bz')}</div></div>`}
  else if(S.tema===4){e.innerHTML='<div class="sp4"><h1>RENDE</h1><u><s></s></u><p>CARREGANDO</p></div>';setTimeout(()=>{e.innerHTML=''},1100)}
}
const COMSHEET=['salvar','vaga','modos','menu','edita','mesj','zera','apaga','renomeia','nome','limpar'],SOSHEET=['fano','nomec','modos','menu','edita','mesj','zera','apaga','renomeia','nome','limpar'];
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el||el.disabled)return;
  const[f,...p]=el.dataset.a.split('|');if(!A[f])return;
  A[f](...p);
  if(!SOSHEET.includes(f))render();
  sheet(COMSHEET.includes(f));
  if(U.sheet?.t==='texto'){const i=$('#sheet input');i.focus();i.select()}
});
document.addEventListener('submit',e=>{e.preventDefault();const i0=$('#sheet input'),v=i0.value.trim();let n=null;if(v||U.sheet.vazio||U.sheet.lab==='Seu nome')n=U.sheet.ok(v)||null;i0?.blur();U.sheet=n&&n.t?n:null;render();sheet(!!n)});
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-foto]')||!e.target.files[0])return;
  const im=new Image(),u=URL.createObjectURL(e.target.files[0]);
  im.onload=()=>{const c=document.createElement('canvas'),q=Math.min(im.width,im.height);c.width=c.height=240;c.getContext('2d').drawImage(im,(im.width-q)/2,(im.height-q)/2,q,q,0,0,240,240);S.foto=c.toDataURL('image/jpeg',.85);URL.revokeObjectURL(u);render()};
  im.onerror=()=>avisa('Não consegui abrir essa foto');im.src=u;
});
/* arrastar no gráfico */
let gA=null;
const move=e=>{const g=GR[gA.dataset.g],q=gA.getBoundingClientRect(),x=(e.clientX-q.left)/q.width;U.sc[gA.dataset.g]=Math.max(0,Math.min(g.n,Math.round((x-g.l)/(1-g.l-g.r)*g.n)));gA.innerHTML=g.des()};
document.addEventListener('pointerdown',e=>{gA=e.target.closest('.graf');if(gA)move(e);else gA=null});
document.addEventListener('pointermove',e=>{if(gA)move(e)});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>gA=null));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&U.sheet){U.sheet=null;sheet()}});
addEventListener('resize',medida);addEventListener('orientationchange',medida);

navigator.storage?.persist?.().catch(()=>{});
medida();
if(S.tema===1)U.sub='dad';
/* na prévia, volta para a mesma tela quando uma versão nova é publicada */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({S:{...S,foto:''},U:{rota:U.rota,sub:U.sub,det:U.det}}));
const volta0=d=>{if(d&&d.U)Object.assign(U,d.U);if(d&&d.S&&!S.salvas.length&&d.S.salvas?.length)S={...S,...d.S,foto:S.foto}};
const liga=()=>{const vai=d=>{volta0(d);render();splash()};hot?.ready?hot.ready(vai):vai(hot?.data)};
Promise.race([Promise.all(['800 20px Montserrat','600 20px Montserrat','400 20px Poppins','600 20px Poppins'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).then(liga,liga);
if(!PREVIA&&'serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
