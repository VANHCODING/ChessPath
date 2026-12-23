"""Regenerate the course from the training archive and the 24 topic descriptions."""
import csv
import io
import json
import re
import zipfile
from pathlib import Path

import chess.pgn

out = Path(__file__).resolve().parents[1] / 'data'
topics = json.loads((out/'topics.json').read_text(encoding='utf8'))
assert [t['n'] for t in topics] == list(range(1,25))
with zipfile.ZipFile(out/'CHESS.zip') as archive:
    base = next(name for name in archive.namelist() if name.endswith('/00_BAT_DAU.txt')).removesuffix('00_BAT_DAU.txt')
    files = {name[len(base):]:archive.read(name).decode('utf-8-sig') for name in archive.namelist() if name.startswith(base)}
    assert len(files) == len(archive.namelist()) == 103

def rows(name):
    return list(csv.reader(io.StringIO(files[name])))

def read_games(path):
    games = []
    with io.StringIO(files[path]) as f:
        while g := chess.pgn.read_game(f):
            assert not g.errors, path
            games.append(g)
    return games

pgn = {path: read_games(path) for path in sorted(files) if path.endswith('.pgn')}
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

def record(path, g, code, kind):
    h = dict(g.headers)
    return dict(id=code, type=kind, file=path, title=h['Event'].split('|')[-1].strip(),
                fen=h.get('FEN', chess.STARTING_FEN), head=h, lines=variations(g),
                question=g.comments[0], explanation=' '.join(g.comments[1:]))

html = files['Luyen_co_offline.html']
decoder = json.JSONDecoder()
old = decoder.raw_decode(html.split('const data=', 1)[1])[0]
icons = decoder.raw_decode(html.split(',icons=', 1)[1])[0]
assert len(icons) == 12
for name, svg in icons.items():
    assert re.fullmatch(r'[kqbnrpKQBNRP]', name) and '<svg ' in svg and not re.search(r'<script|on\w+=|href=', svg, re.I)
    (out / (('w' if name.isupper() else 'b') + name.lower() + '.svg')).write_text(svg, encoding='utf8')

weeks = []
lessons = grouped('03_')
answers = grouped('02_')
questions = grouped('01_')
table = rows('Bang_tra_va_nhat_ky.csv')
references = rows('Nguon_va_doi_chieu.csv')
fen = dict(r.split(maxsplit=1) for r in files['FEN_120_bai.txt'].splitlines() if r.strip())
assert len(answers) == len(questions) == len(old) == len(fen) == len(table)-1 == len(references)-1 == 120
assert len(lessons) == 48

for w,topic in enumerate(topics):
    items = []
    for k in range(2):
        path, g = lessons[w*2+k]
        lesson = record(path, g, f'L{w*2+k+1:02d}', 'lesson')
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
        assert r[6] == fen[code] == g.headers['FEN'] == q.headers['FEN'] == a['fen']
        assert a['uci'] == [m.uci() for m in g.mainline_moves()]
        assert int(r[1]) == w+1 and r[2] == topic['title']
        puzzle = record(path, g, code, 'puzzle')
        puzzle.update(question=r[5], week=w+1, level=r[3], title=r[2], why=a['why'],
                      reference=ref[1:], promptFile=qpath,
                      originalPrompt=' '.join(q.comments), comparison=a['alt'], sample=a['line'])
        items.append(puzzle)
    weeks.append(dict(**topic, items=items))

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

games = [record(path, g, f'V{i+1:02d}', 'game') for i,(path,g) in enumerate(grouped('04_'))]
extras = [record(path, g, f'M{i+1:02d}', 'extra')
          for i,(path,g) in enumerate(grouped('05_'))]
assert len(games) == 12 and len(extras) == 25

course = dict(weeks=weeks, games=games, extra=extras, sets=sets, csv=table[0], refLabels=references[0])
(out/'course.json').write_text(json.dumps(course,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Verified',len(files),'files,',sum(map(len,pgn.values())),'PGN entries')
