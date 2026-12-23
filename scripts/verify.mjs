import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
const c = JSON.parse(readFileSync('data/course.json'))
const files = Object.keys(unzipSync(readFileSync('data/CHESS.zip')))
assert.equal(files.length,104)
const resources=[c.pdf,'00_BAT_DAU.txt','FEN_120_bai.txt','Bang_tra_va_nhat_ky.csv','Nguon_va_doi_chieu.csv','Luyen_co_offline.html',...c.sets.flatMap(s=>[s.file,s.answers])]
for(const key of resources) assert.equal(files.filter(f=>f===key||f.endsWith('/'+key)).length,1,key)
const all = [...c.weeks.flatMap(w=>w.items),...c.extra,...c.games]
assert.equal(new Set(all.map(i=>i.id)).size,205)
let moves = 0, lines = 0
for (const item of all) {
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
assert.equal(c.pages.length,120)
console.log('OK',all.length,'positions,',lines,'variations,',moves,'moves,',files.length,'source files')
