import {memo,useMemo,useState,useRef,useEffect,useLayoutEffect,useCallback} from 'react'
import {Dialog} from './core'
const titles={p:'Tốt',k:'Vua',q:'Hậu',r:'Xe',n:'Mã',b:'Tượng'}
// Keep the current move handler without redrawing 64 squares on each
// journal keystroke, tab switch or bookmark change.
export function Board({onMove,...props}){
  const handler=useRef(onMove)
  useLayoutEffect(()=>{handler.current=onMove},[onMove])
  const move=useCallback(m=>handler.current(m),[])
  return <Squares {...props} onMove={move}/>
}
const Squares=memo(function Squares({game,last,theme,flipped=false,hint='',onMove,locked=false,mini=false}){
  const [picked,pick]=useState('')
  const [promotion,setPromotion]=useState(null)
  const drag=useRef(null)
  const box=useRef(null)
  const ghostRef=useRef(null)
  const [dragging,setDragging]=useState('')
  const [bad,setBad]=useState(null)
  const timer=useRef(null)
  const fen=game.fen()
  const side=game.turn()
  const inCheck=useMemo(()=>game.inCheck(),[game])
  const targets=useMemo(()=>picked?game.moves({square:picked,verbose:true}):[],[game,picked])
  const targetSet=useMemo(()=>new Set(targets.map(m=>m.to)),[targets])
  const squares=useMemo(()=>{
    const list=game.board().flat().map((piece,i)=>({piece,square:'abcdefgh'[i%8]+(8-Math.floor(i/8))}))
    if(flipped)list.reverse()
    return list
  },[game,flipped])
  useEffect(()=>{pick('');setBad(null);setPromotion(null);drag.current=null;setDragging('');return ()=>clearTimeout(timer.current)},[fen,flipped,locked])
  function select(s,from=picked){
    if(locked||promotion)return
    if(s===from){pick('');return}
    if(game.get(s)?.color===side){pick(s);return}
    if(!from)return
    const choices=(from===picked?targets:game.moves({square:from,verbose:true})).filter(m=>m.to===s)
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
    if(locked||promotion||e.button!==0||!e.isPrimary)return
    if(piece?.color===side){
      drag.current={s,x:e.clientX,y:e.clientY,was:picked,pointer:e.pointerId,rect:box.current.getBoundingClientRect(),gx:0,gy:0,moved:false}
      pick(s)
      try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
    }else if(picked){
      drag.current={tap:s,pointer:e.pointerId}
    }
  }
  function motion(e){
    const d=drag.current
    if(!d||d.tap||e.pointerId!==d.pointer)return
    const gx=e.clientX-d.rect.left
    const gy=e.clientY-d.rect.top
    if(!d.moved){
      if(Math.hypot(d.x-e.clientX,d.y-e.clientY)<6)return
      d.moved=true
      d.gx=gx
      d.gy=gy
      setDragging(d.s)
    }
    if(ghostRef.current)ghostRef.current.style.transform=`translate3d(${gx}px,${gy}px,0) translate(-50%,-50%)`
  }
  function end(e,s){
    if(locked||promotion||e.button!==0||!e.isPrimary)return
    const d=drag.current
    if(!d||e.pointerId!==d.pointer)return
    drag.current=null
    setDragging('')
    if(d.tap){if(d.tap===s)select(s);return}
    if(!d.moved){if(d.was===s)pick('');return}
    const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')
    if(dest&&box.current.contains(dest)&&dest.dataset.square!==d.s)select(dest.dataset.square,d.s)
  }
  function cancelDrag(e){
    if(drag.current&&(!e||e.pointerId===drag.current.pointer)){
      drag.current=null
      setDragging('')
    }
  }
  const draggedPiece=dragging?game.get(dragging):null
  return <div className={'board '+theme+(mini?' mini':'')} ref={box} aria-label="Bàn cờ" onPointerMove={motion} onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
    {squares.map(({square:s,piece:p},i)=>{
      const target=targetSet.has(s)
      const lastMove=last?.from===s||last?.to===s
      const checked=p?.type==='k'&&p.color===side&&inCheck
      const movable=!locked&&p?.color===side
      const classes=['square',(i%8+Math.floor(i/8))%2?'dark':'light',lastMove?'last':'',checked?'checked':'',picked===s?'picked':'',target?(p?'take':'dot'):'',hint===s?'hint':'',bad===s?'invalid':'']
      return <button type="button" key={s} aria-label={s+(p?' '+titles[p.type]+(p.color==='w'?' trắng':' đen'):'')} data-square={s}
        data-movable={movable?'1':undefined}
        className={classes.join(' ')} onPointerDown={e=>begin(e,s,p)} onPointerUp={e=>end(e,s)}
        onClick={e=>{if(e.detail===0)select(s)}} onKeyDown={e=>{
          const col=i%8,row=Math.floor(i/8)
          let next=-1
          if(e.key==='ArrowLeft'&&col>0)next=i-1
          else if(e.key==='ArrowRight'&&col<7)next=i+1
          else if(e.key==='ArrowUp'&&row>0)next=i-8
          else if(e.key==='ArrowDown'&&row<7)next=i+8
          if(e.key.startsWith('Arrow')){e.stopPropagation();e.preventDefault()}
          if(next>=0)box.current.children[next]?.focus()
          if(e.key==='Escape')pick('')
        }} style={{touchAction:movable?'none':'manipulation'}}>
        {i%8===0&&<small>{s[1]}</small>}{i>=56&&<b>{s[0]}</b>}
        {p&&<img alt="" draggable={false} style={{opacity:dragging===s?0.25:1}} src={PIECES[p.color+p.type]}/>}
      </button>
    })}
    {draggedPiece&&<img ref={ghostRef} alt="" className="ghost" style={{transform:`translate3d(${drag.current?.gx||0}px,${drag.current?.gy||0}px,0) translate(-50%,-50%)`}} src={PIECES[side+draggedPiece.type]}/>}
    {promotion&&<Dialog title="Chọn quân phong cấp" close={()=>setPromotion(null)}><div className="promotion">{promotion.map(m=><button type="button" key={m.promotion} onClick={()=>{setPromotion(null);onMove(m)}}><img src={PIECES[side+m.promotion]} alt=""/>{titles[m.promotion]}</button>)}</div></Dialog>}
  </div>
})
