import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {matchingLine,position,resultOf} from '../src/playback.mjs'
const c = JSON.parse(readFileSync('data/course.json'))
const topics = JSON.parse(readFileSync('data/topics.json'))
const archive = unzipSync(readFileSync('data/CHESS.zip'))
const files = Object.keys(archive)
assert.equal(files.length,87)
assert.equal(files.filter(f=>f.endsWith('.pgn')).length,82)
const obsolete=/\.pdf\b|\bPDF\b|\btrang\s+(?:\d+|đề|giải)|trong sách|giáo trình|bookImages|24 tuần|tuần\s+(?:0?9|1\d|2[0-4])\b/iu
const source=path=>Buffer.from(archive[files.find(f=>f.endsWith('/'+path))]).toString('utf8')
for(const path of files){
  assert(/\.(pgn|csv|txt|html)$/.test(path),path)
  assert.doesNotMatch(path,/24_tuan|Tuan_(?!0[1-8])/i)
  assert.doesNotMatch(Buffer.from(archive[path]).toString('utf8'),obsolete,path)
}
assert.doesNotMatch(JSON.stringify(c),obsolete)
assert(!('pages' in c || 'pdf' in c || 'toc' in c))
assert.equal(c.weeks.length,8)
assert.deepEqual(c.weeks.map(({items,...topic})=>topic),topics,'Regenerate data/course.json from topics.json')
const offline=source('Luyen_co_offline.html')
const boardData=JSON.parse(offline.split('const data=')[1].split(',icons=')[0])
assert.equal(boardData.length,120)
assert.match(offline,/8 TUẦN/)
const byId=new Map([...c.weeks.flatMap(w=>w.items),...c.games,...c.extra].map(x=>[x.id,x]))
assert.equal(c.weeks[0].title,'Nền tảng, Chiếu hết & An toàn quân')
let lessonCount=0
const puzzleIds=[]
for(const [i,week] of c.weeks.entries()){
  assert.equal(week.n,i+1)
  assert(week.items.every(item=>item.week===i+1))
  const wLessons=week.items.filter(item=>item.type==='lesson')
  const wPuzzles=week.items.filter(item=>item.type==='puzzle')
  assert.deepEqual(week.items.slice(0,wLessons.length),wLessons)
  assert.deepEqual(wLessons.map(l=>l.num),wLessons.map((_,k)=>k+1))
  assert(wLessons.length>=4 && wPuzzles.length>=10)
  assert.equal(wPuzzles.map(x=>x.level).join(''),'AABBC'.repeat(wPuzzles.length/5))
  for(const id of Object.keys(week.blocks||{}))assert.equal(byId.get(id)?.week,week.n,id)
  for(const p of wPuzzles){
    const code=String(week.n).padStart(2,'0')
    for(const path of [p.file,p.promptFile]){
      assert(path.includes('/Tuan_'+code+'_'),path)
      assert(source(path).includes('[PuzzleId "'+p.id+'"]'),p.id)
    }
    const data=boardData[Number(p.id.slice(1))-1]
    assert.deepEqual([data.w,data.fen,data.level,data.q,data.why,data.uci],
      [code,p.fen,p.level,p.question,p.why,p.lines[0].moves.map(m=>m.uci)],p.id)
    assert.equal(p.lines[0].moves.at(-1).note,p.why,p.id)
  }
  lessonCount+=wLessons.length
  puzzleIds.push(...wPuzzles.map(p=>p.id))
}
assert.equal(lessonCount,54)
assert.deepEqual([...puzzleIds].sort(),Array.from({length:120},(_,i)=>'B'+String(i+1).padStart(3,'0')))
assert.equal(c.weeks[6].section,'Tàn cuộc')
assert.equal(c.extra.length,26)
assert.equal(c.extra.filter(x=>x.group==='bonus').length,12)
assert.equal(c.extra.filter(x=>x.group==='opening').length,14)
assert.equal(c.extra.find(x=>x.id==='L26')?.group,'bonus')
const resources=['00_BAT_DAU.txt','FEN_120_bai.txt','Bang_tra_va_nhat_ky.csv','Nguon_va_doi_chieu.csv','Luyen_co_offline.html',...c.sets.flatMap(s=>[s.file,s.answers])]
for(const key of resources) assert.equal(files.filter(f=>f===key||f.endsWith('/'+key)).length,1,key)
const all = [...c.weeks.flatMap(w=>w.items),...c.extra,...c.games]
assert.equal(all.length,212)
assert.equal(new Set(all.map(i=>i.id)).size,212)
for(const topic of topics){
  for(const [id] of JSON.stringify(topic).matchAll(/\b(?:[LMV]\d{2}|B\d{3})\b/g))assert(byId.has(id),id)
}
for(const w of [4,7]){
  const guide=c.weeks[w-1].guide
  assert(guide.steps.length>=3)
  for(const step of guide.steps){
    assert(source('00_BAT_DAU.txt').includes(step.text),step.title)
    if(step.answer)assert(source('00_BAT_DAU.txt').includes(step.answer),step.title)
  }
}
let moves = 0, lines = 0
for (const item of all) {
  assert(!('page' in item || 'answerPage' in item))
  assert(files.some(f=>f.endsWith('/'+item.file)))
  if(item.promptFile) assert(files.some(f=>f.endsWith('/'+item.promptFile)))
  for (const line of item.lines) {
    const chess = new Chess(item.fen)
    lines++
    if (!line.moves.length) assert(chess.isStalemate())
    else assert(line.fork>=0&&line.fork<line.moves.length,item.id)
    for (const [i,step] of line.moves.entries()) {
      assert(!chess.isGameOver(),item.id+' ends before '+step.san)
      const move = chess.move(step.san,{strict:true})
      assert.equal(move.lan,step.uci,item.id)
      assert.equal(move.san,step.san,item.id)
      const frame=position(item.fen,line.moves,i+1)
      assert.equal(frame.game.fen(),chess.fen(),item.id+' '+step.san)
      assert.equal(resultOf(frame.game),resultOf(chess),item.id+' '+step.san)
      assert.deepEqual(frame.last,{from:move.from,to:move.to})
      moves++
    }
    assert.equal(position(item.fen,line.moves,0).game.fen(),new Chess(item.fen).fen())
    assert.equal(position(item.fen,line.moves,line.moves.length).game.fen(),chess.fen())
  }
  if(item.type==='game') assert(item.lines[0].moves.some(m=>m.note?.includes('DỪNG LẠI')))
}
assert.deepEqual(c.sets.flatMap(s=>s.ids).sort(),[...puzzleIds].sort())
for(const quiz of c.sets){
  assert.equal(quiz.ids.length,20)
  for(const path of [quiz.file,quiz.answers]){
    const entries=[...source(path).matchAll(/\[Event "(B\d{3}) .*?Tuần (\d{2})"\]/g)]
    assert.deepEqual(entries.map(m=>m[1]),quiz.ids,path)
    for(const [,id,week] of entries)assert.equal(+week,byId.get(id).week,id)
  }
}
for(const [id,move,san] of [['B047','e5f5','Kf5'],['B057','a6a4','Ra4'],['L08','e4f6','Nf6#'],['L50','e7e6','e6']]){
  const item=byId.get(id)
  const branch=matchingLine(item,0,0,move)
  assert.equal(item.lines[branch]?.moves[0].san,san,id)
}
assert.equal(matchingLine(byId.get('B001'),0,0,'c7f7'),-1)
assert.equal(matchingLine(byId.get('B057'),0,4,'a6a5'),-1)
assert.equal(byId.get('L50').lines[2].moves[0].san,'e6')
assert.deepEqual(byId.get('L53').lines[1].moves.map(m=>m.san),['Rc8','Ra2','Ra8','Ra5','a7','Ra3+'])
assert.equal(resultOf(new Chess(byId.get('L25').fen)),'Hòa pat')
const opening=byId.get('M12')
const loop=['Nf3','Nf6','Ng1','Ng8']
const replay=position(opening.fen,opening.lines[0].moves,0,[...loop,...loop])
assert.equal(resultOf(replay.game),'Hòa')
assert.equal(resultOf(position(opening.fen,opening.lines[0].moves,0).game),'')
assert.equal(c.csv.length,14)
console.log('OK',all.length,'positions,',lines,'variations,',moves,'moves,',files.length,'source files')
