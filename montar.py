"""Copia sala.js, dados.js, exportar.js e perguntas.txt para dentro do index.html, que assim funciona sozinho num arquivo só.
Rode depois de mudar um desses arquivos: python montar.py"""
import os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ler = lambda f: open(f, encoding='utf8').read()
s = ler('index.html')
def troca(ini, fim, novo):
    global s
    i = s.index(ini) + len(ini); s = s[:i] + novo + s[s.index(fim, i):]
troca('/* sala.js: copiado por montar.py */\n', '</script>', ler('sala.js'))
troca('/* dados.js: copiado por montar.py */\n', '</script>', ler('dados.js'))
troca('/* exportar.js: copiado por montar.py */\n', '</script>', ler('exportar.js'))
troca('const BASE=String.raw`\n', '`.trim()', ler('perguntas.txt'))
open('index.html', 'w', encoding='utf8', newline='\n').write(s)
print('index.html atualizado.')
