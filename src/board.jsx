import {useMemo,useState,useRef,useEffect} from 'react'
import {Chess} from 'chess.js'
import {Dialog,useApp} from './core'
const titles={p:'Tốt',k:'Vua',q:'Hậu',r:'Xe',n:'Mã',b:'Tượng'}
export function position(fen,line,ply){
  const game=new Chess(fen)
  for(let i=0;i<ply;i++) game.move(line[i].san)
  return game
}
export function Board({game,flipped=false,hint='',onMove,locked=false,mini=false}){
  const {user}=useApp()
  const [picked,pick]=useState('')
  const [promotion,setPromotion]=useState(null)
  const drag=useRef(null)
  const box=useRef(null)
  const [ghost,setGhost]=useState(null)
  const [bad,setBad]=useState(null)
  const timer=useRef(null)
  const fen=game.fen()
  const side=game.turn()
  const last=game.history({verbose:true}).at(-1)
  const targets=useMemo(()=>picked?game.moves({square:picked,verbose:true}):[],[fen,picked])
  const squares=game.board().flat().map((piece,i)=>({piece,square:'abcdefgh'[i%8]+(8-Math.floor(i/8))}))
  if(flipped)squares.reverse()
  useEffect(()=>{pick('');setBad(null);setPromotion(null);drag.current=null;setGhost(null);return ()=>clearTimeout(timer.current)},[fen,flipped,locked])
  function select(s,from=picked){
    if(locked||promotion)return
    if(s===from){pick('');return}
    if(game.get(s)?.color===side){pick(s);return}
    if(!from)return
    const choices=game.moves({square:from,verbose:true}).filter(m=>m.to===s)
    if(!choices.length){
      clearTimeout(timer.current)
      setBad(s)
      timer.current=setTimeout(()=>setBad(''),500)
      onMove(null)
      return
    }
    pick('')
    if(choices.length>1)setPromotion(choices)
    else onMove(choices[0])
  }
  function begin(e,s,piece){
    if(locked||e.button!==0||!e.isPrimary)return
    if(piece?.color===side){
      drag.current={s,x:e.clientX,y:e.clientY,was:picked,pointer:e.pointerId}
      pick(s)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
  }
  function motion(e){
    const d=drag.current
    if(!d||e.pointerId!==d.pointer)return
    if(!d.moved&&Math.hypot(d.x-e.clientX,d.y-e.clientY)<6)return
    d.moved=true
    const b=box.current.getBoundingClientRect()
    setGhost({x:e.clientX-b.left,y:e.clientY-b.top})
  }
  function end(e,s){
    if(locked||e.button!==0||!e.isPrimary)return
    const d=drag.current
    drag.current=null
    setGhost(null)
    if(!d){select(s);return}
    if(!d.moved){if(d.was===s)pick('');return}
    const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')
    if(dest&&box.current.contains(dest)&&dest.dataset.square!==d.s)select(dest.dataset.square,d.s)
  }
  return <div className={'board '+user.theme+(mini?' mini':'')} ref={box} aria-label="Bàn cờ" onPointerMove={motion} onPointerCancel={()=>{drag.current=null;setGhost(null)}}>
    {squares.map(({square:s,piece:p},i)=>{
      const target=targets.some(m=>m.to===s)
      const lastMove=last?.from===s||last?.to===s
      const checked=p?.type==='k'&&p.color===side&&game.inCheck()
      const classes=['square',(i%8+Math.floor(i/8))%2?'dark':'light',lastMove?'last':'',checked?'checked':'',picked===s?'picked':'',target?(p?'take':'dot'):'',hint===s?'hint':'',bad===s?'invalid':'']
      return <button key={s} aria-label={s+(p?' '+titles[p.type]+(p.color==='w'?' trắng':' đen'):'')} data-square={s}
        className={classes.join(' ')} onPointerDown={e=>begin(e,s,p)} onPointerUp={e=>end(e,s)}
        onClick={e=>{if(e.detail===0)select(s)}} onKeyDown={e=>{
          const step={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key]
          if(step){e.stopPropagation();e.preventDefault();box.current.children[i+step]?.focus()}
          if(e.key==='Escape')pick('')
        }} style={{touchAction:p?.color===side?'none':'manipulation'}}>
        {i%8===0&&<small>{s[1]}</small>}{i>=56&&<b>{s[0]}</b>}
        {p&&<img alt="" draggable={false} style={{opacity:ghost&&picked===s?0.25:1}} src={PIECES[p.color+p.type]}/>}
      </button>
    })}
    {ghost&&game.get(picked)&&<img alt="" className="ghost" style={{left:ghost.x,top:ghost.y}} src={PIECES[side+game.get(picked).type]}/>}
    {promotion&&<Dialog title="Chọn quân phong cấp" close={()=>setPromotion(null)}><div className="promotion">{promotion.map(m=><button key={m.promotion} onClick={()=>{setPromotion(null);onMove(m)}}><img src={PIECES[side+m.promotion]} alt=""/>{titles[m.promotion]}</button>)}</div></Dialog>}
  </div>
}
