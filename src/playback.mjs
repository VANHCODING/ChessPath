import {Chess} from 'chess.js'

// Cache only positions reached on a recorded line. A free game needs the
// original move history as well, for threefold repetition and undo.
const frames = new WeakMap()
// Most side lines illustrate mistakes. Only these two starting moves are
// explicitly confirmed as drawing alternatives in the course references.
const drawingAlternatives = {B047:'e5f5', B057:'a6a4'}
export function matchingLine(item, branch, ply, uci) {
  const line = item.lines[branch].moves
  if (line[ply]?.uci === uci) return branch
  if (item.type === 'puzzle' && (ply !== 0 || drawingAlternatives[item.id] !== uci)) return -1
  return item.lines.findIndex(l => l.moves[ply]?.uci === uci &&
    line.slice(0,ply).every((move,i) => l.moves[i]?.uci === move.uci))
}

function play(game, step) {
  const uci = step.uci
  return game.move({from:uci.slice(0,2), to:uci.slice(2,4), promotion:uci[4]})
}

export function position(fen, line, ply, free = null) {
  if (free) {
    const game = new Chess(fen)
    let last
    for (let i=0; i<ply; i++) last = play(game, line[i])
    for (const san of free) last = game.move(san)
    return {game, last}
  }
  let cache = frames.get(line)
  if (cache?.[0] !== fen) {
    cache = [fen]
    frames.set(line, cache)
  }
  const game = new Chess(cache[Math.min(ply, cache.length-1)])
  while (cache.length <= ply) {
    play(game, line[cache.length-1])
    cache.push(game.fen())
  }
  const uci = line[ply-1]?.uci
  return {game, last:uci && {from:uci.slice(0,2), to:uci.slice(2,4)}}
}

export function resultOf(game) {
  if (game.isCheckmate()) return 'Chiếu hết'
  if (game.isStalemate()) return 'Hòa pat'
  if (game.isInsufficientMaterial() || game.isThreefoldRepetition() || game.isDrawByFiftyMoves()) return 'Hòa'
  return ''
}
