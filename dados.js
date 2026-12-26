/* Privacidade, consentimento, dados de uso e Pixel 04 do Quiz Saber Família.
   Só o aparelho que comanda o jogo (index.html) usa este arquivo. A TV e o celular de quem responde não coletam nada.
   Três escolhas, que a pessoa pode mudar quando quiser em "Privacidade e dados":
   - total:   perfil opcional, cidade, hábitos de jogo, aparelho e o Pixel 04 da Meta (anúncios para quem já jogou)
   - parcial: só o estado e números gerais e aproximados, sem código do aparelho e sem pixel
   - recusa:  só conta que o app abriu e que uma partida começou, sem nenhum dado
   Para usar no seu próprio projeto, troque os três valores de CONFIG. Sem URL e chave, nada vai para o banco; sem pixelMeta, o pixel não carrega. */
var Dados=(function(){
'use strict';
var CONFIG={
  supabaseUrl:'https://jnuksjlcptkizojgelvd.supabase.co',     // projeto quiz-saber-familia
  supabaseChave:'sb_publishable_fGrmGy_r2tTBpMyTkatSYg_AED_7D2r', // chave pública (publishable). É feita para ficar no navegador
  pixelMeta:'4743909179263226' // [P04] Quiz Saber Família, Dados e Remarketing
};
var VERSAO='v1-2026-12';                 // mude quando a política mudar, para perguntar de novo
var SUPORTE='suporte@empresaoriginal.com.br',CONTATO='contato@empresaoriginal.com.br';
var K='qsfPrivacidade',KF='qsfFila',MAXF=200;
var UFS=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
var ONDE=['Em casa, com a família','Igreja ou célula','Escola ou aula','Empresa ou equipe','Com amigos','Em casal'];
var QUANTOS=['2','3 a 5','6 a 10','11 a 20','21 ou mais'];
var FAIXAS=['Crianças até 8 anos','Crianças de 9 a 12','Adolescentes de 13 a 17','Jovens de 18 a 24','Adultos de 25 a 44','Adultos de 45 a 64','65 anos ou mais'];
var GOSTOS=['Bíblia','Fé cristã','Matérias da escola','Estados do Brasil','Cultura geral','Filmes e séries','Perguntas para crianças','Adedonha'];
var QUER=['Novos temas de perguntas','Versão para igreja ou célula','Versão para escola','Jogo com a marca da minha empresa','Livros e materiais bíblicos','Cursos','Eventos e encontros','Material impresso'];
var CONHECEU=['Instagram','WhatsApp','Indicação de alguém','Na igreja','YouTube','Google','Outro'];
var preview=false,est=null,pixelOk=false,fbOn=false,box=null,abrir0=false,aoFechar=null;

function ler(){try{return JSON.parse(localStorage.getItem(K))||null}catch(e){return null}}
function grava(){try{localStorage.setItem(K,JSON.stringify(est))}catch(e){}}
function nivel(){return est&&est.versao===VERSAO?est.nivel:null}
function rid(){var a=new Uint8Array(9);(self.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach(function(_,i){a[i]=Math.random()*256});return Array.prototype.map.call(a,function(x){return('0'+x.toString(36)).slice(-2)}).join('').slice(0,12)}
function sessao(){try{var s=sessionStorage.getItem('qsfSessao');if(!s){s=rid();sessionStorage.setItem('qsfSessao',s)}return s}catch(e){return null}}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function faixa(n){n=+n||0;return n<=1?String(n):n<=3?'2-3':n<=6?'4-6':n<=10?'7-10':n<=20?'11-20':n<=50?'21-50':'51+'}

/* ---------- aparelho ---------- */
function aparelho(completo){var u=navigator.userAgent||'',t=/SmartTV|SMART-TV|Tizen|Web0S|webOS|AFT|BRAVIA|HbbTV|NetCast|CrKey|Roku/i.test(u)?'tv':/iPad|Tablet/i.test(u)||(/Android/.test(u)&&!/Mobile/.test(u))||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'tablet':/Mobi|iPhone|Android/.test(u)?'celular':'computador';
  if(!completo)return{tipo:t};
  var so=/Android/.test(u)?'Android':/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'iOS':/Windows/.test(u)?'Windows':/CrOS/.test(u)?'ChromeOS':/Tizen/.test(u)?'Tizen':/Web0S|webOS/.test(u)?'webOS':/Mac OS X/.test(u)?'macOS':/Linux/.test(u)?'Linux':'outro';
  var nav=/SamsungBrowser/.test(u)?'Samsung Internet':/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'outro';
  var c=navigator.connection||{};
  return{tipo:t,sistema:so,navegador:nav,idioma:navigator.language||'',fuso:(Intl.DateTimeFormat().resolvedOptions()||{}).timeZone||'',tela:screen.width+'x'+screen.height,
    instalado:!!(matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone),conexao:c.effectiveType||''}}
function quando(completo){var d=new Date(),h=d.getHours(),dia=['domingo','segunda','terça','quarta','quinta','sexta','sábado'][d.getDay()];
  var p=h<6?'madrugada':h<12?'manhã':h<18?'tarde':'noite';return completo?{hora:h,dia:dia,periodo:p}:{dia:dia,periodo:p}}

/* ---------- o que cada escolha manda ---------- */
var PARCIAL={abertura:[],inicio:['modo','tipoJogo','porVez','temas','niveis','tempo','trilha','iguais','filtroFamilia'],fim:['venceu','empate','acertosNivel'],exportar:['formato'],atalho:[],busca:['fonte'],sala:['comoLigou']};
var FAIXA={participantes:1,perguntas:1,celulares:1,duracaoMin:1,usadas:1};
function reduz(tipo,d){var n=nivel();if(n==='total')return d;if(n!=='parcial')return null;var ks=PARCIAL[tipo];if(!ks)return null;var o={},k;
  for(k in d){if(ks.indexOf(k)>=0)o[k]=d[k];else if(FAIXA[k])o[k]=faixa(d[k])}return o}
function evento(tipo,d){var n=nivel();if(!n)return;d=d||{};
  if(n==='recusa'){if(tipo==='abertura'||tipo==='inicio')fila({tipo:tipo==='inicio'?'partida':'abertura',consentimento:'recusa',dados:{}});return}
  var r=reduz(tipo,d);if(!r)return;var tot=n==='total',q=quando(tot);for(var k in q)r[k]=q[k];r.aparelho=aparelho(tot);
  if(!tot&&est.uf)r.uf=est.uf;
  if(tot&&est.perfil){if(est.perfil.uf)r.uf=est.perfil.uf;if(est.perfil.cidade)r.cidade=est.perfil.cidade}
  fila({tipo:tipo,consentimento:n,visitante:tot?est.id:null,sessao:sessao(),dados:r});pixel(tipo,d)}
function fila(e){if(!CONFIG.supabaseUrl||!CONFIG.supabaseChave||preview)return;
  /* todas as linhas com as mesmas colunas, para o envio em lote */
  e={tipo:e.tipo,consentimento:e.consentimento,visitante:e.visitante||null,sessao:e.sessao||null,versao:VERSAO,dados:e.dados||{}};var f=lerFila();f.push(e);if(f.length>MAXF)f=f.slice(-MAXF);poeFila(f);envia()}
function lerFila(){try{return JSON.parse(localStorage.getItem(KF))||[]}catch(e){return[]}}
function poeFila(f){try{localStorage.setItem(KF,JSON.stringify(f))}catch(e){}}
var enviando=false,espera=0;
/* a chave antiga (anon, um JWT) vai também como Bearer; a publishable vai só em apikey */
function cabecalho(){var h={'Content-Type':'application/json',apikey:CONFIG.supabaseChave,Prefer:'return=minimal'};if(/^eyJ/.test(CONFIG.supabaseChave))h.Authorization='Bearer '+CONFIG.supabaseChave;return h}
function envia(fim){if(enviando||!navigator.onLine&&navigator.onLine!==undefined)return;var f=lerFila();if(!f.length)return;var lote=f.slice(0,50);enviando=true;
  try{fetch(CONFIG.supabaseUrl.replace(/\/$/,'')+'/rest/v1/quiz_eventos',{method:'POST',keepalive:!!fim,headers:cabecalho(),body:JSON.stringify(lote)})
    .then(function(r){enviando=false;if(r.ok||r.status===400||r.status===403){poeFila(lerFila().slice(lote.length));if(lerFila().length)setTimeout(envia,500)}else tenta()},function(){enviando=false;tenta()})}catch(e){enviando=false}}
function tenta(){clearTimeout(espera);espera=setTimeout(envia,30000)}
addEventListener('online',function(){envia()});
addEventListener('pagehide',function(){envia(true)});

/* ---------- Pixel 04 da Meta, só com a escolha total ---------- */
function carregaPixel(){if(fbOn||preview||!CONFIG.pixelMeta||nivel()!=='total')return;fbOn=true;
  /* código-base oficial do Meta Pixel */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('consent','grant');fbq('init',CONFIG.pixelMeta);pixelOk=true;fbq('track','PageView')}
function pixel(tipo,d){if(!pixelOk||nivel()!=='total'||!self.fbq)return;try{
  if(tipo==='abertura')fbq('track','ViewContent',{content_name:'Quiz Saber Família',content_category:'jogo'});
  if(tipo==='inicio')fbq('trackCustom','IniciouJogo',{modo:d.modo,participantes:d.participantes,perguntas:d.perguntas,temas:(d.temas||[]).slice(0,10).join(', ')});
  if(tipo==='fim')fbq('trackCustom','TerminouJogo',{duracao_min:d.duracaoMin,perguntas:d.usadas,celulares:d.celulares});
  if(tipo==='perfil'){fbq('trackCustom','PreencheuPerfil',{onde:(d.onde||[]).join(', '),interesses:(d.quer||[]).join(', ')});if(d.email)fbq('track','Lead',{content_name:'Novidades Quiz Saber Família'})}
  if(tipo==='exportar')fbq('trackCustom','ExportouPerguntas',{formato:d.formato});
  if(tipo==='atalho')fbq('trackCustom','CriouAtalho',{});
  if(tipo==='sala')fbq('trackCustom','LigouTV',{});
}catch(e){}}
function paraPixel(){if(self.fbq&&pixelOk)try{fbq('consent','revoke')}catch(e){}pixelOk=false;
  ['_fbp','_fbc'].forEach(function(c){document.cookie=c+'=; Max-Age=0; path=/';document.cookie=c+'=; Max-Age=0; path=/; domain='+location.hostname.replace(/^www\./,'').replace(/^[^.]+\.(?=.+\..+)/,'.')})}

/* ---------- caixa de escolha ---------- */
var CSS='#privD{z-index:60;overflow-y:auto;justify-content:flex-start;background:rgba(3,6,18,.94)}'+
'#privD .box{width:100%;max-width:640px;max-height:none;text-align:left;gap:18px;font-size:17px;margin:auto;color:#f7f5ee;background:#0f193b;background:linear-gradient(180deg,#14214a,#0b1432);border:1px solid rgba(242,197,92,.45);box-shadow:0 30px 80px -20px #000}'+
'#privD h2{font:800 28px/1.15 var(--tit,system-ui);font-size:clamp(24px,4vw,36px);text-align:center;margin:0;color:#f2c55c}#privD p{margin:0;line-height:1.5}#privD .esc{display:grid;gap:12px}'+
'#privD .esc button{display:grid;gap:4px;text-align:left;padding:16px 18px;min-height:0;line-height:1.35;background:#0b1432;border:1px solid rgba(255,255,255,.18);color:#f7f5ee;white-space:normal}#privD .esc button b{font-size:19px;color:#f2c55c}#privD .esc button span{color:#c9cfe3;font-weight:400;font-size:16px}'+
'#privD .esc button:focus-visible,#privD .esc button:hover{border-color:#f2c55c;background:#1b2a5c}#privD .peq{font-size:15px;color:#c9cfe3}#privD a{color:#f2c55c}'+
'#privD fieldset{border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:12px 14px;margin:0;display:grid;gap:2px 16px;background:rgba(255,255,255,.03)}#privD legend{float:left;width:100%;font-weight:700;line-height:1.3;padding:2px 0 8px;margin:0;color:#f2c55c;font-size:1.05em}#privD fieldset label{display:flex;gap:12px;align-items:center;min-height:44px;cursor:pointer;font-weight:400}#privD input[type=checkbox],#privD input[type=radio]{width:22px;height:22px;flex:none;accent-color:#f2c55c}'+
'#privD label.f{display:grid;gap:6px;font-weight:700;color:#f2c55c}#privD label.c{display:flex;gap:12px;align-items:center;font-weight:400}#privD select,#privD input:not([type=checkbox]):not([type=radio]){min-height:48px;font-size:17px;color:#f7f5ee;background:#070d24;border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:0 12px}'+
'#privD .duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}#privD .cod{font:800 22px/1 monospace;letter-spacing:2px;color:#f2c55c}#privD .st{min-height:1.4em;color:#f2c55c}'+
'#privD .bar{display:flex;flex-wrap:wrap;gap:12px;justify-content:flex-end;position:sticky;bottom:0;margin:0 -30px;padding:14px 30px;background:#0b1432;border-top:1px solid rgba(242,197,92,.3);border-bottom:1px solid rgba(242,197,92,.3);z-index:1}'+
'#privD .bar button{min-height:52px;font-size:18px;padding:0 24px;border-radius:12px;white-space:nowrap}#privD .bar button:not(.main){background:#223266;color:#f7f5ee;border:1px solid rgba(255,255,255,.3);font-weight:600}'+
'#privD button.main{background:#f2c55c;background:linear-gradient(180deg,#ffd97a,#f2c55c 55%,#e0ac43);color:#1d1503;border:0;font-weight:800}#privD :focus-visible{outline:3px solid #f2c55c;outline-offset:3px}#privD button.main:focus-visible{outline-color:#fff}'+
'#privD .bar.ini{justify-content:flex-start;position:static;margin:0;padding:0;background:none;border:0}#privD .bar.ini button{white-space:normal}'+
'@media (min-width:900px){#privD .box{max-width:960px;font-size:20px;padding:36px 40px}#privD .bar{margin:0 -40px;padding:16px 40px}#privD fieldset{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}#privD legend{grid-column:1/-1}#privD .esc{grid-template-columns:repeat(3,1fr)}#privD .peq{font-size:17px}#privD .esc button b{font-size:22px}#privD .esc button span{font-size:18px}#privD .bar button{min-height:58px;font-size:21px}}'+
'@media (max-width:520px){#privD{padding:10px}#privD .box{padding:20px 16px}#privD .bar{margin:0 -16px;padding:12px 16px}#privD .bar button{flex:1 1 auto}}';
function cria(){if(box)return;var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  box=document.createElement('div');box.className='tela dlg';box.id='privD';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','privT');
  box.innerHTML='<div class="box"></div>';document.body.appendChild(box);box.addEventListener('click',clique)}
function politica(){return preview?'https://quiz.empresaoriginal.com.br/privacidade.html':'privacidade.html'}
function rodape(){return'<p class="peq">Dúvidas e suporte: <a href="mailto:'+SUPORTE+'">'+SUPORTE+'</a>. Sugestões e propostas: <a href="mailto:'+CONTATO+'">'+CONTATO+'</a>. <a href="'+politica()+'" target="_blank" rel="noopener">Política de privacidade</a>.</p>'}
function mostra(h,foco){cria();box.firstChild.innerHTML=h;box.classList.add('on');setTimeout(function(){var b=box.querySelector(foco||'button');if(b)b.focus()},30)}
function fecha(){if(!box)return;box.classList.remove('on');var f=aoFechar;aoFechar=null;if(f)f()}
function aviso(){return preview?'<p class="aviso">Nesta prévia dentro do Claude nada é enviado. A escolha vale de verdade na versão publicada do app.</p>':''}
function passo1(){mostra('<h2 id="privT">Antes de jogar: seus dados</h2>'+
  '<p>O Quiz Saber Família está em fase de testes. Com a sua ajuda, a Original Soluções entende quem joga e como joga, para criar jogos e materiais melhores. Você escolhe o que compartilhar e pode mudar quando quiser.</p>'+aviso()+
  '<div class="esc">'+
  '<button data-p="total"><b>Aceitar tudo</b><span>Para quem tem 18 anos ou mais. Cidade e estado, um perfil rápido do grupo (opcional), como vocês jogam, o tipo de aparelho e anúncios da Original Soluções para quem já jogou, pelo Pixel da Meta.</span></button>'+
  '<button data-p="parcial"><b>Só o básico</b><span>Só o estado e números gerais e aproximados das partidas, sem nada exato, sem código do aparelho e sem anúncios.</span></button>'+
  '<button data-p="recusa"><b>Não compartilhar</b><span>O app só conta que uma partida aconteceu, sem nenhum dado seu ou do grupo.</span></button>'+
  '</div><p class="peq">Crianças e adolescentes jogam à vontade: o app não pergunta nada a eles, e quem responde pelo celular não é rastreado. Nomes dos jogadores, perguntas criadas e respostas digitadas nunca são coletados.</p>'+rodape())}
function opts(nome,l,sel,multi){return l.map(function(x){var on=multi?(sel||[]).indexOf(x)>=0:sel===x;return'<label><input type="'+(multi?'checkbox':'radio')+'" name="'+nome+'" value="'+esc(x)+'"'+(on?' checked':'')+'>'+esc(x)+'</label>'}).join('')}
function ufSel(id,v){return'<select id="'+id+'"><option value="">Escolha</option>'+UFS.map(function(u){return'<option'+(u===v?' selected':'')+'>'+u+'</option>'}).join('')+'</select>'}
function passoTotal(){var p=est.perfil||{};mostra('<h2 id="privT">Conte um pouco sobre vocês</h2><p>Tudo aqui é opcional. Responda só o que quiser, ou toque em Pular.</p>'+aviso()+
  '<fieldset><legend>Faixa etária dos participantes</legend>'+opts('faixas',FAIXAS,p.faixas,1)+'</fieldset>'+
  '<div class="duas"><label class="f">Estado'+ufSel('pUF',p.uf)+'</label><label class="f">Cidade<input id="pCid" maxlength="60" autocomplete="address-level2" value="'+esc(p.cidade)+'"></label></div>'+
  '<div class="bar ini"><button data-a="gps">Usar a localização do aparelho</button></div><p class="peq st" id="pGps">'+(p.geo?'Localização aproximada guardada (cerca de 1 km).':'O celular vai pedir permissão. Guardamos só uma posição aproximada, de cerca de 1 km.')+'</p>'+
  '<fieldset><legend>Onde vocês costumam jogar</legend>'+opts('onde',ONDE,p.onde,1)+'</fieldset>'+
  '<fieldset><legend>Quantas pessoas costumam jogar</legend>'+opts('quantos',QUANTOS,p.quantos)+'</fieldset>'+
  '<fieldset><legend>Temas de que vocês mais gostam</legend>'+opts('gostos',GOSTOS,p.gostos,1)+'</fieldset>'+
  '<fieldset><legend>O que vocês gostariam de ver depois</legend>'+opts('quer',QUER,p.quer,1)+'</fieldset>'+
  '<fieldset><legend>Como conheceu o Quiz</legend>'+opts('conheceu',CONHECEU,p.conheceu)+'</fieldset>'+
  '<label class="f">Seu e-mail, para receber novidades (opcional)<input id="pMail" type="email" maxlength="120" autocomplete="email" value="'+esc(p.email)+'"></label>'+
  '<label class="c"><input type="checkbox" id="pNov"'+(p.email?' checked':'')+'>Quero receber novidades e ofertas da Original Soluções por e-mail</label>'+
  '<p class="st" id="pSt" role="status"></p><div class="bar"><button data-a="pular">Pular</button><button class="main" data-a="salvaP">Salvar e jogar</button></div>'+rodape(),'[data-a="salvaP"]')}
function passoParcial(){mostra('<h2 id="privT">Só o básico</h2><p>Se quiser, diga o seu estado. É a única informação de lugar que guardamos nesta escolha.</p>'+aviso()+
  '<label class="f" style="max-width:240px">Estado (opcional)'+ufSel('pUF2',est.uf)+'</label><div class="bar"><button data-a="pular">Pular</button><button class="main" data-a="salvaU">Salvar e jogar</button></div>'+rodape(),'[data-a="salvaU"]')}
var NOMES={total:'Aceitar tudo',parcial:'Só o básico',recusa:'Não compartilhar'};
function ajustes(){var n=nivel();mostra('<h2 id="privT">Privacidade e dados</h2>'+aviso()+
  '<p>Sua escolha agora: <b>'+(NOMES[n]||'nenhuma')+'</b>'+(est&&est.em?', desde '+new Date(est.em).toLocaleDateString('pt-BR'):'')+'.</p>'+
  (n==='total'?'<p>Código deste aparelho, para pedir cópia ou exclusão dos seus dados: <span class="cod">'+esc(est.id)+'</span></p>':'<p>Nesta escolha os dados não ficam ligados a este aparelho, por isso não há o que apagar por código.</p>')+
  '<div class="bar ini">'+(n==='total'?'<button data-a="perfil">Editar o perfil</button>':'')+'<button data-a="muda">Mudar minha escolha</button>'+(n==='total'?'<button data-a="apaga">Pedir para apagar meus dados</button>':'')+'</div>'+
  rodape()+'<div class="bar"><button class="main" data-a="fecha">Fechar</button></div>','[data-a="fecha"]')}
function escolhe(n){var antes=nivel();est={versao:VERSAO,nivel:n,em:new Date().toISOString(),id:n==='total'?(est&&est.id||rid()):null,perfil:n==='total'&&est?est.perfil:null,uf:n==='parcial'&&est?est.uf:null};grava();
  if(n!=='total'){paraPixel();if(antes==='total')try{localStorage.removeItem(KF)}catch(e){}}
  fila({tipo:'consentimento',consentimento:n,visitante:est.id,sessao:n==='recusa'?null:sessao(),dados:n==='recusa'?{}:{antes:antes||'nenhuma'}});
  if(n==='total'){carregaPixel();if(!abrir0){abrir0=true;evento('abertura',{})}passoTotal()}else if(n==='parcial'){if(!abrir0){abrir0=true;evento('abertura',{})}passoParcial()}else{if(!abrir0){abrir0=true;evento('abertura',{})}fecha()}}
function marcados(nome){return Array.prototype.map.call(box.querySelectorAll('input[name="'+nome+'"]:checked'),function(i){return i.value})}
function salvaPerfil(){var q=function(s){return box.querySelector(s)},mail=q('#pMail').value.trim(),nov=q('#pNov').checked;
  if(mail&&nov&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)){q('#pSt').textContent='Confira o e-mail.';return q('#pMail').focus()}
  var p={uf:q('#pUF').value,cidade:q('#pCid').value.trim().slice(0,60),geo:(est.perfil||{}).geo||null,onde:marcados('onde'),quantos:marcados('quantos')[0]||'',faixas:marcados('faixas'),gostos:marcados('gostos'),quer:marcados('quer'),conheceu:marcados('conheceu')[0]||'',email:nov?mail:''};
  est.perfil=p;grava();evento('perfil',p);fecha()}
function gps(){var s=box.querySelector('#pGps');if(!navigator.geolocation){s.textContent='Este aparelho não informa a localização.';return}s.textContent='Aguardando a permissão…';
  navigator.geolocation.getCurrentPosition(function(r){var g={lat:Math.round(r.coords.latitude*100)/100,lon:Math.round(r.coords.longitude*100)/100};est.perfil=est.perfil||{};est.perfil.geo=g;grava();s.textContent='Localização aproximada guardada (cerca de 1 km).'},
    function(){s.textContent='Sem permissão. Tudo bem: escreva a cidade, se quiser.'},{enableHighAccuracy:false,timeout:15000,maximumAge:3600000})}
function clique(e){var b=e.target.closest('button');if(!b)return;var p=b.getAttribute('data-p'),a=b.getAttribute('data-a');if(p)return escolhe(p);
  if(a==='pular'||a==='fecha')fecha();if(a==='salvaP')salvaPerfil();if(a==='gps')gps();if(a==='perfil')passoTotal();if(a==='muda')passo1();
  if(a==='salvaU'){est.uf=box.querySelector('#pUF2').value||null;grava();if(est.uf)evento('local',{});fecha()}
  if(a==='apaga'){location.href='mailto:'+SUPORTE+'?subject='+encodeURIComponent('Apagar meus dados do Quiz Saber Família')+'&body='+encodeURIComponent('Olá! Peço que apaguem os dados ligados ao código '+est.id+'.\n')}}
PARCIAL.local=[];

/* ---------- início ---------- */
function iniciar(o){o=o||{};preview=!!o.preview;est=ler();aoFechar=o.aoFechar||null;
  if(!nivel()){passo1();return false}
  if(nivel()==='total')carregaPixel();abrir0=true;evento('abertura',{});envia();return true}
return{iniciar:iniciar,evento:evento,ajustes:function(){est=est||ler();nivel()?ajustes():passo1()},passo1:passo1,nivel:nivel,aberta:function(){return!!box&&box.classList.contains('on')},caixa:function(){return box},fecha:fecha,
  config:CONFIG,SUPORTE:SUPORTE,CONTATO:CONTATO,_faixa:faixa,_reduz:reduz};
})();
