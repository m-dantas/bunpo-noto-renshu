"""Ferramentas do conteúdo de shadowing (o conteúdo em si NÃO fica no repositório).

A pasta de dados (privada, fora do git) tem:
  pages/b024.png ...   páginas do livro, pelo número impresso
  src/u2s01.txt ...    transcrição no formato compacto (vira json com o comando build)
  json/u1s01.json ...  uma section por arquivo (formato no README desta pasta)
  review/              páginas locais de conferência (geradas)

Uso:
  python scripts/shadowing/shadowing.py render <livro.pdf> <dados> 24 25
  python scripts/shadowing/shadowing.py build  <dados> [u2s01 ...]
  python scripts/shadowing/shadowing.py check  <dados>
  python scripts/shadowing/shadowing.py sync   <dados> <pasta_mp3> [u1s01 ...]
  python scripts/shadowing/shadowing.py review <dados> <pasta_mp3> [u1s01 ...]
  python scripts/shadowing/shadowing.py setup  <dados>
  python scripts/shadowing/shadowing.py upload <dados> <pasta_mp3> [u1s01 ...]

setup/upload leem SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY de <dados>/.env (segredo, fora do git).
No bucket: index.json (lista das sections), guide.json (como usar), json/u1s01.json, json/notes-u1.json, audio/01.mp3.
"""
import html
import json
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

PDF_OFFSET = 2  # página impressa 24 = índice 22 do PDF
RUBY = re.compile(r'([一-鿿々ヶ0-9０-９A-Za-zＡ-Ｚ\-]+)《([^》]+)》')  # o livro também dá leitura a números, ヶ e letras (M《エム》, Wi-Fi《ワイファイ》)
KANJI = re.compile(r'[一-鿿々]')
NOTE = re.compile(r'\[(\d+)\]')


def sections(data, names):
    files = sorted((data / 'json').glob('u*s*.json'))
    if names:
        files = [f for f in files if f.stem in names]
    return files


def load(f):
    return json.loads(f.read_text(encoding='utf-8'))


def save(f, sec):
    f.write_text(json.dumps(sec, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def mp3(audio, sec):
    return Path(audio) / f"Unit{sec['unit']}" / f"{sec['track']:02}.mp3"


# ---------- render ----------
def render(pdf, data, *pages):
    import pymupdf
    doc = pymupdf.open(pdf)
    out = Path(data) / 'pages'
    out.mkdir(parents=True, exist_ok=True)
    for p in map(int, pages):
        doc[p - PDF_OFFSET].get_pixmap(dpi=200).save(out / f'b{p:03}.png')
        print('página', p)


# ---------- build ----------
# Formato compacto de transcrição (src/uNsMM.txt), mais rápido de digitar que o JSON:
#   @ unit section track pagJP pagTR [pag_notas]
#   # n [C|D|F]                     diálogo n e a marca de estilo
#   S cena jp | en | pt              cena (opcional), ex.: 書店《しょてん》で | At a Bookstore | Na livraria
#   A jp | en | pt                   uma fala (A ou B); notas como [5] no jp
# Gera json/uNsMM.json sem tempos (o sync preenche). Não sobrescreve uma section que já tem tempos.
def build(data, *names):
    data = Path(data)
    for src in sorted((data / 'src').glob('u*s*.txt')):
        if names and src.stem not in names:
            continue
        sec, it = None, None
        for n, raw in enumerate(src.read_text(encoding='utf-8').splitlines(), 1):
            ln = raw.strip()
            if not ln or ln.startswith('//'):
                continue
            try:
                if ln.startswith('@'):
                    p = list(map(int, ln[1:].split()))
                    sec = {'unit': p[0], 'section': p[1], 'track': p[2], 'pages': p[3:5]}
                    if len(p) > 5:
                        sec['notes_page'] = p[5]
                    sec['items'] = []
                elif ln.startswith('#'):
                    p = ln[1:].split()
                    it = {'n': int(p[0]), 'style': p[1] if len(p) > 1 else None, 'lines': []}
                    sec['items'].append(it)
                else:
                    who, rest = ln.split(' ', 1)
                    jp, en, pt = [x.strip() for x in rest.split('|')]
                    if who == 'S':
                        it['scene'] = {'jp': jp, 'en': en, 'pt': pt}
                    else:
                        it['lines'].append({'who': who, 'jp': jp, 'en': en, 'pt': pt})
            except (ValueError, TypeError, IndexError) as e:
                sys.exit(f'{src.name}:{n}: linha inválida ({e}): {ln}')
        out = data / 'json' / f"u{sec['unit']}s{sec['section']:02}.json"
        if out.exists() and load(out).get('sync'):
            print(out.stem, 'já tem tempos: não sobrescrevi (apague o json para refazer)')
            continue
        save(out, sec)
        print(out.stem, len(sec['items']), 'diálogos')


# ---------- check ----------
def notes(data, unit):
    f = Path(data) / 'json' / f'notes-u{unit}.json'
    return {n['n']: n for n in load(f)['notes']} if f.exists() else None


def check(data, *names):
    bad, cited = 0, {}
    for f in sections(Path(data), names):
        sec, errs = load(f), []
        refs = {int(m) for it in sec['items'] for ln in it['lines'] + [it.get('scene') or {}]
                for m in NOTE.findall(ln.get('jp', ''))}
        cited.setdefault(sec['unit'], set()).update(refs)
        nts = notes(data, sec['unit'])
        if nts is not None and refs - nts.keys():
            errs.append(f'nota(s) {sorted(refs - nts.keys())} citada(s) mas fora de notes-u{sec["unit"]}.json')
        if f.stem != f"u{sec['unit']}s{sec['section']:02}":
            errs.append('nome do arquivo não bate com unit/section')
        if sec['track'] != (sec['unit'] - 1) * 10 + sec['section']:
            errs.append('número da faixa fora da regra (unit-1)*10+section')
        for i, it in enumerate(sec['items'], 1):
            if it['n'] != i:
                errs.append(f'diálogo {it["n"]} fora de ordem (esperado {i})')
            if it.get('style') not in (None, 'C', 'D', 'F'):
                errs.append(f'{i}: marca {it["style"]!r} desconhecida')
            texts = [(f'{i}.{j + 1}', ln) for j, ln in enumerate(it['lines'])]
            if it.get('scene'):
                texts.insert(0, (f'{i} (cena)', it['scene']))
            for where, ln in texts:
                jp = ln.get('jp', '')
                if not ln.get('pt'):
                    errs.append(f'{where}: falta pt')
                if jp.count('《') != jp.count('》') or jp.count('[') != jp.count(']'):
                    errs.append(f'{where}: 《》 ou [] sem fechar')
                if KANJI.search(RUBY.sub('', jp)):
                    errs.append(f'{where}: kanji sem leitura: {jp}')
            for j, ln in enumerate(it['lines']):
                where = f'{i}.{j + 1}'
                for k in ('who', 'jp'):
                    if not ln.get(k):
                        errs.append(f'{where}: falta {k}')
                if j and ln['who'] == it['lines'][j - 1]['who'] and not sec.get('monologue'):
                    errs.append(f'{where}: mesma pessoa duas vezes seguidas')
                if 't' in ln and not (0 <= ln['t'][0] < ln['t'][1]):
                    errs.append(f'{where}: tempo inválido {ln["t"]}')
        print(f.stem, 'ok' if not errs else '')
        for e in errs:
            print('   ', e)
        bad += len(errs)
    for unit, refs in sorted(cited.items()):
        nts = notes(data, unit)
        if nts is None:
            continue
        errs = [f'nota {n} sem pt' for n, x in nts.items() if not x.get('pt')]
        if not names and nts.keys() - refs:  # só dá para saber com a unit inteira
            errs.append(f'nota(s) {sorted(nts.keys() - refs)} não citada(s) em nenhuma section')
        print(f'notes-u{unit}', 'ok' if not errs else '', *errs, sep='\n    ' if errs else ' ')
        bad += len(errs)
    sys.exit(1 if bad else 0)


# ---------- sync ----------
def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    import imageio_ffmpeg  # pip install imageio-ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def speech(path, noise=-40, min_silence=0.5):
    """Trechos de fala [(início, fim, pausa_antes)] a partir da detecção de silêncio."""
    out = subprocess.run([ffmpeg(), '-hide_banner', '-i', str(path), '-af',
                          f'silencedetect=noise={noise}dB:d={min_silence}', '-f', 'null', '-'],
                         capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out)
    total = int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3])
    segs, cur = [], 0.0
    for kind, v in re.findall(r'silence_(start|end): ([\d.]+)', out):
        v = float(v)
        if kind == 'start':
            if v - cur > 0.05:
                segs.append([cur, v])
        else:
            cur = v
    if total - cur > 0.05:
        segs.append([cur, total])
    return [(a, b, a - (segs[i - 1][1] if i else 0)) for i, (a, b) in enumerate(segs)]


SMALL = set('ゃゅょぁぃぅぇぉャュョァィゥェォ')


def mora(jp):
    """Moras aproximadas de uma fala (kanji contam pela leitura do furigana)."""
    s = NOTE.sub('', RUBY.sub(r'\2', jp))
    return sum(1 for c in s if ('ぁ' <= c <= 'ヿ') and c not in SMALL) + 0.5 * len(re.findall(r'[、。？！…]', s))


NUMBER_SECS = 0.35  # o número do diálogo dito antes de cada um ("いち", "に"...)


def align(segs, units):
    """Divide os trechos de fala em unidades consecutivas (programação dinâmica).

    units: lista de durações esperadas em segundos; None = abertura (duração livre).
    Custo: duração diferente da esperada, pausa longa dentro de uma unidade e corte numa pausa curta.
    """
    n, m = len(segs), len(units)
    INF = float('inf')
    dp = [[INF] * (n + 1) for _ in range(m + 1)]
    back = [[0] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = 0.0

    def cost(u, a, b):  # unidade u com os trechos a..b-1
        c = sum(segs[k][2] ** 2 for k in range(a + 1, b)) * 1.5  # pausas internas
        if a:
            c += 1.0 / max(segs[a][2], 0.05)  # corte antes do trecho a
        if units[u] is not None:
            d = segs[b - 1][1] - segs[a][0]
            c += 4.0 * (math.log(d / units[u])) ** 2
        return c

    for u in range(m):
        for b in range(u + 1, n + 1):
            for a in range(u, b):
                if dp[u][a] < INF:
                    c = dp[u][a] + cost(u, a, b)
                    if c < dp[u + 1][b]:
                        dp[u + 1][b], back[u + 1][b] = c, a
    if dp[m][n] == INF:
        return None
    out, b = [], n
    for u in range(m, 0, -1):
        a = back[u][b]
        out.append((round(segs[a][0], 2), round(segs[b - 1][1], 2)))
        b = a
    return out[::-1]


def sync(data, audio, *names):
    for f in sections(Path(data), names):
        sec = load(f)
        segs = speech(mp3(audio, sec))
        lines = [ln for it in sec['items'] for ln in it['lines']]
        moras = [mora(ln['jp']) + 1 for ln in lines]
        # velocidade inicial: fala total (sem o 1º trecho, que costuma ser a abertura) / moras
        rate = (sum(b - a for a, b, _ in segs[1:]) - NUMBER_SECS * len(sec['items'])) / sum(moras)
        for _ in range(3):  # reestima a velocidade com o próprio alinhamento
            units = [None]
            for it in sec['items']:
                units += [NUMBER_SECS] + [(mora(ln['jp']) + 1) * rate for ln in it['lines']]
            res = align(segs, units)
            if not res:
                break
            got = [res[k] for k, u in enumerate(units) if u not in (None, NUMBER_SECS)]
            rate = sum(b - a for a, b in got) / sum(moras)
        if not res:
            sec['sync'] = 'revisar'
            print(f.stem, 'revisar: menos trechos de fala do que falas')
            save(f, sec)
            continue
        k, problems = 1, []
        for it in sec['items']:
            num = res[k]
            k += 1
            for ln in it['lines']:
                ln['t'] = list(res[k])
                ratio = (res[k][1] - res[k][0]) / ((mora(ln['jp']) + 1) * rate)
                if not 0.55 <= ratio <= 1.8:
                    problems.append(f'{it["n"]} {ln["who"]}: duração {ratio:.2f}x a esperada')
                k += 1
            it['t'] = [num[0], it['lines'][-1]['t'][1]]
        sec['sync'] = 'revisar' if problems else 'auto'
        save(f, sec)
        print(f.stem, sec['sync'], f'abertura {res[0][0]:.1f}–{res[0][1]:.1f}s, {rate:.3f}s/mora', *problems,
              sep='\n    ')


# ---------- review ----------
def ruby(s, nts=None):
    s = html.escape(s)
    s = RUBY.sub(r'<ruby>\1<rt>\2</rt></ruby>', s)

    def sup(m):
        n = nts.get(int(m[1])) if nts else None
        tip = f' title="{html.escape(RUBY.sub(r"\1", n["term"]) + ": " + n["pt"])}"' if n else ''
        return f'<sup{tip}>{m[1]}</sup>'
    return NOTE.sub(sup, s)


REVIEW_CSS = """
body{font-family:system-ui,'Yu Gothic',sans-serif;margin:0;display:grid;grid-template-columns:1fr 1fr;height:100vh}
.pages{overflow:auto;background:#555}.pages img{width:100%;display:block;margin-bottom:6px}
.txt{overflow:auto;padding:16px 24px}
h1{font-size:18px;margin:0 0 12px}.item{border-top:1px solid #ddd;padding:8px 0}
.n{font-weight:700;color:#3d6b8c}.style{font-size:12px;border:1px solid #999;border-radius:9px;padding:0 6px;margin-left:6px}
.ln{display:grid;grid-template-columns:24px 1fr;gap:2px 6px;margin:6px 0;cursor:pointer}
.ln:hover{background:#eef4f8}.ln.on{background:#ffe9a8}
.jp{font-size:22px}.jp rt{font-size:11px}.pt{color:#225}.en{color:#888;font-size:13px}
.t{color:#aaa;font-size:11px}.scene{color:#2a8f7a;margin-top:6px}.scene .jp{font-size:18px}.warn{background:#fdd;padding:6px}
"""


def review(data, audio, *names):
    data = Path(data)
    (data / 'review').mkdir(exist_ok=True)
    for f in sections(data, names):
        sec = load(f)
        nts = notes(data, sec['unit'])
        imgs = ''.join(f'<img src="../pages/b{p:03}.png">' for p in sec.get('pages', []))
        body = []
        for it in sec['items']:
            st = f'<span class="style">{it["style"]}</span>' if it.get('style') else ''
            lines = []
            if it.get('scene'):
                sc = it['scene']
                lines.append(f'<div class="scene">（<span class="jp">{ruby(sc["jp"], nts)}</span>）'
                             f'{html.escape(sc["pt"])}</div>')
            for ln in it['lines']:
                t = ln.get('t')
                attr = f' data-a="{t[0]}" data-b="{t[1]}"' if t else ''
                tt = f'<span class="t">{t[0]:.2f}–{t[1]:.2f}</span>' if t else ''
                lines.append(f'<div class="ln"{attr}><b>{ln["who"]}</b><span class="jp">{ruby(ln["jp"], nts)}</span>'
                             f'<span></span><span class="pt">{html.escape(ln["pt"])} {tt}</span>'
                             f'<span></span><span class="en">{html.escape(ln.get("en", ""))}</span></div>')
            body.append(f'<div class="item"><span class="n">{it["n"]}</span>{st}{"".join(lines)}</div>')
        warn = '' if sec.get('sync') == 'auto' else f'<p class="warn">sync: {sec.get("sync", "não feito")}</p>'
        src = mp3(audio, sec).resolve().as_uri()
        page = f"""<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><title>{f.stem}</title>
<style>{REVIEW_CSS}</style><div class="pages">{imgs}</div><div class="txt">
<h1>Unit {sec['unit']} · section {sec['section']} · faixa {sec['track']:02}</h1>{warn}
<audio controls src="{src}" style="width:100%"></audio>{''.join(body)}</div>
<script>
const au=document.querySelector('audio');let stop=null;
document.querySelectorAll('.ln[data-a]').forEach(el=>el.onclick=()=>{{
  au.currentTime=+el.dataset.a;stop=+el.dataset.b+0.15;au.play();
  document.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));el.classList.add('on');}});
au.ontimeupdate=()=>{{if(stop&&au.currentTime>=stop){{au.pause();stop=null}}}};
</script></html>"""
        out = data / 'review' / f'{f.stem}.html'
        out.write_text(page, encoding='utf-8')
        print(out)


# ---------- supabase ----------
BUCKET = 'shadowing'


def supabase(data):
    env = Path(data) / '.env'
    kv = dict(re.findall(r'^\s*([A-Z_]+)\s*=\s*(.*?)\s*$', env.read_text(encoding='utf-8-sig'), re.M))
    url, key = kv.get('SUPABASE_URL', '').rstrip('/'), kv.get('SUPABASE_SERVICE_ROLE_KEY', '')
    if not url.startswith('https://') or not key:
        sys.exit(f'preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em {env}')

    def call(method, path, body=None, ctype='application/json', extra=None):
        import urllib.request
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode()
        req = urllib.request.Request(f'{url}/storage/v1/{path}', data=body, method=method, headers={
            'apikey': key, 'Authorization': f'Bearer {key}', 'Content-Type': ctype, **(extra or {})})
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read() or b'null')
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode(errors='replace')
    return call


def setup(data):
    call = supabase(data)
    conf = {'id': BUCKET, 'name': BUCKET, 'public': False, 'file_size_limit': 20 * 1024 * 1024,
            'allowed_mime_types': ['application/json', 'audio/mpeg']}
    st, res = call('POST', 'bucket', conf)
    if st >= 400 and 'already exists' in str(res).lower():
        st, res = call('PUT', f'bucket/{BUCKET}', conf)
    print(st, res)
    st, b = call('GET', f'bucket/{BUCKET}')
    print('bucket:', b.get('id') if isinstance(b, dict) else b, '| público:', b.get('public') if isinstance(b, dict) else '?')


def upload(data, audio, *names):
    data, call = Path(data), supabase(data)

    def put(path, body, ctype):
        st, res = call('POST', f'object/{BUCKET}/{path}', body, ctype, {'x-upsert': 'true', 'cache-control': '3600'})
        print(' ', 'ok ' if st < 300 else f'ERRO {st}', path, '' if st < 300 else res)
        if st >= 300:
            sys.exit(1)

    files = sections(data, names)
    units = set()
    for f in files:
        sec = load(f)
        units.add(sec['unit'])
        put(f'json/{f.name}', f.read_bytes(), 'application/json')
        put(f'audio/{sec["track"]:02}.mp3', mp3(audio, sec).read_bytes(), 'audio/mpeg')
    for u in sorted(units):
        nf = data / 'json' / f'notes-u{u}.json'
        if nf.exists():
            put(f'json/{nf.name}', nf.read_bytes(), 'application/json')
    guide = data / 'json' / 'guide.json'  # como usar (método do livro): enviado sempre que existir
    if guide.exists():
        put('guide.json', guide.read_bytes(), 'application/json')
    # o índice sempre lista tudo o que existe na pasta de dados (e já foi enviado em algum momento)
    index = {'book': 'shochukyu', 'title': 'シャドーイング 初中級', 'guide': guide.exists(), 'units': []}
    for f in sections(data, ()):
        sec = load(f)
        unit = next((u for u in index['units'] if u['unit'] == sec['unit']), None)
        if not unit:
            unit = {'unit': sec['unit'], 'notes': (data / 'json' / f'notes-u{sec["unit"]}.json').exists(), 'sections': []}
            index['units'].append(unit)
        first = sec['items'][0]['lines'][0]
        unit['sections'].append({'section': sec['section'], 'track': sec['track'], 'items': len(sec['items']),
                                 'preview': RUBY.sub(r'\1', NOTE.sub('', first['jp']))})
    put('index.json', json.dumps(index, ensure_ascii=False, indent=1).encode(), 'application/json')


if __name__ == '__main__':
    cmd, *args = sys.argv[1:] or ['-h']
    cmds = {'render': render, 'build': build, 'check': check, 'sync': sync, 'review': review, 'setup': setup, 'upload': upload}
    if cmd not in cmds:
        print(__doc__)
        sys.exit(0 if cmd == '-h' else 1)
    cmds[cmd](*args)
