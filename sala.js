/* Partes comuns do app, da tela da TV e do celular dos jogadores.
   Escrito em JavaScript antigo de propósito, para abrir em TVs com navegador defasado. */
var Sala=(function(){
'use strict';
// Correios públicos de mensagens (MQTT). O app usa os dois ao mesmo tempo: se um cair, o outro segura.
// São abertos: qualquer pessoa pode ler. Por isso só passam apelidos, perguntas e pontos.
var SERVIDORES=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
var RAIZ='dqp1/',LETRAS='ABCDEFGHJKLMNPQRSTUVWXYZ';
function codigo(){var c='',i;for(i=0;i<4;i++)c+=LETRAS.charAt(Math.floor(Math.random()*LETRAS.length));return c}
function limpa(c){return String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4)}
function novoId(){return Math.random().toString(36).slice(2,10)}
function bytes(s){return unescape(encodeURIComponent(s))}

/* ---------- mensagens: MQTT 3.1.1 mínimo sobre WebSocket ---------- */
function str(s){s=bytes(s);return String.fromCharCode(s.length>>8,s.length&255)+s}
function pacote(tipo,corpo){var n=corpo.length,t='',b;do{b=n%128;n=Math.floor(n/128);t+=String.fromCharCode(n?b|128:b)}while(n);var s=String.fromCharCode(tipo)+t+corpo,u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function linha(url,topicos,receber,mudou){
  var ws,vivo=false,fim=false,ult=0,espera=1000,buf=[],tm;
  function liga(){if(fim)return;var meu;buf=[];ult=Date.now();
    try{meu=ws=new WebSocket(url,'mqtt')}catch(e){return cai()}
    ws.binaryType='arraybuffer';
    ws.onopen=function(){if(ws===meu)ws.send(pacote(0x10,str('MQTT')+'\x04\x02\x00\x3c'+str('dqp'+novoId()+novoId())))};
    ws.onmessage=function(e){if(ws!==meu)return;ult=Date.now();var u=new Uint8Array(e.data);for(var i=0;i<u.length;i++)buf.push(u[i]);le()};
    ws.onclose=ws.onerror=function(){if(ws===meu)cai()}}
  function le(){for(;;){var n=0,m=1,p=1,b;do{if(p>=buf.length)return;b=buf[p++];n+=(b&127)*m;m*=128}while(b&128);if(buf.length<p+n)return;
    var tipo=buf[0]>>4,c=buf.slice(p,p+n);buf=buf.slice(p+n);
    if(tipo===2){if(c[1]!==0)return cai();vivo=true;espera=1000;ws.send(pacote(0x82,'\x00\x01'+topicos.map(function(t){return str(t)+'\x00'}).join('')));mudou()}
    if(tipo===3){var l=c[0]*256+c[1],s='',i;for(i=2;i<c.length;i++)s+=String.fromCharCode(c[i]);try{receber(s.slice(0,l),decodeURIComponent(escape(s.slice(l))))}catch(e){}}}}
  function cai(){if(!ws&&fim)return;var a=ws,era=vivo;ws=null;vivo=false;try{a&&a.close()}catch(e){}if(era)mudou();if(!fim){clearTimeout(tm);tm=setTimeout(liga,espera);espera=Math.min(10000,espera*1.7)}}
  var bate=setInterval(function(){if(vivo){if(Date.now()-ult>40000)cai();else try{ws.send(pacote(0xc0,''))}catch(e){cai()}}else if(ws&&Date.now()-ult>12000)cai()},15000);
  liga();
  return{vivo:function(){return vivo},envia:function(t,m,reter){if(vivo)try{ws.send(pacote(reter?0x31:0x30,str(t)+bytes(m)))}catch(e){cai()}},
    acorda:function(){if(!vivo||Date.now()-ult>20000){espera=300;cai()}},
    sai:function(){fim=true;clearInterval(bate);clearTimeout(tm);var a=ws;ws=null;vivo=false;try{a&&a.close()}catch(e){}}}}
/* canais: s = estado (do anfitrião), p = jogadores, t = TV */
function entrar(o){var vistos={},ordem=[],ls=[],tops=o.ouvir.map(function(c){return RAIZ+o.codigo+'/'+c});
  function receber(t,m){if(!m)return;var d=JSON.parse(m);if(!d||vistos[d.i])return;vistos[d.i]=1;ordem.push(d.i);if(ordem.length>400)delete vistos[ordem.shift()];o.receber(t.slice(t.lastIndexOf('/')+1),d.d)}
  function mudou(){o.mudou&&o.mudou(ls.some(function(l){return l.vivo()}))}
  (Sala.servidores||SERVIDORES).forEach(function(u){ls.push(linha(u,tops,receber,mudou))});
  function acorda(){if(!document.hidden)ls.forEach(function(l){l.acorda()})}
  document.addEventListener('visibilitychange',acorda);window.addEventListener('online',acorda);
  return{ligada:function(){return ls.some(function(l){return l.vivo()})},
    enviar:function(c,d,reter){var m=JSON.stringify({i:novoId(),d:d});ls.forEach(function(l){l.envia(RAIZ+o.codigo+'/'+c,m,reter)})},
    apagar:function(c){ls.forEach(function(l){l.envia(RAIZ+o.codigo+'/'+c,'',true)})},
    sair:function(){document.removeEventListener('visibilitychange',acorda);window.removeEventListener('online',acorda);ls.forEach(function(l){l.sai()})}}}

/* ---------- QR Code: modo byte, correção L, versões 1 a 5 (até 106 letras) ---------- */
var DADOS=[0,19,34,55,80,108],CORR=[0,7,10,15,20,26];
function qr(txt){var s=bytes(txt),v=1,i,j,k;while(v<6&&s.length+2>DADOS[v])v++;if(v>5)return null;
  var bits='0100'+('0000000'+s.length.toString(2)).slice(-8);for(i=0;i<s.length;i++)bits+=('0000000'+s.charCodeAt(i).toString(2)).slice(-8);
  bits+='0000'.slice(0,DADOS[v]*8-bits.length);while(bits.length%8)bits+='0';var d=[];for(i=0;i<bits.length;i+=8)d.push(parseInt(bits.substr(i,8),2));for(i=0;d.length<DADOS[v];i++)d.push(i%2?17:236);
  var ex=[],lg=[],x=1;for(i=0;i<255;i++){ex[i]=x;lg[x]=i;x<<=1;if(x>255)x^=285}
  function mul(a,b){return a&&b?ex[(lg[a]+lg[b])%255]:0}
  var g=[1];for(i=0;i<CORR[v];i++){var n=[];for(j=0;j<=g.length;j++)n[j]=(g[j]||0)^mul(g[j-1]||0,ex[i]);g=n}
  var r=d.slice();for(i=0;i<CORR[v];i++)r.push(0);for(i=0;i<d.length;i++){var c=r[i];if(c)for(j=0;j<g.length;j++)r[i+j]^=mul(g[j],c)}
  var tudo=d.concat(r.slice(d.length)),T=17+4*v,M=[],F=[];for(i=0;i<T;i++){M.push([]);F.push([]);for(j=0;j<T;j++)M[i][j]=F[i][j]=0}
  function p(y,x,b){if(y>=0&&x>=0&&y<T&&x<T){M[y][x]=b?1:0;F[y][x]=1}}
  [[0,0],[0,T-7],[T-7,0]].forEach(function(o){for(i=-1;i<8;i++)for(j=-1;j<8;j++)p(o[0]+i,o[1]+j,i>=0&&i<7&&j>=0&&j<7&&(i===0||i===6||j===0||j===6||(i>1&&i<5&&j>1&&j<5)))});
  if(v>1)for(i=-2;i<3;i++)for(j=-2;j<3;j++)p(T-7+i,T-7+j,Math.max(Math.abs(i),Math.abs(j))!==1);
  for(i=8;i<T-8;i++){p(6,i,i%2===0);p(i,6,i%2===0)}
  function formato(m){var f=(1<<3)|m,e=f<<10;for(k=4;k>=0;k--)if(e>>(k+10)&1)e^=0x537<<k;f=((f<<10)|e)^0x5412;
    for(k=0;k<15;k++){var b=f>>k&1;if(k<6)p(k,8,b);else if(k<8)p(k+1,8,b);else p(T-15+k,8,b);if(k<8)p(8,T-1-k,b);else if(k<9)p(8,7,b);else p(8,14-k,b)}p(T-8,8,1)}
  formato(0);var n2=0,sobe=true,L=[];
  for(var X=T-1;X>0;X-=2){if(X===6)X--;for(i=0;i<T;i++){var y=sobe?T-1-i:i;for(j=0;j<2;j++)if(!F[y][X-j]){L.push([y,X-j,n2<tudo.length*8?tudo[n2>>3]>>(7-n2%8)&1:0]);n2++}}sobe=!sobe}
  var MASC=[function(y,x){return(y+x)%2},function(y){return y%2},function(y,x){return x%3},function(y,x){return(y+x)%3}],melhor=null,mp=1e9;
  MASC.forEach(function(f,m){L.forEach(function(q){M[q[0]][q[1]]=q[2]^(f(q[0],q[1])===0?1:0)});formato(m);var pen=0,esc=0;
    for(i=0;i<T;i++)for(j=0;j<T;j++){esc+=M[i][j];if(j>3&&M[i][j]===M[i][j-1]&&M[i][j]===M[i][j-2]&&M[i][j]===M[i][j-3]&&M[i][j]===M[i][j-4])pen++;if(i>3&&M[i][j]===M[i-1][j]&&M[i][j]===M[i-2][j]&&M[i][j]===M[i-3][j]&&M[i][j]===M[i-4][j])pen++;if(i&&j&&M[i][j]===M[i-1][j]&&M[i][j]===M[i][j-1]&&M[i][j]===M[i-1][j-1])pen+=3}
    pen+=Math.abs(esc/T/T-.5)*200;if(pen<mp){mp=pen;melhor=M.map(function(l){return l.slice()})}});
  return melhor}
function qrSvg(txt){var m=qr(txt);if(!m)return'';var d='',T=m.length+8;m.forEach(function(l,y){l.forEach(function(b,x){if(b)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'})});
  return'<svg viewBox="0 0 '+T+' '+T+'" role="img" aria-label="QR Code" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h'+T+'v'+T+'H0z"/><path fill="#06122b" d="'+d+'"/></svg>'}

/* ---------- avatares desenhados ---------- */
var CORA=['#f5c542','#ff5c6c','#2ecc71','#8fd3ff','#ff8a3d','#c792ff'];
function avatar(n){n=(+n||0)%12;var c=CORA[n%6],o=n%4,b=n%3,s='<svg viewBox="0 0 64 64" aria-hidden="true">';
  if(n%2)s+='<path fill="'+c+'" d="M10 26 14 5l16 12zM54 26 50 5 34 17z"/>';else s+='<path stroke="'+c+'" stroke-width="4" d="M32 16V5"/><circle cx="32" cy="6" r="5" fill="'+c+'"/>';
  s+=n<6?'<circle cx="32" cy="37" r="25" fill="'+c+'"/>':'<rect x="7" y="13" width="50" height="48" rx="14" fill="'+c+'"/>';
  (o===1?[32]:o===2?[18,32,46]:[22,42]).forEach(function(x){var r=o===1?10:o===2?6:7;s+='<circle cx="'+x+'" cy="33" r="'+r+'" fill="#fff"/><circle cx="'+(x+1)+'" cy="34" r="'+r/2+'" fill="#06122b"/>'});
  s+=b===0?'<path d="M21 47q11 11 22 0z" fill="#06122b"/>':b===1?'<path d="M23 49q9 7 18 0" fill="none" stroke="#06122b" stroke-width="4" stroke-linecap="round"/>':'<rect x="22" y="46" width="20" height="8" rx="4" fill="#06122b"/><path d="M28 46h4v4h-4zM35 46h4v4h-4z" fill="#fff"/>';
  return s+'</svg>'}

/* ---------- setas do controle remoto ---------- */
var TV=/TV|Tizen|Web0S|webOS|SMART|BRAVIA|AFT[A-Z]|CrKey|HbbTV|NetCast/i.test(navigator.userAgent);
function setas(raiz,vale){document.addEventListener('keydown',function(e){var k=e.keyCode,dx=k===37?-1:k===39?1:0,dy=k===38?-1:k===40?1:0;if(!dx&&!dy||e.ctrlKey||e.altKey||e.metaKey||!vale())return;
  var a=document.activeElement,t=a&&a.type,R=raiz();if(!R)return;if(dx&&a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'&&!/checkbox|radio|button/.test(t)))return;
  var l=[].filter.call(R.querySelectorAll('button,input,select,textarea,summary,a[href]'),function(b){return !b.disabled&&b.offsetWidth&&b.type!=='file'});if(!l.length)return;
  e.preventDefault();if(!a||l.indexOf(a)<0)return(R.querySelector('button.main:not([disabled])')||l[0]).focus();
  var r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,m=null,mv=1e9;
  l.forEach(function(b){if(b===a)return;var q=b.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,f=dx?x*dx:y*dy,lado=dx?Math.max(0,q.top-r.bottom,r.top-q.bottom):Math.max(0,q.left-r.right,r.left-q.right),desv=dx?Math.abs(y):Math.abs(x);
    if(f<=4||(dx&&lado>0))return;var v=f+lado*3+desv*.6;if(v<mv){mv=v;m=b}});
  if(m){m.focus();if(m.scrollIntoView)m.scrollIntoView({block:'nearest'})}})}
function acordado(){var w;function p(){if(navigator.wakeLock&&!document.hidden)navigator.wakeLock.request('screen').then(function(x){w=x},function(){})}p();document.addEventListener('visibilitychange',p)}

/* ---------- som gerado no navegador ----------
   trilha.mel: colcheias (0 = pausa). ac: um acorde por compasso. b/c/h: bumbo, caixa e chimbal em 16 passos. */
function Som(){var ax,mestre,rel,passo=0,prox=0,ruido,tri=null,vol=.35;
  function hz(m){return 440*Math.pow(2,(m-69)/12)}
  function liga(){if(!ax){var A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ax=new A();mestre=ax.createGain();mestre.gain.value=vol;mestre.connect(ax.destination);ruido=ax.createBuffer(1,ax.sampleRate*.2,ax.sampleRate);var d=ruido.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ax.state==='suspended')ax.resume();return true}
  function nota(m,t,dur,tipo,v){var sino=tipo==='sino';(sino?[[1,1],[2.76,.35]]:[[1,1]]).forEach(function(p){var o=ax.createOscillator(),g=ax.createGain(),D=sino?dur*2:dur;o.type=sino?'sine':tipo;o.frequency.value=hz(m)*p[0];g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*p[1],t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+D);o.connect(g);g.connect(mestre);o.start(t);o.stop(t+D+.02)})}
  function bate(t,v,f,dur){var s=ax.createBufferSource(),q=ax.createBiquadFilter(),g=ax.createGain();s.buffer=ruido;q.type='highpass';q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);s.connect(q);q.connect(g);g.connect(mestre);s.start(t);s.stop(t+dur)}
  function bumbo(t){var o=ax.createOscillator(),g=ax.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);g.connect(mestre);o.start(t);o.stop(t+.22)}
  var VL={triangle:.2,sawtooth:.07,square:.06,sine:.22,sino:.16};
  function toca(){var t=tri,s16=60/t.bpm/4;if(prox<ax.currentTime-.5)prox=ax.currentTime+.05;
    while(prox<ax.currentTime+.2){var s=passo%16,a=t.ac[Math.floor(passo/16)%t.ac.length];
      if(s%2===0){var m=t.mel[(passo/2)%t.mel.length];if(m)nota(m,prox,s16*3,t.ld,VL[t.ld]);if(t.arp)nota(a[(s/2)%a.length]+12,prox,s16*1.6,'square',.03)}
      if(s===0||s===8)nota(a[0]-24+(s===8?7:0),prox,s16*6,'triangle',.3);
      if(!t.arp&&(s===4||s===12||s===7))a.forEach(function(m){nota(m,prox,s16*2.4,'triangle',.05)});
      if(t.b.charAt(s)==='x')bumbo(prox);if(t.c.charAt(s)==='x')bate(prox,.13,1500,.11);if(t.h.charAt(s)==='x')bate(prox,s%4?.035:.06,7500,.05);prox+=s16;passo++}}
  return{liga:liga,pronto:function(){return !!ax&&ax.state==='running'},tocando:function(){return !!rel},
    trilha:function(t){if(tri!==t){tri=t;passo=0}},
    tocar:function(v){if(v&&!liga())return;if(v&&!rel){prox=ax.currentTime+.05;rel=setInterval(toca,30)}if(!v&&rel){clearInterval(rel);rel=0}},
    volume:function(v){vol=v;if(mestre)mestre.gain.value=v},
    plim:function(){if(ax){var t=ax.currentTime;[84,88,91,96].forEach(function(m,i){nota(m,t+i*.08,.4,'triangle',.22)})}},
    tique:function(){if(ax)nota(88,ax.currentTime,.08,'square',.08)},
    fanfarra:function(){if(!liga())return;var t=ax.currentTime+.05;[[67,0],[67,.14],[67,.28],[72,.42],[76,.7],[79,.98],[84,1.26]].forEach(function(p){var f=p[0]===84?1.4:.35;nota(p[0],t+p[1],f,'sawtooth',.12);nota(p[0]-12,t+p[1],f,'triangle',.2)});for(var i=0;i<14;i++)bate(t+1.26+i*.06,.1,3000,.09)}}}
/* Adedonha: "Letra M: diga uma fruta" aparece com a letra em destaque. Recebe o texto já escapado */
function letra(h){return h.replace(/^Letra ([A-Z]): (.)/,function(_,l,c){return'<span class="letra" style="display:block;font-size:2.4em;line-height:1.05;color:#f2c55c"><small style="font-size:.3em;font-weight:600">Letra </small>'+l+'</span>'+c.toUpperCase()})}
return{letra:letra,codigo:codigo,limpa:limpa,novoId:novoId,entrar:entrar,qr:qr,qrSvg:qrSvg,avatar:avatar,setas:setas,TV:TV,acordado:acordado,Som:Som}
})();
