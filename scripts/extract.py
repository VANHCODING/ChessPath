"""Regenerate the course from the training archive and the 8 topic descriptions."""
import csv
import io
import json
import re
import zipfile
from pathlib import Path

import chess.pgn

out = Path(__file__).resolve().parents[1] / 'data'
topics = json.loads((out/'topics.json').read_text(encoding='utf8'))
assert [t['n'] for t in topics] == list(range(1,9))
with zipfile.ZipFile(out/'CHESS.zip') as archive:
    base = next(name for name in archive.namelist() if name.endswith('/00_BAT_DAU.txt')).removesuffix('00_BAT_DAU.txt')
    files = {name[len(base):]:archive.read(name).decode('utf-8-sig') for name in archive.namelist() if name.startswith(base)}
    assert len(files) == len(archive.namelist()) == 87

def rows(name):
    return list(csv.reader(io.StringIO(files[name])))

def read_games(path):
    games = []
    with io.StringIO(files[path]) as f:
        while g := chess.pgn.read_game(f):
            assert not g.errors, path
            assert g.board().is_valid(), (path, g.headers['Event'])
            games.append(g)
    return games

pgn = {path: read_games(path) for path in sorted(files) if path.endswith('.pgn')}
assert len(pgn) == 82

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
# Week order differs from the permanent puzzle IDs used by the CSV,
# the standalone board and saved progress.
def ordered_puzzles(prefix):
    return sorted(grouped(prefix), key=lambda pair: pair[1].headers['PuzzleId'])

answers = ordered_puzzles('02_')
questions = ordered_puzzles('01_')
table = rows('Bang_tra_va_nhat_ky.csv')
references = rows('Nguon_va_doi_chieu.csv')
fen = dict(r.split(maxsplit=1) for r in files['FEN_120_bai.txt'].splitlines() if r.strip())
assert len(answers) == len(questions) == len(old) == len(fen) == len(table)-1 == len(references)-1 == 120

puzzles_by_week = {w: [] for w in range(1, 9)}
for i in range(120):
    code = f'B{i+1:03d}'
    path, g = answers[i]
    qpath, q = questions[i]
    r = table[i+1]
    ref = references[i+1]
    a = old[i]
    wk = int(r[1])
    assert code == r[0] == ref[0] == g.headers['PuzzleId'] == q.headers['PuzzleId']
    assert r[6] == fen[code] == g.headers['FEN'] == q.headers['FEN'] == a['fen']
    assert a['uci'] == [m.uci() for m in g.mainline_moves()]
    assert 1 <= wk <= 8 and r[2] == topics[wk-1]['title']
    assert a['w'] == f'{wk:02d}' and a['q'] == r[5] and a['level'] == r[3], code
    assert q.comments[0] == f'{r[4]} đi. {r[5]}' == g.comments[0], code
    assert path.split('/')[1] == qpath.split('/')[1] and f'/Tuan_{wk:02d}_' in path
    assert all(game.headers['Event'].endswith(f'Tuần {wk:02d}') for game in (g,q)), code
    assert ' '.join(g.end().comments) == a['why'], code
    assert a['line'] == ref[3] and a['turn'] == r[4], code
    board = g.board()
    assert board.variation_san(list(g.mainline_moves())) == a['line'], code
    for j, step in enumerate([*g.mainline_moves(), None]):
        assert a['frames'][j] == {chess.square_name(s):p.symbol() for s,p in board.piece_map().items()}, (code,j)
        if step:
            assert sorted(a['legal'][j]) == sorted(m.uci() for m in board.legal_moves), (code,j)
            board.push(step)
    puzzle = record(path, g, code, 'puzzle')
    puzzle.update(question=r[5], week=wk, level=r[3], title=r[2], why=a['why'],
                  reference=ref[1:], promptFile=qpath,
                  originalPrompt=' '.join(q.comments), comparison=a['alt'], sample=a['line'])
    puzzles_by_week[wk].append(puzzle)

total_lessons = 0
for w, topic in enumerate(topics):
    items = []
    week_lessons = grouped(f'03_Vi_du/Tuan_{w+1:02d}.pgn')
    for k, (path, g) in enumerate(week_lessons):
        code = g.headers['LessonId']
        assert g.headers['Event'].startswith(f'Tuần {w+1:02d} – Hình {k+1} | '), code
        lesson = record(path, g, code, 'lesson')
        lesson.update(week=w+1, num=k+1)
        items.append(lesson)
        total_lessons += 1
    items.extend(puzzles_by_week[w+1])
    weeks.append(dict(**topic, items=items))

assert total_lessons == 54
assert sum(len(v) for v in puzzles_by_week.values()) == 120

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
        assert t.headers['Event'] == questions[int(code[1:])-1][1].headers['Event']
        assert k.headers['Event'] == answers[int(code[1:])-1][1].headers['Event']
        assert variations(k) == variations(answers[int(code[1:])-1][1])
    sets.append(dict(n=s, ids=ids, prompt=tests[0][1].comments[0].split('. ',1)[-1],
                     file=tests[0][0], answers=keys[0][0]))
assert sorted(c for s in sets for c in s['ids']) == sorted(fen)

games = [record(path, g, f'V{i+1:02d}', 'game') for i,(path,g) in enumerate(grouped('04_'))]
bonus = []
for i, (path, g) in enumerate(grouped('05_Mo_rong/12_the_bo_sung.pgn')):
    ex = record(path, g, g.headers.get('LessonId', f'M{i+1:02d}'), 'extra')
    ex['group'] = 'bonus'
    bonus.append(ex)
openings = []
for i, (path, g) in enumerate(grouped('05_Mo_rong/14_nhanh_khai_cuoc.pgn')):
    ex = record(path, g, f'M{i+12:02d}', 'extra')
    ex['group'] = 'opening'
    openings.append(ex)
extras = bonus + openings
assert len(bonus) == 12 and len(openings) == 14
assert len(games) == 12 and len(extras) == 26

course = dict(weeks=weeks, games=games, extra=extras, sets=sets, csv=table[0], refLabels=references[0])
(out/'course.json').write_text(json.dumps(course,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('Verified',len(files),'files,',sum(map(len,pgn.values())),'PGN entries')
