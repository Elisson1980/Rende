/* Motor de cálculo. Taxas em decimal ao mês, salvo indicação. */
(function(root){
const m2a=m=>Math.pow(1+m,12)-1, a2m=a=>Math.pow(1+a,1/12)-1;
/* Tabela regressiva pela idade do depósito em meses */
const irTab=m=>m<6?.225:m<12?.20:m<24?.175:.15;

/* Poupança: Selic > 8,5% a.a. => 0,5% a.m. + TR; senão 70% da Selic + TR */
function poupMes(selicAA,trMes){
  const base=selicAA>.085?.005:a2m(.7*selicAA);
  return (1+base)*(1+trMes)-1;
}

/* Simulação mês a mês. ini=valor inicial, dep=depósito mensal, i=taxa a.m., n=meses,
   comeco=true deposita no começo do mês; ir=true aplica a tabela regressiva no resgate */
function juros({ini=0,dep=0,i=0,n=1,comeco=true,ir=false,f=0}){
  let s=ini,d=ini,j=0;const linhas=[];
  for(let k=1;k<=n;k++){
    if(comeco){s+=dep;d+=dep}
    const r=s*i;s+=r;j+=r;
    if(!comeco){s+=dep;d+=dep}
    linhas.push({k,saldo:s,dep:d,juro:r,juros:j});
  }
  let imposto=0;
  if(ir){
    const t=(v,m)=>v*(Math.pow(1+i,m)-1)*irTab(m);
    imposto=t(ini,n);
    for(let k=1;k<=n;k++)imposto+=t(dep,comeco?n-k+1:n-k);
  }
  const liquido=s-imposto;
  return{linhas,bruto:s,depositado:d,juros:j,imposto,liquido,hoje:liquido/Math.pow(1+f,n)};
}
function bissec(fn,alvo,lo,hi){
  if(fn(hi)<alvo)return null; if(fn(lo)>=alvo)return lo;
  for(let k=0;k<200;k++){const m=(lo+hi)/2;fn(m)<alvo?lo=m:hi=m}
  return hi;
}
/* Inversas da calculadora: alvo é o valor final líquido */
const valorFinal=(p,q)=>juros({...p,...q}).liquido;
const depositoPara=(p,alvo)=>{const a=valorFinal(p,{dep:0}),b=valorFinal(p,{dep:1});return a>=alvo?0:(alvo-a)/(b-a)};
const taxaPara=(p,alvo)=>bissec(i=>valorFinal(p,{i}),alvo,0,1);
function prazoPara(p,alvo,max=1200){
  if(p.ini>=alvo)return 0;
  for(let n=1;n<=max;n++)if(valorFinal(p,{n})>=alvo)return n;
  return null;
}

/* ---- Aposentadoria ----
   i=rende bruto a.m.; t=IR sobre o rendimento; f=inflação a.m.
   O saque é no fim do mês e sobe com a inflação. */
const liq=c=>c.i*(1-c.t);
const sobra=c=>liq(c)-c.f;                       // fração mensal livre
const real=c=>(1+liq(c))/(1+c.f)-1;
function quebra(M,c){const bruto=M*c.i,ir=bruto*c.t,inf=M*c.f;return{M,bruto,ir,inf,livre:bruto-ir-inf}}
const montantePara=(X,c)=>sobra(c)>1e-9?X/sobra(c):null;
const rendaDe=(M,c)=>M*sobra(c);
const taxaRenda=(X,M,c)=>M>0?(X/M+c.f)/(1-c.t):null;
/* Usando o capital até acabar em n meses */
function montantePrazo(X,n,c){const r=real(c),x=X/(1+c.f);return Math.abs(r)<1e-12?x*n:x*(1-Math.pow(1+r,-n))/r}
function duracao(M,X,c,max=1200){              // meses inteiros pagos; null = não acaba
  const r=real(c),x=X/(1+c.f);
  if(M*r>=x*(1-1e-9))return{meses:null,linhas:[M,...Array.from({length:360},(_,k)=>k).reduce((a)=>{a.push(a.length?a[a.length-1]*(1+r)-x:M*(1+r)-x);return a},[])]};
  let b=M,n=0;const linhas=[M];
  while(n<max){b=b*(1+r)-x;if(b<-1e-6)break;n++;linhas.push(Math.max(0,b));}
  return{meses:n,linhas};
}
/* Fase de juntar. corrige=true: depósito sobe com a inflação. Saldos em dinheiro de hoje */
function juntar(M0,D,n,c,corrige=true){
  const j=liq(c);let s=M0;const linhas=[M0];
  for(let k=0;k<n;k++){s=(s+D*(corrige?Math.pow(1+c.f,k):1))*(1+j);linhas.push(s/Math.pow(1+c.f,k+1))}
  return linhas;
}
function depositoAposentar(alvo,M0,n,c,corrige=true){
  if(n<1)return M0>=alvo?0:null;
  const a=juntar(M0,0,n,c,corrige)[n],b=juntar(0,1,n,c,corrige)[n];
  return a>=alvo?0:(alvo-a)/b;
}
function quandoAposentar(alvo,M0,D,c,corrige=true,max=1200){
  if(M0>=alvo)return 0;
  const j=liq(c);let s=M0;
  for(let k=0;k<max;k++){s=(s+D*(corrige?Math.pow(1+c.f,k):1))*(1+j);if(s/Math.pow(1+c.f,k+1)>=alvo)return k+1}
  return null;
}
const C={m2a,a2m,irTab,poupMes,juros,depositoPara,taxaPara,prazoPara,liq,sobra,real,quebra,montantePara,rendaDe,taxaRenda,montantePrazo,duracao,juntar,depositoAposentar,quandoAposentar};
if(typeof module!=='undefined')module.exports=C;else root.C=C;
})(typeof window!=='undefined'?window:globalThis);
