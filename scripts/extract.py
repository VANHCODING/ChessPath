"""Build a read-only course from the user's PDF, PGNs, CSV, FEN and HTML."""
import csv
import json
import re
import sys
import zipfile
from pathlib import Path

import chess.pgn
import pymupdf
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
out = root / 'data'
(out / 'pages').mkdir(exist_ok=True, parents=True)
files = sorted(f for f in source.rglob('*') if f.is_file())
base = next(source.rglob('00_BAT_DAU.txt')).parent
pdf_path = next(source.glob('*.pdf'))
assert len(files) == 104 and len(set(f.name for f in files)) == 80
with zipfile.ZipFile(out / 'CHESS.zip', 'w', compression=zipfile.ZIP_DEFLATED) as archive:
    for f in files:
        archive.write(f, f.relative_to(source).as_posix())

def read(name):
    return (base / name).read_text(encoding='utf-8-sig')

def rows(name):
    with (base / name).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.reader(f))

def read_games(file):
    games = []
    with file.open(encoding='utf-8-sig') as f:
        while g := chess.pgn.read_game(f):
            assert not g.errors, file
            games.append(g)
    return games

pgn = {f.relative_to(base).as_posix(): read_games(f) for f in files if f.suffix == '.pgn'}
assert len(pgn) == 98

def grouped(prefix):
    return [(path, game) for path, games in pgn.items() if path.startswith(prefix) for game in games]

def variations(g):
    # A selectable line for every leaf, including nested PGN variations.
    result = []
    def walk(node, moves, fork):
        if not node.variations:
            result.append(dict(moves=moves, fork=fork))
        for i, v in enumerate(node.variations):
            m = dict(uci=v.move.uci(), san=v.san())
            if v.comments:
                m['note'] = ' '.join(v.comments)
            if v.starting_comments:
                m['before'] = ' '.join(v.starting_comments)
            if v.nags:
                m['nags'] = sorted(v.nags)
            walk(v, moves + [m], len(moves) if i else fork)
    walk(g, [], 0)
    return result

def record(path, g, code, kind, page):
    h = dict(g.headers)
    return dict(id=code, type=kind, page=page, file=path, title=h['Event'].split('|')[-1].strip(),
                fen=h.get('FEN', chess.STARTING_FEN), head=h, lines=variations(g),
                question=re.sub(r'^Trang \d+\. ', '', g.comments[0]), explanation=' '.join(g.comments[1:]))

html = read('Luyen_co_offline.html')
decoder = json.JSONDecoder()
old = decoder.raw_decode(html.split('const data=', 1)[1])[0]
icons = decoder.raw_decode(html.split(',icons=', 1)[1])[0]
assert len(icons) == 12
for name, svg in icons.items():
    assert re.fullmatch(r'[kqbnrpKQBNRP]', name) and '<svg ' in svg and not re.search(r'<script|on\w+=|href=', svg, re.I)
    (out / (('w' if name.isupper() else 'b') + name.lower() + '.svg')).write_text(svg, encoding='utf8')

doc = pymupdf.open(pdf_path)
toc = doc.get_toc()
pages = []
weeks = []
lessons = grouped('03_')
answers = grouped('02_')
questions = grouped('01_')
table = rows('Bang_tra_va_nhat_ky.csv')
references = rows('Nguon_va_doi_chieu.csv')
fen = dict(r.split(maxsplit=1) for r in read('FEN_120_bai.txt').splitlines() if r.strip())
assert len(doc) == len(answers) == len(questions) == len(old) == len(fen) == len(table)-1 == len(references)-1 == 120
assert len(lessons) == 48

for w in range(24):
    p = 6 + 3*w
    first = doc[p].get_text().splitlines()
    second = doc[p+1].get_text().splitlines()
    section = [t[1] for t in toc if t[0] == 1 and t[2] <= p+1][-1].split(maxsplit=1)[1]
    items = []
    for k in range(2):
        path, g = lessons[w*2+k]
        lesson = record(path, g, f'L{w*2+k+1:02d}', 'lesson', p+k+1)
        lesson.update(week=w+1, num=k+1)
        items.append(lesson)
    for i in range(w*5, w*5+5):
        code = f'B{i+1:03d}'
        path, g = answers[i]
        qpath, q = questions[i]
        r = table[i+1]
        ref = references[i+1]
        a = old[i]
        assert code == r[0] == ref[0] == g.headers['PuzzleId'] == q.headers['PuzzleId']
        assert r[8] == fen[code] == g.headers['FEN'] == q.headers['FEN'] == a['fen']
        assert a['uci'] == [m.uci() for m in g.mainline_moves()]
        assert int(r[1]) == w+1 and int(r[5]) == p+3 and int(r[6]) == w+91
        puzzle = record(path, g, code, 'puzzle', int(r[5]))
        puzzle.update(question=r[7], week=w+1, level=r[3], title=r[2], why=a['why'],
                      answerPage=int(r[6]), reference=ref[1:], promptFile=qpath,
                      originalPrompt=' '.join(q.comments), comparison=a['alt'], sample=a['line'])
        items.append(puzzle)
    weeks.append(dict(n=w+1, section=section, title=first[9], subtitle=first[10],
                      intro=' '.join(first[11:first.index('a')]),
                      task=' '.join(second[second.index('BÀI TẬP TRÊN BÀN CỜ')+1:-2]), items=items))

sets = []
for s in range(1, 7):
    tests = grouped(f'06_On_tap/De_tron_{s:02d}')
    keys = grouped(f'06_On_tap/Dap_an_{s:02d}')
    assert len(tests) == len(keys) == 20
    ids = []
    for (_, t), (_, k) in zip(tests, keys):
        code = t.headers['PuzzleId']
        ids.append(code)
        assert code == k.headers['PuzzleId'] and t.headers['FEN'] == k.headers['FEN'] == fen[code]
        assert variations(k) == variations(answers[int(code[1:])-1][1])
    sets.append(dict(n=s, ids=ids, prompt=tests[0][1].comments[0].split('. ',1)[-1],
                     file=tests[0][0], answers=keys[0][0]))
assert sorted(c for s in sets for c in s['ids']) == sorted(fen)

games = [record(path, g, f'V{i+1:02d}', 'game', 79+i) for i,(path,g) in enumerate(grouped('04_'))]
extras = [record(path, g, f'M{i+1:02d}', 'extra', 116 if i<11 else 115)
          for i,(path,g) in enumerate(grouped('05_'))]
assert len(games) == 12 and len(extras) == 25
for i, page in enumerate(doc):
    links = []
    for l in page.get_links():
        area = l['from']
        dest = l['page']+1 if 'page' in l else l.get('uri','')
        if isinstance(dest,int) or dest.startswith('https://'):
            links.append(dict(dest=dest, rect=[round(n/d*100,3) for n,d in zip(
                (area.x0, area.y0, area.width, area.height), (595,842,595,842))]))
    text = page.get_text().splitlines()
    title = 'Cờ vua từ A đến Z' if i == 0 else text[9]
    pages.append(dict(title=title, text=' '.join(text[9:] if i else text), links=links))
    target = out / 'pages' / f'{i+1}.webp'
    if not target.exists() or target.stat().st_mtime < pdf_path.stat().st_mtime:
        pix = page.get_pixmap(matrix=pymupdf.Matrix(2.2,2.2))
        Image.frombytes('RGB', (pix.width,pix.height), pix.samples).save(target,'WEBP',quality=88,method=3)

course = dict(weeks=weeks, games=games, extra=extras, sets=sets, toc=toc, pages=pages,
              guide=read('00_BAT_DAU.txt'), csv=table[0], refLabels=references[0], pdf=pdf_path.name)
(out/'course.json').write_text(json.dumps(course,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Verified',len(files),'files,',sum(map(len,pgn.values())),'PGN entries,',len(pages),'pages')
