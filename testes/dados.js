// Testa dados.js fora do navegador, com um DOM mínimo de mentira. Rode: node testes/dados.js dados.js
const fs=require('fs'),vm=require('vm');
function mundo(){
  const store={},sess={},enviados=[],els=[];
  function el(tag){const e={tag,children:[],attrs:{},classList:{s:new Set(),add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}},
    setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},appendChild(c){this.children.push(c);c.parentNode=this},insertBefore(c){this.children.push(c)},addEventListener(t,f){this['on'+t]=f},
    set innerHTML(h){this._h=h;this.firstChild=el('div')},get innerHTML(){return this._h},querySelector(){return null},querySelectorAll(){return[]},focus(){}};els.push(e);return e}
  const head=el('head'),body=el('body');
  const ctx={console,setTimeout:(f)=>0,clearTimeout(){},
    localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]},
    sessionStorage:{getItem:k=>k in sess?sess[k]:null,setItem:(k,v)=>sess[k]=String(v)},
    navigator:{userAgent:'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',language:'pt-BR',onLine:true,maxTouchPoints:5},
    screen:{width:412,height:915},matchMedia:()=>({matches:false}),Intl,crypto:require('crypto').webcrypto,Uint8Array,Date,JSON,Math,Array,String,Object,encodeURIComponent,
    document:{head,body,createElement:el,getElementsByTagName:()=>[{parentNode:head}],cookie:''},location:{hostname:'quiz.empresaoriginal.com.br',href:''},
    addEventListener(){},
    fetch:(u,o)=>{enviados.push({u,o,body:JSON.parse(o.body)});return Promise.resolve({ok:true,status:201})}};
  ctx.self=ctx;ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
  ctx.Dados.config.supabaseUrl='https://x.supabase.co';ctx.Dados.config.supabaseChave='chave';
  return{ctx,store,enviados,els}}
let falhas=0;const ok=(c,m)=>{console.log((c?'ok   ':'FALHA ')+m);if(!c)falhas++};
const INI={modo:'TV com QR Code',tipoJogo:'grupos',participantes:5,porVez:false,perguntas:40,niveis:{facil:15},temas:['Bíblia','Geografia'],tempo:30,trilha:'festa',iguais:false,filtroFamilia:true,celulares:3,meta:30,premio:true,minhas:2,baixadas:0};
const FIM={duracaoMin:23,usadas:18,venceu:true,empate:false,celulares:3,acertosNivel:{'Fácil':[8,6]},acertosTema:{'Bíblia':[10,7]},participantes:5};
async function rodar(nivel){const w=mundo(),D=w.ctx.Dados;
  const mostrou=D.iniciar({preview:false});ok(mostrou===false&&D.aberta(),nivel+': primeira vez mostra a caixa de escolha');
  const html=D.caixa().firstChild&&D.caixa().innerHTML||'';
  // escolher pelo clique simulado
  D.caixa().onclick({target:{closest:()=>({getAttribute:k=>k==='data-p'?nivel:null})}});
  D.evento('inicio',INI);D.evento('fim',FIM);D.evento('exportar',{formato:'pdf'});D.evento('perfil',{faixas:['Adultos de 25 a 44'],email:'a@b.com'});
  await new Promise(r=>setImmediate(r));
  const ev=[].concat(...w.enviados.map(x=>x.body)).concat(JSON.parse(w.store.qsfFila||'[]'));
  return{D,ev,w}}
(async()=>{
  let {ev}=await rodar('total');
  const ini=ev.find(e=>e.tipo==='inicio');ok(ini&&ini.consentimento==='total'&&ini.visitante&&/^[a-z0-9]{12}$/.test(ini.visitante),'total: início com código do aparelho');
  ok(ini&&ini.dados.participantes===5&&ini.dados.hora!=null&&ini.dados.aparelho.sistema==='Android','total: números exatos, hora e aparelho completo');
  ok(ev.some(e=>e.tipo==='perfil'&&e.dados.email==='a@b.com'),'total: perfil com e-mail vai');
  ok(ev.some(e=>e.tipo==='consentimento'),'total: registra a escolha');
  ({ev}=await rodar('parcial'));
  const p=ev.find(e=>e.tipo==='inicio');ok(p&&p.visitante===null&&p.sessao,'parcial: sem código do aparelho');
  ok(p&&p.dados.participantes==='4-6'&&p.dados.hora===undefined&&p.dados.periodo&&JSON.stringify(p.dados.aparelho)==='{"tipo":"celular"}','parcial: faixas, sem hora, aparelho só o tipo');
  ok(p&&p.dados.meta===undefined&&p.dados.premio===undefined&&p.dados.minhas===undefined,'parcial: sem campos extras');
  const pf=ev.find(e=>e.tipo==='fim');ok(pf&&pf.dados.acertosTema===undefined&&pf.dados.duracaoMin==='21-50','parcial: fim sem acertos por tema e duração em faixa');
  ok(!ev.some(e=>e.tipo==='perfil'),'parcial: perfil não vai');
  ({ev}=await rodar('recusa'));
  ok(ev.every(e=>e.consentimento==='recusa'&&e.visitante==null&&e.sessao==null&&JSON.stringify(e.dados)==='{}'),'recusa: nada além da contagem');
  ok(ev.some(e=>e.tipo==='partida')&&!ev.some(e=>e.tipo==='fim'||e.tipo==='exportar'),'recusa: só abertura e partida');
  // sem configuração: nada sai
  const w=mundo();w.ctx.Dados.config.supabaseUrl='';w.ctx.Dados.iniciar({});w.ctx.Dados.caixa().onclick({target:{closest:()=>({getAttribute:k=>k==='data-p'?'total':null})}});w.ctx.Dados.evento('inicio',INI);
  await new Promise(r=>setImmediate(r));ok(!w.enviados.length&&!w.store.qsfFila,'sem Supabase configurado: nada sai do aparelho');
  // prévia: nada sai
  const w2=mundo();w2.ctx.Dados.iniciar({preview:true});w2.ctx.Dados.caixa().onclick({target:{closest:()=>({getAttribute:k=>k==='data-p'?'total':null})}});w2.ctx.Dados.evento('inicio',INI);
  await new Promise(r=>setImmediate(r));ok(!w2.enviados.length,'prévia no Claude: nada sai');
  // segunda abertura não mostra a caixa
  const w3=mundo();w3.store.qsfPrivacidade=JSON.stringify({versao:'v1-2026-12',nivel:'parcial',em:new Date().toISOString()});ok(w3.ctx.Dados.iniciar({})===true&&!w3.ctx.Dados.aberta(),'com escolha guardada, não pergunta de novo');
  console.log(falhas?falhas+' falha(s)':'tudo certo');process.exit(falhas?1:0)})();
