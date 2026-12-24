import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
const c = JSON.parse(readFileSync('data/course.json'))
const archive = unzipSync(readFileSync('data/CHESS.zip'))
const files = Object.keys(archive)
assert.equal(files.length,87)
assert.equal(files.filter(f=>f.endsWith('.pgn')).length,82)
const obsolete=/\.pdf\b|\bPDF\b|\btrang\s+(?:\d+|đề|giải)|trong sách|giáo trình|bookImages/iu
for(const path of files){
  assert(/\.(pgn|csv|txt|html)$/.test(path),path)
  assert.doesNotMatch(Buffer.from(archive[path]).toString('utf8'),obsolete,path)
}
assert.doesNotMatch(JSON.stringify(c),obsolete)
assert(!('pages' in c || 'pdf' in c || 'toc' in c))
assert.equal(c.weeks.length,8)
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
assert.equal(new Set(all.map(i=>i.id)).size,212)
let moves = 0, lines = 0
for (const item of all) {
  assert(!('page' in item || 'answerPage' in item))
  assert(files.some(f=>f.endsWith('/'+item.file)))
  if(item.promptFile) assert(files.some(f=>f.endsWith('/'+item.promptFile)))
  for (const line of item.lines) {
    const chess = new Chess(item.fen)
    lines++
    if (!line.moves.length) assert(chess.isStalemate())
    for (const step of line.moves) {
      const move = chess.move(step.san)
      assert.equal(move.lan,step.uci,item.id)
      moves++
    }
  }
  if(item.type==='game') assert(item.lines[0].moves.some(m=>m.note?.includes('DỪNG LẠI')))
}
assert.equal(new Set(c.sets.flatMap(s=>s.ids)).size,120)
assert.equal(c.csv.length,14)
console.log('OK',all.length,'positions,',lines,'variations,',moves,'moves,',files.length,'source files')
