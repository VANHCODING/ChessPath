import {useEffect,useMemo,useState,useRef} from 'react'
import {Chess} from 'chess.js'
import {ArrowLeft,ArrowRight,Check,ChevronRight,ChevronLeft,ChevronsLeft,ChevronsRight,Play,Pause,Lightbulb,RotateCcw,Copy,Eye,RefreshCcw,List,GitBranch, CircleHelp, Trophy} from 'lucide-react'
import {useApp,pad,weeks,sets,extra,games,puzzles,IconButton,DownloadButton,Save,Select,Tabs,levels,pathFor,Dialog,ItemRow,sequence,reviewStart,formatDay,dateKey,RichText,WeekGuide} from './core'
import {Board} from './board'
import {position,resultOf,matchingLine} from './playback.mjs'
const blackLessons=new Set(['L10','L16','L20','L24','L39','L41','L43','L49','L50','L51'])

function JournalForm({item}){
  const {user,update,openHelp,today}=useApp()
  const note=user.notes[item.id]||{}
  const save=patch=>update(u=>({...u,notes:{...u.notes,[item.id]:{...u.notes[item.id],start:reviewStart(u,item.id,today),date:today,...patch}}}))
  const field=(key,name)=><label className="field">{name}<textarea rows="2" value={note[key]||''} onChange={e=>save({[key]:e.target.value})}/></label>
  const puzzle=item.type==='puzzle'
  const start=reviewStart(user,item.id,today)
  return <div className="note-form">
    {puzzle&&<>{field('candidates','Hai nước ứng viên')}{field('reply','Đáp trả dự kiến')}</>}
    {field('error',puzzle?'Đánh giá cuối và lỗi cần nhớ':'Ghi chú của bạn')}
    {puzzle&&<>
      <div className="row"><b>Tự chấm điểm</b><button className="text-btn" onClick={()=>openHelp('score')}>Cách chấm <CircleHelp/></button></div>
      <div className="score">{[0,1,2,3].map(i=><button key={i} className={note.score===i?'active':''} onClick={()=>save({score:note.score===i?null:i})}>{i}/3</button>)}</div>
      <b>Lịch ôn tập</b>
      {[1,7,30].map(d=><label key={d} className="review"><input type="checkbox" checked={!!note['d'+d]} onChange={e=>save({['d'+d]:e.target.checked?today:''})}/>Sau {d} ngày <span className="push">{note['d'+d]?'Đã ôn '+formatDay(note['d'+d]):formatDay(dateKey(d,start))}</span></label>)}
    </>}
    <small>Nhật ký tự lưu trên trình duyệt này.</small>
  </div>
}

function References({item}){
  if(!item.reference)return null
  const [source,link,line,engine,depth,desc,diff]=item.reference
  return <details><summary>Nguồn và đối chiếu</summary>
    <p>{link?<a href={link} target="_blank" rel="noreferrer">{source}</a>:source}</p>
    <p>Biến học: {line}</p><p>Gợi ý đầu của Stockfish 19 (độ sâu {depth}): {engine}</p>
    <p>{desc}. {diff}</p>
  </details>
}

function sanLabel(item,i,move){
  const fen=item.fen.split(' ')
  const offset=i+(fen[1]==='b'?1:0)
  return (Number(fen[5])+Math.floor(offset/2))+(offset%2?'... ':'. ')+move.san
}
export function Studio({item,set,solved}){
  const {user,complete,update,back,origin}=useApp()
  const isPuzzle=item.type==='puzzle'
  const lesson=item.type==='lesson'
  const isGame=item.type==='game'
  const week=weeks[item.week-1]
  const lastLessonNum=week?week.items.filter(x=>x.type==='lesson').length:0
  const quiz=sets[set-1]
  const practice=isPuzzle&&!set&&origin==='#/luyen-tap'
  const queue=isGame?games:item.type==='extra'?extra:practice?puzzles:sequence(set)
  const index=queue.indexOf(item)
  const next=queue[index+1]
  const done=set?user.mixed[set]?.[item.id]:user.done[item.id]
  const [branch,choose]=useState(0)
  const line=item.lines[branch].moves
  const [ply,jump]=useState(0)
  const [reveal,show]=useState(solved)
  const [hint,showHint]=useState(false)
  const [auto,play]=useState(false)
  const [reply,setReply]=useState(false)
  const [won,win]=useState(false)
  const [msg,message]=useState('')
  const [copied,copy]=useState(false)
  const [flip,rotate]=useState((isPuzzle&&item.fen.split(' ')[1]==='b')||(lesson&&blackLessons.has(item.id)))
  const [tab,setTab]=useState(0)
  const [list,openList]=useState(false)
  const [free,experiment]=useState(null)
  const [used,assist]=useState(false)
  const atEnd=ply===line.length
  const copyTimer=useRef(null)
  const {game,last}=useMemo(()=>position(item.fen,line,ply,free),[item.fen,line,ply,free])
  const result=useMemo(()=>resultOf(game),[game])
  const note=line[ply-1]?.note||''
  const finalNote=line.at(-1)?.note||item.explanation||''
  const pauseIndex=useMemo(()=>line.findIndex(m=>m.note?.includes('DỪNG LẠI'))+1,[line])
  const predicting=isGame&&pauseIndex>0&&ply===pauseIndex&&!free
  const inTest=isPuzzle&&!reveal&&!won&&!free
  const mobileQuestion=inTest||(lesson&&!free&&tab===0)
  const hasHiddenSummary=lesson&&!reveal&&!(atEnd&&line.length>0&&Boolean(note))
  const showMoves=!inTest&&!free
  const question=quiz&&!reveal&&!won?quiz.prompt:item.question
  const movesRef=useRef(null)
  useEffect(()=>{
    const box=movesRef.current
    const active=box?.querySelector('.current')
    if(!active){if(box)box.scrollTop=0;return}
    const offset=active.offsetTop-box.scrollTop
    if(offset<0||offset+active.offsetHeight>box.clientHeight)box.scrollTop=active.offsetTop-box.clientHeight/2
  },[ply,tab,branch,free])
  useEffect(()=>()=>clearTimeout(copyTimer.current),[])
  function go(p,playing=false,{revealPuzzle=true,branchLine=line}={}){
    const max=branchLine.length
    const nextPly=Math.max(0,Math.min(max,p))
    jump(nextPly)
    play(playing&&nextPly<max&&nextPly!==pauseIndex)
    showHint(false);message('');setReply(false)
    if(isPuzzle&&revealPuzzle)show(true)
  }
  function reset(){
    choose(0)
    go(0,false,{revealPuzzle:false,branchLine:item.lines[0].moves})
    show(false);win(false);assist(false);experiment(null);setTab(0)
  }
  function checkMove(m){
    if(!m){message('Nước đi không hợp lệ. Hãy chọn một ô được đánh dấu.');return}
    if(free){experiment([...free,m.san]);message('');return}
    play(false)
    const match=matchingLine(item,branch,ply,m.lan)
    if(match===-1){
      const after=new Chess(game.fen())
      after.move(m.san)
      if(after.isStalemate())message(m.san+' dẫn đến hòa pat. Vua không bị chiếu nhưng không còn nước hợp lệ.')
      else if(after.isCheckmate()&&inTest){
        message('Chiếu hết với '+m.san+'! Đây là một cách khác với biến mẫu.')
        experiment([m.san]);complete(item,set)
      }else message(m.san+' hợp lệ nhưng khác '+(isGame?'biên bản.':'biến mẫu.')+' Hãy thử lại hoặc bật chế độ đi tự do.')
      return
    }
    if(match!==branch)choose(match)
    const matchedLine=item.lines[match].moves
    message('');showHint(false)
    if(!inTest){go(ply+1,false,{branchLine:matchedLine});return}
    jump(ply+1)
    if(ply+1===matchedLine.length){win(true);complete(item,set)}
    else setReply(true)
  }
  useEffect(()=>{
    if(!reply)return
    const t=setTimeout(()=>{
      setReply(false);jump(ply+1)
      if(ply+1===line.length){win(true);complete(item,set)}
    },450)
    return ()=>clearTimeout(t)
  },[reply,ply])
  useEffect(()=>{
    if(!auto)return
    const t=setTimeout(()=>go(ply+1,true),note?2200:1100)
    return ()=>clearTimeout(t)
  },[auto,ply,note])
  useEffect(()=>{
    if(week&&!quiz&&!practice)update(u=>({...u,last:item.id}))
  },[item.id])
  useEffect(()=>{
    function keyboard(e){
      if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,.board')||free||reply||inTest)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(ply+(e.key==='ArrowLeft'?-1:1))}
    }
    window.addEventListener('keydown',keyboard)
    return ()=>window.removeEventListener('keydown',keyboard)
  },[ply,line,free,reply,inTest,isPuzzle,pauseIndex])
  async function copyFen(){
    const value=free?game.fen():item.fen
    try{
      await navigator.clipboard.writeText(value)
      clearTimeout(copyTimer.current)
      copy(true);copyTimer.current=setTimeout(()=>copy(false),1600)
    }catch{window.prompt('Sao chép FEN',value)}
  }
  const title=lesson||isGame||!week?item.title:quiz?'Bài '+(index+1)+' trong 20':item.title
  const items=quiz?queue:week?week.items:queue
  const returnPath=quiz?'#/de/'+set:isGame?'#/van-mau':!week?'#/thu-vien':isPuzzle?'#/luyen-tap':'#/'
  const name=quiz?'Đề trộn '+pad(set):week?'Tuần '+pad(item.week):isGame?'Ván mẫu':'Mở rộng'
  const nextURL=next?pathFor(next,set):returnPath
  const toEnd=()=>{if(!done)complete(item,set);location.hash=nextURL}
  const num=quiz&&!reveal&&!won?name:week?(lesson?'Bài học '+item.num+' · '+item.id:item.id+' · Mức '+item.level+' · '+levels[item.level]):item.id
  const outcome=result||(game.turn()==='w'?'Trắng đi':'Đen đi')+(game.inCheck()?' · Đang bị chiếu':'')
  const status=!free&&!line.length&&!reveal?(game.turn()==='w'?'Trắng đi':'Đen đi'):outcome
  return <section className="studio">
    <div className="studio-top">
      <button className="text-btn" onClick={()=>back(returnPath)}><ArrowLeft/>Quay lại</button>
      <button className="text-btn" onClick={()=>openList(true)}><List/>{name}<ChevronRight/></button>
    </div>
    <div className="workspace">
      <div className="board-block">
        {mobileQuestion&&<div className="mobile-prompt"><RichText text={question}/></div>}
        {predicting&&<div className="mobile-prompt"><RichText text={note.replace('DỪNG LẠI. ','')}/></div>}
        <div className="toolbar">
          <span><i className={'side-dot '+(game.turn()==='b'?'black':'')}/>{status}</span>
          <div className="push">
            <IconButton title={copied?'Đã chép FEN':free?'Chép FEN hiện tại':'Chép FEN ban đầu'} onClick={copyFen}>{copied?<Check/>:<Copy/>}</IconButton>
            <IconButton title="Xoay bàn" onClick={()=>rotate(!flip)}><RefreshCcw/></IconButton>
            <IconButton title="Làm lại" onClick={reset}><RotateCcw/></IconButton>
          </div>
        </div>
        <Board game={game} last={last} theme={user.theme} flipped={flip} hint={hint?line[ply]?.uci.slice(0,2):''} locked={reply||(!free&&atEnd)||!!result} onMove={checkMove}/>
        {free?<div className="board-nav"><button className="text-btn" disabled={!free.length} onClick={()=>{message('');experiment(free.slice(0,-1))}}><ChevronLeft/>Lùi một nước</button>
          <button className="btn pale" onClick={()=>{experiment(null);message('')}}>Về biến mẫu</button></div>:
          inTest?<div className="board-nav"><button className="btn secondary" disabled={reply} onClick={()=>{showHint(!hint);assist(true);message('')}}><Lightbulb/>{hint?'Ẩn gợi ý':'Gợi ý'}</button>
            <button className="btn secondary" disabled={reply} onClick={()=>{go(0);setTab(0)}}><Eye/>Xem lời giải</button></div>:
          line.length>0?<div className="board-nav">
            <IconButton title="Về đầu" disabled={!ply} onClick={()=>go(0)}><ChevronsLeft/></IconButton>
            <IconButton title="Nước trước" disabled={!ply} onClick={()=>go(ply-1)}><ChevronLeft/></IconButton>
            <IconButton className="purple" title={auto?'Tạm dừng':'Tự chạy'} onClick={()=>{if(atEnd)jump(0);play(!auto);message('')}}>{auto?<Pause/>:<Play fill="currentColor"/>}</IconButton>
            <IconButton title="Nước sau" disabled={atEnd} onClick={()=>go(ply+1)}><ChevronRight/></IconButton>
            <IconButton title="Đến cuối" disabled={atEnd} onClick={()=>go(line.length)}><ChevronsRight/></IconButton>
            <small>{ply} / {line.length}</small>
          </div>:null}
        <div aria-live="polite">{msg&&<p className="message">{msg}</p>}{hint&&line[ply]&&<p className="message">Chọn quân trên ô {line[ply].uci.slice(0,2)}.</p>}</div>
      </div>
      <div className="study-panel paper">
        <div className="row"><b className="accent">{num}</b><div className="push">{done&&<span className="complete"><Check/>Đã học</span>}<Save item={item}/></div></div>
        <h1>{title}</h1>
        {lesson&&week?.subtitle&&<p className="lesson-sub">{week.title}</p>}
        {isGame&&<p>{item.head.White} – {item.head.Black} · {item.head.Site}, {item.head.Date.slice(0,4)}</p>}
        <Tabs items={['Hướng dẫn','Nhật ký','Thế cờ']} value={tab} onChange={setTab}/>
        {tab===0?<div className="guide">
          {isGame?<>{!!pauseIndex&&!predicting&&<button className="text-btn" onClick={()=>{experiment(null);go(pauseIndex)}}><CircleHelp/>Đến câu hỏi dừng ván</button>}
            {atEnd&&<p>Kết quả {item.head.Result}</p>}</>:
            <>{lesson&&item.num===1&&<p><RichText text={week.intro}/></p>}
            <div className={'prompt'+(mobileQuestion?' pc-prompt':'')}><RichText text={question}/></div></>}
          {free?<><p>Đi tự do cho cả hai bên. Chế độ này kiểm tra luật đi quân và không chấm điểm.</p>
            <div className="moves">{free.join('  ')}</div></>:
          <>
            {won&&<p className="success"><Trophy size={22}/>{branch?'Đúng phương án giữ hòa':'Đúng biến mẫu'}{used?' với gợi ý':''}!</p>}
            {inTest&&<div className="live" aria-live="polite">{reply?'Đúng! Đối thủ đang đáp…':ply?'Chính xác. Hãy đi tiếp.':'Chọn quân rồi chọn ô đích, hoặc kéo thả quân. Bàn cờ sẽ tự đi nước đáp trong biến mẫu.'}</div>}
            {hasHiddenSummary&&<button className="btn pale" onClick={()=>show(true)}><Eye/>Xem giải thích</button>}
            {showMoves&&<>
              {note&&(!isPuzzle||branch>0)&&<div className={'annotation'+(predicting?' pc-prompt':'')}><RichText text={note.replace('DỪNG LẠI. ','')}/></div>}
              {predicting&&<><p>Thử đi trên bàn cờ trước khi xem nước tiếp theo.</p><button className="btn pale" onClick={()=>go(ply+1)}><Eye/>Xem nước đi trong ván</button></>}
              {lesson&&reveal&&!atEnd&&finalNote&&finalNote!==note&&<p><RichText text={finalNote}/></p>}
              {!line.length&&reveal&&item.explanation&&<p><RichText text={item.explanation}/></p>}
              {lesson&&item.num===lastLessonNum&&(atEnd||reveal)&&<p><b>Tự thực hành. </b><RichText text={week.task}/></p>}
              {isPuzzle&&<>{branch===0&&<p><RichText text={item.why}/></p>}<References item={item}/></>}
              {item.lines.length>1&&<Select title="Chọn biến" icon={<GitBranch size={17}/>} value={branch} onChange={v=>{
                const nextBranch=+v
                const nextEntry=item.lines[nextBranch]
                choose(nextBranch)
                go(nextEntry.fork,false,{revealPuzzle:true,branchLine:nextEntry.moves})
                show(true);win(false)
              }}>
                {item.lines.map((l,i)=><option key={i} value={i}>{i?'Nhánh '+i+' · '+sanLabel(item,l.fork,l.moves[l.fork]):'Biến chính'}</option>)}
              </Select>}
              {line.length>0&&<div className="moves" ref={movesRef}>{line.slice(0,isGame&&ply<=pauseIndex?pauseIndex:line.length).map((m,i)=><button key={i} title={m.note||undefined} className={(i+1===ply?'current ':'')+(m.note?'note':'')} onClick={()=>go(i+1)}>{sanLabel(item,i,m)}</button>)}</div>}
              {isPuzzle&&<button className="text-btn" onClick={reset}><RotateCcw/>Che lời giải và thử lại</button>}
            </>}
            <div className="guide-end">
              {!isPuzzle?<button className="btn primary" onClick={toEnd}><Check/>{done?(next?'Bài tiếp theo':'Trở lại danh sách'):'Hoàn thành'+(next?' và học tiếp':'')}</button>:
                <><button className="btn primary" onClick={()=>location.hash=nextURL}>{next?'Bài tiếp theo':'Về danh sách'}<ArrowRight/></button>
                {reveal&&!done&&<button className="text-btn" onClick={()=>complete(item,set)}><Check/>Đánh dấu đã học</button>}</>}
              <button disabled={reply||!!result} className="text-btn" onClick={()=>{play(false);experiment([]);message('');showHint(false)}}>Đi tự do</button>
            </div>
            {lesson&&<WeekGuide week={week}/>}
          </>}
        </div>:tab===1?<JournalForm item={item}/>:<div className="resources">
          {item.promptFile&&<DownloadButton path={quiz?.file||item.promptFile}>Đề bài PGN</DownloadButton>}
          <DownloadButton path={quiz?.answers||item.file}>{isPuzzle?'Lời giải PGN':'Tải PGN'}</DownloadButton>
          {item.head?.Source&&<a className="text-btn" target="_blank" rel="noreferrer" href={item.head.Source}>Xem nguồn</a>}
          <p>Thế xuất phát</p><code>{item.fen}</code>
        </div>}
      </div>
    </div>
    {list&&<Dialog title={name} close={()=>openList(false)}><div onClick={()=>openList(false)}>{items.map((x,i)=><ItemRow key={x.id} item={x} set={set} title={quiz?'Bài '+pad(i+1):undefined}/>)}</div></Dialog>}
  </section>
}
