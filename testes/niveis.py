"""Testa o modo "Um participante de cada vez", com nível por participante e pontos iguais. Usa o servidor simulado de testar.py."""
import collections, os
__file__ = os.path.abspath(__file__)
exec(open(os.path.join(os.path.dirname(__file__), 'testar.py'), encoding='utf8').read().split('with sync_playwright()')[0])

with sync_playwright() as p:
    nav = p.chromium.launch(channel=os.environ.get('CANAL') or None); c1 = Correio(); erros = []
    foto = lambda g, n: FOTOS and g.screenshot(path=f'{FOTOS}/{n}.png')
    def nova(end, w, h):
        cx = nav.new_context(viewport={'width': w, 'height': h}, service_workers='block')
        for u in ('**/broker.emqx.io:8084/**', '**/broker.hivemq.com:8884/**'): cx.route_web_socket(u, c1.abre)
        g = cx.new_page(); g.on('pageerror', lambda e: erros.append(end + ': ' + str(e))); g.goto(URL + end); return g
    est = lambda g: json.loads(g.evaluate("localStorage.getItem('dinamicaPerguntas')"))
    num = lambda g, i, v: (g.fill('#' + i, str(v)), g.press('#' + i, 'Tab'))

    # Configuração pelo botão de equilibrar
    pg = nova('', 1280, 800); assert pg.is_hidden('#nvT') and pg.is_hidden('#verV') == ("VIDEO=''" in open(os.path.join(RAIZ, 'index.html'), encoding='utf8').read())
    pg.click('.ajuda summary'); pg.click('#equi'); c = est(pg)['cfg']; assert c['turno'] and c['iguais'] and c['meta'] == 8, c
    pg.select_option('[data-v="0"]', '1'); pg.select_option('[data-v="1"]', '2'); assert est(pg)['cfg']['niv'] == [1, 2, 4]
    pg.eval_on_selector('#times', "e=>e.scrollIntoView({block:'center',behavior:'instant'})"); foto(pg, 'n1-config'); assert pg.is_hidden('#pt1') and '13 perguntas para cada um' in pg.text_content('#resumo')
    pg.click('#comecar'); j = est(pg)['jogo']; n = collections.defaultdict(list)
    for x in j['qs']: n[x['dono']].append(x['n'])
    assert [len(n[i]) for i in range(3)] == [13] * 3 and max(n[0]) == 1 and set(n[1]) == {1, 2} and set(n[2]) == {1, 2, 3, 4} and j['pt'][1:] == [1] * 4, n
    assert len({x['q'] for x in j['qs']}) == 39
    # A vez roda, e só os números do participante da vez abrem
    foto(pg, 'n2-painel'); assert 'Vez de Família 1' in pg.text_content('#count') and pg.locator('#grid button:not([disabled])').count() == 13
    pg.click('#grid button:not([disabled])'); assert pg.text_content('#dq') == 'Vez de Família 1' and pg.locator('#pts button').count() == 1; foto(pg, 'n3-pergunta')
    pg.click('#pts button'); pg.click('#back'); assert 'Vez de Família 2' in pg.text_content('#count') and est(pg)['jogo']['p'] == [1, 0, 0]
    pg.click('#undo'); pg.click('#undo'); assert 'Vez de Família 1' in pg.text_content('#count'), 'desfazer devolve a vez'
    for k in range(6): pg.click('#sort' if k == 0 else '#next'); assert pg.text_content('#dq') == f'Vez de Família {k % 3 + 1}'
    # Quem bate a meta primeiro espera a rodada terminar
    pg.evaluate("()=>{const s=JSON.parse(localStorage.dinamicaPerguntas);s.jogo.p=[7,7,0];localStorage.dinamicaPerguntas=JSON.stringify(s)}"); pg.reload()
    pg.click('#next'); pg.click('#pts button'); assert pg.is_hidden('#venc') and 'terminar a rodada' in pg.text_content('#info')
    pg.click('#next'); pg.click('#pts button'); assert pg.is_hidden('#venc'); pg.click('#next'); assert 'Vez de Família 3' == pg.text_content('#dq')
    pg.click('#next'); pg.wait_for_selector('#venc.on'); assert 'Empate' in pg.text_content('#vT') and 'Família 1 e Família 2' == pg.text_content('#vN')
    pg.click('#vVolta'); pg.click('#sort'); assert pg.is_visible('#perg'), 'dá para continuar depois do ranking'
    # Todos com a mesma quantidade quando falta pergunta, e aviso quando não há nenhuma do nível
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.check('#uV', force=True); pg.click('#tNada'); pg.check('#temas input[value="Atualidades"]'); num(pg, 'total', 30)
    assert 'Marque mais temas' in pg.text_content('#avN')
    # Jogo até o fim, sem chegar à meta: vence quem tem mais
    pg.click('#tTodos'); num(pg, 'total', 6); num(pg, 'meta', 50); pg.click('#comecar'); pg.is_visible('#dS') and pg.click('#dS')
    for k in range(6):
        pg.click('#sort' if k == 0 else '#next')
        if k % 3 == 2: pg.click('#pts button')
    pg.click('#next'); assert pg.text_content('#vN') == 'Família 3' and pg.text_content('#vT') == 'Vencedores'

    # Passar o celular: só o da vez responde
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.check('input[name=modo][value=passa]', force=True); pg.check('#uV', force=True); pg.check('#iS', force=True)
    pg.click('#tNada'); pg.check('#temas input[value="Casais"]'); num(pg, 'total', 6); num(pg, 'meta', 2); pg.click('#comecar'); pg.click('#sort')
    assert 'Vez de Família 1' in pg.text_content('#vez'); pg.click('#vez button'); x = est(pg)['jogo']; q = x['qs'][x['aberta'] - 1]; pg.click(f"#alt li:nth-child({q['ord'].index(q.get('c') or q['a']) + 1}) button")
    assert est(pg)['jogo']['p'] == [1, 0, 0] and 'Acertou: Família 1' == pg.text_content('#info')

    # TV e celulares
    tv = nova('tv.html', 1280, 720); cod = tv.text_content('.cod'); pg = nova('#tv=' + cod, 390, 800); pg.wait_for_function("/TV conectada/.test(salaC.textContent)", timeout=15000)
    pg.check('#tP'); pg.check('#uV', force=True); pg.check('#iS', force=True); pg.click('#tNada'); pg.check('#temas input[value="Casais"]'); num(pg, 'total', 6)
    cel = [nova('jogar.html#' + cod, 390, 760) for _ in range(3)]
    for g, ap in zip(cel, ('Duda', 'Beto', 'Vovó')): g.fill('#ap', ap); g.click('[data-a=entrar]'); g.wait_for_selector('text=Você entrou!')
    pg.select_option('[data-v="0"]', '1'); foto(pg, 'n4-celular-config'); assert pg.evaluate('cfg.scrollWidth<=390'); pg.click('#comecar'); tv.wait_for_selector('text=Vez de Duda'); cel[0].wait_for_selector('text=Agora é a sua vez'); foto(tv, 'n5-tv-painel')
    assert tv.locator('#gr button:not([disabled])').count() == 2; tv.click('[data-c=sortear]')
    cel[0].wait_for_selector('text=Sua vez!'); cel[1].wait_for_selector('text=Vez de Duda'); assert not cel[1].query_selector('.rs'); foto(tv, 'n6-tv-pergunta'); foto(cel[1], 'n7-espera'); foto(cel[0], 'n8-vez')
    x = est(pg)['jogo']; q = x['qs'][x['aberta'] - 1]; assert q['dono'] == 0 and q['n'] == 1; cel[0].click(f"[data-o=\"{q['ord'].index(q.get('c') or q['a'])}\"]")
    cel[0].wait_for_selector('text=Você acertou!'); cel[1].wait_for_selector('text=Resposta:'); assert 'tempo acabou' not in cel[1].inner_text('body') and est(pg)['jogo']['p'] == [1, 0, 0]
    tv.click('[data-c=sortear]'); cel[1].wait_for_selector('text=Sua vez!'); tv.wait_for_selector('text=Vez de Beto')
    assert not erros, erros
    print('Níveis: tudo certo.')
