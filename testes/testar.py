"""Joga partidas completas num navegador de verdade: painel, celular passado de mão em mão, e TV com celulares.
As fontes online e o servidor de mensagens são simulados aqui mesmo."""
import functools, http.server, json, os, sys, tempfile, threading, urllib.parse
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTOS = sys.argv[1] if len(sys.argv) > 1 else None

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quieto, directory=RAIZ))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'

def otdb(rota):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(rota.request.url).query)
    d, n = q['difficulty'][0], int(q['amount'][0])
    rota.fulfill(json={'response_code': 0, 'results': [
        {'type': 'multiple', 'difficulty': d, 'category': 'x', 'question': f'Question%20{d}%20{i}%3F',
         'correct_answer': f'Right%20{i}', 'incorrect_answers': ['Bad%20A', 'Bad%20B', 'Bad%20C']} for i in range(n)]})

def traduz(rota):
    t = urllib.parse.parse_qs(urllib.parse.urlparse(rota.request.url).query)['q'][0]
    rota.fulfill(json={'responseStatus': 200, 'responseData': {'translatedText': t.replace('Question', 'Pergunta').replace('Right', 'Certa')}})

PLANILHA = '"pergunta","resposta","nivel","tema"\n"Quem faz o melhor bolo, na família?","A tia","fácil","Nossa família"\n"Qual cerveja?","X","2","Nossa família"\n'

class Correio:
    """Servidor MQTT mínimo, com mensagens guardadas, para simular a sala."""
    def __init__(s): s.guardadas, s.lig, s.fora = {}, [], False
    def abre(s, ws):
        c = {'ws': ws, 'tops': set()}; s.lig.append(c)
        ws.on_message(lambda m: s.recebe(c, m))
    def recebe(s, c, b):
        if s.fora: return
        tipo, i, n, m = b[0] >> 4, 1, 0, 1
        while True:
            n += (b[i] & 127) * m; m *= 128; i += 1
            if not b[i - 1] & 128: break
        corpo = b[i:i + n]
        if tipo == 1: c['ws'].send(b'\x20\x02\x00\x00')
        elif tipo == 8:
            k = 2
            while k < len(corpo):
                l = corpo[k] * 256 + corpo[k + 1]; t = corpo[k + 2:k + 2 + l]; k += 3 + l; c['tops'].add(t)
                if t in s.guardadas: c['ws'].send(s.guardadas[t])
            c['ws'].send(b'\x90\x03\x00\x01\x00')
        elif tipo == 3:
            l = corpo[0] * 256 + corpo[1]; t = corpo[2:2 + l]
            if b[0] & 1:
                if len(corpo) > 2 + l: s.guardadas[t] = b
                else: s.guardadas.pop(t, None)
            for o in list(s.lig):
                if t in o['tops']:
                    try: o['ws'].send(b)
                    except Exception: s.lig.remove(o)
        elif tipo == 12: c['ws'].send(b'\xd0\x00')

with sync_playwright() as p:
    nav = p.chromium.launch(channel=os.environ.get('CANAL') or None)
    ctx = nav.new_context(viewport={'width': 1280, 'height': 720}, service_workers='block')
    ctx.route('**/fonts.g*/**', lambda r: r.abort())
    ctx.route('**/opentdb.com/**', otdb)
    ctx.route('**/api.mymemory.translated.net/**', traduz)
    ctx.route('**/docs.google.com/**', lambda r: r.fulfill(body=PLANILHA, content_type='text/csv'))
    pg = ctx.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    foto = lambda n: FOTOS and pg.screenshot(path=f'{FOTOS}/{n}.png')
    est = lambda: json.loads(pg.evaluate("localStorage.getItem('dinamicaPerguntas')"))
    num = lambda i, v: (pg.fill('#' + i, str(v)), pg.press('#' + i, 'Tab'))
    sem_adedonha = lambda: [c.uncheck() for c in pg.query_selector_all('#temas input[value^=Adedonha]') if c.is_checked()]  # só perguntas com alternativas
    pg.goto(URL)

    # Configuração
    pg.fill('#nome', 'Dinâmica de Casais'); pg.fill('#premio', 'Jantar a dois')
    num('total', 10); assert sum(est()['cfg']['q']) == 10, 'total redistribui'
    for n, v in zip('1234', (3, 3, 2, 2)): num('q' + n, v)
    num('meta', 6); foto('1-config')
    pg.evaluate("document.querySelector('#niv').scrollIntoView()"); foto('2-config')
    pg.evaluate("document.querySelector('#original').scrollIntoView({behavior:'instant'})"); foto('3-config'); pg.evaluate("cfg.scrollTo({top:0,behavior:'instant'})"); foto('0-config')

    # Restrição de contexto
    antes = int(pg.text_content('#t1').split()[0]); pg.fill('#nao', 'Jesus, Brasil')
    assert int(pg.text_content('#t1').split()[0]) < antes, 'palavras proibidas filtram'
    pg.fill('#nao', ''); pg.fill('#so', 'Bíblia'); assert int(pg.text_content('#t1').split()[0]) < antes; pg.fill('#so', '')

    # Pergunta manual, lote e aba de temas
    pg.click('#abaP'); pg.fill('#nT', 'Nossa história'); pg.fill('#nQ', 'Onde nos conhecemos?'); pg.fill('#nA', 'Na <b>festa</b>'); pg.fill('#nO', 'Na escola / No trabalho'); pg.click('#nS')
    pg.fill('#lote', 'Qual é o meu doce preferido?; Brigadeiro; muito difícil; Nossa história'); pg.click('#impT')
    assert [x['n'] for x in est()['minhas']] == [1, 4], est()['minhas']; foto('4-perguntas')

    # Mudar o banco oficial só neste aparelho, exportar e voltar ao oficial
    pg.select_option('#bF', 'b'); pg.fill('#bQ', 'Qual é a capital do Brasil?'); pg.click('#bL [data-e]'); pg.fill('#nA', 'Brasília, no Distrito Federal'); pg.click('#nS')
    pg.fill('#bQ', 'Quantos lados tem um triângulo'); pg.select_option('#bF', 'b'); pg.click('#bL [data-t]')
    assert len(est()['minhas']) == 3 and len(est()['tiradas']) == 1; pg.fill('#bQ', '')
    for bot, sel, arq in (('#xP', 't', 'todas.pdf'), ('#xE', 't', 'todas.xlsx'), ('#xP', 'p', 'minhas.pdf')):
        pg.select_option('#xQ', sel); sel == 'p' and (pg.select_option('#xC', '1'), pg.select_option('#xR', 'junto'))
        with pg.expect_download() as d: pg.click(bot)
        FOTOS and d.value.save_as(f'{FOTOS}/{arq}'); print(pg.text_content('#xS'))
    # cópia das minhas: salvar aqui e abrir num aparelho novo, com a oficial editada sem mudar o enunciado
    with pg.expect_download() as d: pg.click('#expB')
    arq = os.path.join(tempfile.mkdtemp(), 'minhas-perguntas.json'); d.value.save_as(arq); assert 'salvas' in pg.inner_text('#cS')
    cx2 = nav.new_context(viewport={'width': 390, 'height': 800}); g2 = cx2.new_page(); g2.goto(URL); g2.click('text=Temas e perguntas')
    g2.click('#expB'); assert 'ainda não' in g2.inner_text('#cS')
    with g2.expect_file_chooser() as fc: g2.click('#impB')
    fc.value.set_files(arq); g2.wait_for_function("document.querySelector('#cS').textContent.includes('3 perguntas importadas')")
    st2 = json.loads(g2.evaluate("localStorage.getItem('dinamicaPerguntas')")); assert len(st2['minhas']) == 3, st2['minhas']
    g2.fill('#bQ', 'Qual é a capital do Brasil?'); g2.select_option('#bF', 'p'); assert 'no Distrito Federal' in g2.inner_text('#bL'); g2.fill('#bQ', '')
    FOTOS and (g2.eval_on_selector('.copia', "e=>e.scrollIntoView({block:'start'})"), g2.wait_for_timeout(500), g2.screenshot(path=f'{FOTOS}/4c-copia.png')); cx2.close()
    pg.eval_on_selector('.copia', "e=>e.scrollIntoView({block:'center'})"); pg.wait_for_timeout(500); foto('4d-copia')
    foto('4b-exportar'); pg.click('#bRb'); pg.click('#dS'); assert len(est()['minhas']) == 2 and est()['tiradas'] == []

    # Fontes online
    pg.click('#abaJ')
    pg.check('input[name=fonte][value=c]'); pg.click('#buscar'); pg.wait_for_function("/novidade|nova/.test(onSt.textContent)"); print('comunidade:', pg.text_content('#onSt'))
    pg.check('input[name=fonte][value=o]'); pg.click('#buscar'); pg.wait_for_function("/novas para/.test(onSt.textContent)", timeout=40000); print('open trivia:', pg.text_content('#onSt'))
    on = est()['on']; assert sorted(x['n'] for x in on) == [1, 1, 1, 2, 2, 2, 3, 3, 4, 4] and on[0]['q'].startswith('Pergunta') and len(on[0]['o']) == 3
    pg.check('input[name=fonte][value=l]'); pg.fill('#link', 'https://docs.google.com/spreadsheets/d/abc/edit#gid=0'); pg.click('#buscar'); pg.wait_for_function("/1 pergunta nova/.test(onSt.textContent)"); print('link:', pg.text_content('#onSt'))

    # Partida, com um tema só, até alguém vencer
    pg.click('#tNada'); pg.check('#temas input[value="Casais"]'); pg.click('#comecar')
    j = est()['jogo']; assert len(j['qs']) == 10 and {x['t'] for x in j['qs']} == {'Casais'} and [x['n'] for x in j['qs']] == [1, 1, 1, 2, 2, 2, 3, 3, 4, 4]
    foto('5-painel'); pg.click('#grid button:nth-child(9)'); foto('6-pergunta'); assert pg.is_hidden('#alt')
    pg.click('#pts button:nth-child(2)'); pg.click('#back'); pg.click('#undo'); assert est()['jogo']['p'] == [0, 0, 0], 'desfazer'
    pg.click('#grid button:nth-child(4)'); pg.click('#pts button:nth-child(1)'); assert pg.is_disabled('#pts button:nth-child(1)')
    pg.click('#next'); pg.click('#back'); pg.click('#grid button:not(.used):not(.hl) >> nth=-1'); n = pg.text_content('#bigN'); pg.click('#pts button:nth-child(2)')
    if not pg.is_visible('#venc'):
        pg.click('#back')
        while not pg.is_visible('#venc'): pg.click('[data-a="1"]')
    pg.wait_for_timeout(900); assert pg.text_content('#vN') == 'Família 2' and 'Jantar' in pg.text_content('#vP') and pg.text_content('#vT') == 'Vencedores'; foto('7-vencedor')
    pg.reload(); assert pg.is_visible('#jogo'), 'partida continua ao recarregar'

    # Trilhas e celular
    for t in ('forro', 'samba', 'natal', 'show', 'calma', 'arcade'):
        pg.evaluate("t=>{const s=JSON.parse(localStorage.dinamicaPerguntas);s.cfg.tri=t;s.jogo.aberta=1;localStorage.dinamicaPerguntas=JSON.stringify(s)}", t); pg.reload(); pg.wait_for_timeout(250); foto('t-' + t); pg.click('#back'); pg.click('#mus'); pg.wait_for_timeout(250)
    pg.set_viewport_size({'width': 390, 'height': 800}); foto('8-celular'); pg.click('#conf'); foto('9-celular'); assert pg.evaluate('cfg.scrollWidth<=390')

    # Partida da primeira versão do painel
    pg.evaluate("localStorage.clear();localStorage.dinamica85='[3,40]';localStorage.placar3=JSON.stringify([{n:'Silva',p:4},{n:'Souza',p:2}])"); pg.reload()
    assert pg.text_content('#count') == '2 de 85, faltam 83' and 'Silva' in pg.text_content('#score')

    # Passar o celular
    pg.set_viewport_size({'width': 390, 'height': 800}); pg.evaluate("localStorage.clear()"); pg.reload(); foto('10-modos')
    pg.check('input[name=modo][value=passa]', force=True); sem_adedonha(); num('total', 4); num('meta', 1); pg.click('#comecar'); pg.click('#grid button:nth-child(1)')
    assert pg.is_hidden('#alt') and 'Começa com Família 1' in pg.text_content('#vez'); foto('11-passa')
    certa = lambda: (lambda x: x['ord'].index(x.get('c') or x['a']))(est()['jogo']['qs'][est()['jogo']['aberta'] - 1])
    for k in range(3):
        pg.click('#vez button'); o = certa() if k == 1 else (certa() + 1) % 4
        if k == 0: foto('12-passa')
        pg.click(f'#alt li:nth-child({o + 1}) button')
    assert est()['jogo']['p'] == [0, 1, 0] and 'Acertou: Família 2' == pg.text_content('#info'), est()['jogo']['p']; foto('13-passa')
    pg.wait_for_selector('#venc.on', timeout=6000); assert pg.text_content('#vN') == 'Família 2'

    # TV com QR Code e três celulares, com um dos dois servidores fora do ar
    c1, c2 = Correio(), Correio(); c2.fora = True
    ctx.route_web_socket('**/broker.emqx.io:8084/**', c1.abre); ctx.route_web_socket('**/broker.hivemq.com:8884/**', c2.abre)
    def nova(end, w, h):
        cx = nav.new_context(viewport={'width': w, 'height': h}, service_workers='block'); cx.route('**/fonts.g*/**', lambda r: r.abort())
        cx.route_web_socket('**/broker.emqx.io:8084/**', c1.abre); cx.route_web_socket('**/broker.hivemq.com:8884/**', c2.abre)
        g = cx.new_page(); g.on('pageerror', lambda e: erros.append(end + ': ' + str(e))); g.goto(URL + end); return g
    tv = nova('tv.html', 1280, 720); cod = tv.text_content('.cod'); fT = lambda n: FOTOS and tv.screenshot(path=f'{FOTOS}/{n}.png'); tv.wait_for_timeout(400); fT('20-tv')
    pg.evaluate("localStorage.clear()"); pg.goto(URL + '#tv=' + cod)
    pg.wait_for_function("/TV conectada/.test(salaC.textContent)", timeout=15000); foto('21-anfitriao')
    pg.check('#tP'); sem_adedonha(); num('total', 6); num('meta', 3)
    cel = [nova('jogar.html#' + cod if k else 'jogar.html', 390, 760) for k in range(3)]
    cel[0].fill('#cod', cod.lower()); cel[0].click('[data-a=cod]')
    for g, n in zip(cel, ('Ana', 'Beto', 'Vovó')):
        g.fill('#ap', n); g.click('[data-v="%d"]' % (len(n) * 2)); n == 'Ana' and FOTOS and g.screenshot(path=f'{FOTOS}/22-entrar.png'); g.click('[data-a=entrar]'); g.wait_for_selector('text=Você entrou!')
    tv.wait_for_selector('text=Vovó'); fT('23-sala'); assert est()['cfg']['times'] == ['Ana', 'Beto', 'Vovó'], est()['cfg']['times']
    # Dali em diante, só com o controle remoto da TV
    tv.wait_for_function("document.activeElement.dataset.c==='comecar'"); tv.keyboard.press('Enter'); tv.wait_for_selector('#gr button'); fT('24-painel')
    tv.keyboard.press('ArrowDown'); tv.keyboard.press('ArrowDown'); tv.wait_for_function("document.activeElement.dataset.c==='abrir'"); tv.keyboard.press('ArrowRight'); tv.keyboard.press('ArrowLeft'); assert tv.evaluate("document.activeElement.dataset.n") == '5'; tv.keyboard.press('Enter')
    for g in cel: g.wait_for_selector('.rs button')
    tv.wait_for_selector('.al'); assert est()['jogo']['aberta'] > 0; fT('25-pergunta'); FOTOS and cel[1].screenshot(path=f'{FOTOS}/26-responder.png')
    o = certa(); cel[0].click(f'[data-o="{o}"]'); tv.wait_for_selector('text=1 de 3 responderam')
    # Celular recarregado no meio da pergunta não responde de novo
    cel[0].reload(); cel[0].wait_for_selector('text=Resposta enviada'); cel[1].click(f'[data-o="{(o + 1) % 4}"]'); cel[2].click(f'[data-o="{o}"]')
    cel[0].wait_for_selector('text=Você acertou!'); cel[1].wait_for_selector('text=Não foi dessa vez'); tv.wait_for_selector('.al .s'); fT('27-resposta')
    v = est()['jogo']; ponto = v['pt'][v['qs'][v['aberta'] - 1]['n']]; assert v['p'] == [ponto, 0, ponto], v['p']
    # Cai o primeiro servidor e volta o segundo: o jogo continua
    c2.fora = False; c1.fora = True
    for l in list(c1.lig): l['ws'].close(code=1001, reason='')
    for _ in range(12):
        if tv.query_selector('.pd'): break
        if pg.is_visible('#perg') and not est()['jogo'].get('rev'):
            cel[2].wait_for_selector('.rs button:not([disabled])', timeout=40000); cel[2].click(f'[data-o="{certa()}"]')
            for g in cel[:2]: g.click(f'[data-o="{(certa() + 1) % 4}"]')
            tv.wait_for_selector('.al .s', timeout=15000); tv.wait_for_timeout(3700)
        elif pg.is_visible('#perg'): pg.click('#next')
        tv.wait_for_timeout(700)
    tv.wait_for_selector('.pd', timeout=15000); assert 'Vovó' in tv.text_content('#t'); tv.wait_for_timeout(500); fT('28-vencedor'); cel[2].wait_for_selector('text=1º lugar'); FOTOS and cel[2].screenshot(path=f'{FOTOS}/29-fim.png')

    # Pergunta sem alternativas: quem aperta primeiro responde
    pg.click('#vConf'); pg.click('#abaP'); pg.fill('#nT', 'Nossa família'); pg.fill('#nQ', 'Como a vovó conheceu o vovô?'); pg.fill('#nA', 'No baile'); pg.click('#nS'); pg.click('#abaJ'); pg.click('#tNada'); pg.check('#temas input[value="Nossa família"]')
    num('total', 1); pg.click('#comecar'); pg.is_visible('#dS') and pg.click('#dS'); pg.click('#grid button'); cel[1].click('[data-b]'); cel[1].wait_for_selector('text=Você foi o primeiro!'); cel[0].click('[data-b]'); cel[0].wait_for_selector('text=Você é o 2º')
    tv.wait_for_selector('text=Apertou primeiro: Beto'); fT('30-apertou'); tv.click('text=Acertou: Beto'); tv.wait_for_timeout(400); assert est()['jogo']['p'][1] == 1
    pg.click('#showA'); tv.wait_for_selector('text=No baile')
    pg.click('#next') ; pg.click('#vConf'); pg.click('[data-fecha]'); pg.click('#dS'); tv.wait_for_selector('text=Aponte a câmera'); fT('31-tv'); cel[0].wait_for_selector('text=A sala foi encerrada')

    # Adedonha espelhando a tela, sem celulares: letra grande, relógio correndo e alguém marca o ponto
    pg.evaluate("localStorage.clear()"); pg.goto(URL + '?a'); pg.click('#tNada'); pg.check('#temas input[value="Adedonha: frutas"]')
    for n, v in zip('1234', (2, 0, 0, 0)): num('q' + n, v)
    num('tempo', 2); pg.click('#comecar'); pg.click('#grid button:nth-child(1)')
    x = est()['jogo']['qs'][0]; assert 'o' not in x and pg.is_visible('#tmp') and x['q'][6] in pg.text_content('#q .letra'), x; foto('32-adedonha')
    pg.wait_for_function("info.textContent==='Tempo esgotado'", timeout=6000); assert pg.is_hidden('#tmp'); pg.click('#showA'); assert 'Vale qualquer' in pg.text_content('#ans')
    pg.click('#next'); pg.click('#pts button:nth-child(2)'); assert pg.is_hidden('#tmp') and est()['jogo']['p'] == [0, 1, 0], 'marcar para o relógio'
    pg.evaluate("localStorage.clear()"); pg.goto(URL + '?b'); pg.check('input[name=modo][value=passa]', force=True); pg.click('#tNada'); pg.check('#temas input[value="Adedonha: animais"]'); num('total', 1); num('q1', 1); num('q2', 0); num('tempo', 1); pg.click('#comecar'); pg.click('#grid button')
    pg.wait_for_function("info.textContent==='Tempo esgotado'", timeout=5000); pg.click('#pts button:nth-child(1)'); assert est()['jogo']['p'][0] == 1

    # As cópias dentro do index.html estão em dia
    ler = lambda f: open(os.path.join(RAIZ, f), encoding='utf8').read()
    assert ler('sala.js') in ler('index.html') and ler('exportar.js') in ler('index.html') and ler('perguntas.txt') in ler('index.html'), 'rode montar.py'
    assert not erros, erros
    print('Tudo certo.')
