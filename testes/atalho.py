"""Testa o convite para criar o atalho em iPhone, Android, computador e dentro de outro aplicativo."""
import os
__file__ = os.path.abspath(__file__)
exec(open(os.path.join(os.path.dirname(__file__), 'testar.py'), encoding='utf8').read().split('with sync_playwright()')[0])
IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
PROMPT = "r=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.pediu=1;return Promise.resolve()};e.userChoice=Promise.resolve({outcome:r});dispatchEvent(e)}"
with sync_playwright() as p:
    nav = p.chromium.launch(channel=os.environ.get('CANAL') or None); erros = []
    def abre(ua, end=''):
        cx = nav.new_context(viewport={'width': 390, 'height': 844}, user_agent=ua, service_workers='block'); g = cx.new_page(); g.on('pageerror', lambda e: erros.append(str(e))); g.goto(URL + end); return g
    g = abre(IPH); g.wait_for_selector('#ata'); FOTOS and (g.wait_for_timeout(300), g.screenshot(path=f'{FOTOS}/a1-convite.png')); g.click('#ataS'); assert 'Adicionar à Tela de Início' in g.inner_text('#ataP') and g.is_hidden('#ataI'); FOTOS and g.screenshot(path=f'{FOTOS}/a2-iphone.png')
    g.click('#ataF'); g.click('#ataN'); assert g.is_hidden('#ata') and g.is_visible('#ataB'); g.reload(); g.wait_for_selector('#ataB'); assert g.is_hidden('#ata'), 'respeita o Agora não'
    g = abre(IPH + ' Instagram 300.0'); g.click('#ataS'); assert 'Abrir no navegador' in g.inner_text('#ataP')
    g = abre(AND); g.click('#ataS'); assert 'Adicionar à tela inicial' in g.inner_text('#ataP'); g.evaluate(PROMPT, 'dismissed'); assert g.is_visible('#ataI')
    g.click('#ataI'); g.wait_for_function('window.pediu===1'); g.wait_for_timeout(100); assert g.is_visible('#ata') and g.is_hidden('#ataD'), 'recusou: o convite continua'
    g.evaluate(PROMPT, 'accepted'); g.click('#ataS'); g.wait_for_selector('#ata', state='hidden'); assert g.is_hidden('#ataB') and g.is_hidden('#ataD'); g.reload(); g.wait_for_timeout(200); assert g.is_hidden('#ata') and g.is_hidden('#ataB'), 'instalado: não pede mais'
    g = abre(AND, '#atalho'); g.wait_for_selector('#ataD.on'); assert '#' not in g.url
    g = abre('Mozilla/5.0 (Linux; Tizen 6.0; SMART-TV) Chrome/90'); g.wait_for_timeout(200); assert g.is_hidden('#ata') and g.is_hidden('#ataB'), 'na TV não aparece'
    assert not erros, erros; print('Atalho: tudo certo.')
