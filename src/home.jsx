import {Fragment,useMemo,useState,useEffect} from 'react'
import {CalendarDays, BookOpen, Puzzle, Zap, Play, ChevronDown,Check, Target, Maximize2, ArrowRight,Lightbulb, ListFilter, RotateCcw, Trophy, BookOpenText} from 'lucide-react'
import {dailyFor,study,lessons,puzzles,byId,useApp,pad,weeks,Thumb,Select,ItemRow,pathFor,RichText,WeekGuide} from './core'
import {Board} from './board'
import {position} from './playback.mjs'

function Daily({daily}){
  const {complete,user}=useApp()
  const line=daily.lines[0].moves
  const [ply,setPly]=useState(0)
  const [msg,message]=useState('')
  const [hint,showHint]=useState(false)
  const {game,last}=useMemo(()=>position(daily.fen,line,ply),[daily,line,ply])
  const won=ply===line.length
  const waiting=ply%2===1&&!won
  useEffect(()=>{
    if(!waiting)return
    const t=setTimeout(()=>setPly(ply+1),430)
    return ()=>clearTimeout(t)
  },[waiting,ply])
  function move(m){
    if(waiting||won)return
    if(!m)return message('Nước đi chưa hợp lệ.')
    if(m.lan!==line[ply].uci)return message('Khác biến mẫu. Thử nước khác nhé!')
    setPly(ply+1)
    showHint(false)
    message('')
    if(ply+1===line.length)complete(daily)
  }
  return <section className="daily paper">
    <div className="row"><h2><Zap className="bolt" size={23}/>Thử thách hôm nay</h2>
      <a href={pathFor(daily)} title="Mở bàn cờ lớn" aria-label="Mở bàn cờ lớn" className="icon-btn push"><Maximize2 size={18}/></a>
    </div>
    <div className="turn-line"><i className={'side-dot'+(waiting?' black':'')}/>{won?'Đã chiếu hết':waiting?'Đen đáp':'Trắng đi'}<i className="bullet"/>Chiếu hết trong {Math.ceil(line.length/2)} nước</div>
    <Board mini game={game} last={last} theme={user.theme} hint={hint?line[ply]?.uci.slice(0,2):''} onMove={move} locked={waiting||won}/>
    <div className="daily-feedback" role="status">{won?<><Trophy size={18}/> Chính xác! Bạn đã hoàn thành.</>:msg||(!ply&&user.done[daily.id]?'Bạn đã giải bài này. Có thể thử lại.':hint?'Hãy di chuyển quân được đánh dấu.':ply?'Đúng rồi, tiếp tục tìm nước chiếu hết.':'')}</div>
    <div className="actions">
      {won?<button className="btn secondary" onClick={()=>{setPly(0);showHint(false);message('')}}><RotateCcw/>Làm lại</button>:<button className="btn secondary" disabled={waiting} onClick={()=>{showHint(!hint);message('')}}><Lightbulb/>{hint?'Ẩn gợi ý':'Gợi ý'}</button>}
      <a className="btn pale" href={pathFor(daily)+(won?'/0/giai':'')}>{won?'Xem lời giải':'Giải trên bàn lớn'} <ArrowRight/></a>
    </div>
  </section>
}
function WeekItems({week,items}){
  const lesson=items[0].type==='lesson'
  return <>
    <h4 className="week-group">{lesson?'Bài học':'Bài tập'} ({items.length})</h4>
    {items.map(x=><Fragment key={x.id}>
      {week.blocks?.[x.id]&&<h5 className="block-title">{week.blocks[x.id]}</h5>}
      <ItemRow item={x} meta={lesson?'Bài học '+x.num+' · '+x.id:x.id+' · Mức '+x.level}/>
    </Fragment>)}
  </>
}
export function Home(){
  const {user,view,setView,openHelp,today}=useApp()
  const {filter='',expanded=0}=view.home||{}
  const change=part=>setView(v=>({...v,home:{...v.home,...part}}))
  const sections=useMemo(()=>[...new Set(weeks.map(w=>w.section))],[])
  const total=useMemo(()=>study.filter(x=>user.done[x.id]).length,[user.done])
  const pct=Math.round(total/study.length*100)
  const resume=byId[user.last]
  const next=resume&&!user.done[resume.id]?resume:study.find(x=>!user.done[x.id])||study[0]
  const visible=useMemo(()=>weeks.filter(w=>!filter||filter===w.section),[filter])
  return <div className="home">
    <section className="hero">
      <div className="hero-copy">
        <h1>Cờ vua từ A đến Z</h1>
        <div className="facts">
          <span><CalendarDays/>{weeks.length} tuần</span><span><BookOpen/>{lessons.length} bài học</span><span><Puzzle/>{puzzles.length} bài tập</span>
        </div>
        <div className="progress-line"><div className="progress"><div style={{width:pct+'%'}}/></div>{pct}% hoàn thành</div>
        <div className="actions">
          <a className="btn start" href={pathFor(next)}><Play size={18} fill="currentColor"/>{total===study.length?'Học lại':user.last||total?'Tiếp tục học':'Bắt đầu học'}</a>
          <button className="help-link" onClick={()=>openHelp('method')}><BookOpenText/>Cách học</button>
        </div>
      </div>
    </section>
    <div className="home-cols">
      <section className="path">
        <div className="row path-title"><h2>Lộ trình học</h2>
          <Select title="Lọc chủ đề" icon={<ListFilter size={17}/>} value={filter} onChange={x=>change({filter:x,expanded:0})}>
            <option value="">Tất cả chủ đề</option>{sections.map(s=><option key={s}>{s}</option>)}
          </Select>
        </div>
        {visible.map(w=>{
          const weekLessons=w.items.filter(x=>x.type==='lesson')
          const weekPuzzles=w.items.filter(x=>x.type==='puzzle')
          const totalItems=w.items.length
          const done=w.items.filter(x=>user.done[x.id]).length
          const open=expanded===w.n
          return <article key={w.n} className={'week paper'+(open?' expanded':'')}>
            <button className="week-top" aria-expanded={open} onClick={()=>change({expanded:open?0:w.n})}>
              <Thumb n={w.n}/>
              <div className="week-info">
                <div className="week-label"><span>Tuần {pad(w.n)}</span><i className="bullet"/>{w.section}{done>0&&done<totalItems&&<span className="compact-count">{done}/{totalItems}</span>}</div>
                <h3>{w.title}</h3>
                {w.subtitle&&<div className="week-sub">{w.subtitle}</div>}
                <div className="week-meta"><span><BookOpen/>{weekLessons.length} bài học</span><span><Puzzle/>{weekPuzzles.length} bài tập</span></div>
              </div>
              <span className="week-tail">
                {done===totalItems?<span className="finished"><Check size={18}/></span>:<span className="counter"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="18" pathLength={totalItems} strokeDasharray={done+' '+totalItems}/></svg>{done}/{totalItems}</span>}
                <ChevronDown size={20}/>
              </span>
            </button>
            {open&&<div className="week-open">
              <p><RichText text={w.intro}/></p>
              <WeekGuide week={w}/>
              <WeekItems week={w} items={weekLessons}/>
              <WeekItems week={w} items={weekPuzzles}/>
              <a className="text-btn" href={pathFor(w.items.find(x=>!user.done[x.id])||w.items[0])}>Vào học tuần {pad(w.n)} <ArrowRight/></a>
            </div>}
          </article>
        })}
      </section>
      <aside className="side-col">
        <Daily key={today} daily={dailyFor(today)}/>
        <section className="paper method"><h3><Target/>Cách luyện tập</h3><p>Tìm hai nước ứng viên, thử lời đáp mạnh nhất của đối thủ rồi so sánh thế cờ cuối.</p><button onClick={()=>openHelp('method')} className="text-btn">Xem phương pháp <ArrowRight/></button></section>
      </aside>
    </div>
  </div>
}
