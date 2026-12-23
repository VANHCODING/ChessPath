import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,CalendarDays,ChevronRight,ChevronLeft,Download,Dices,Plus,Minus,NotebookPen,Play,Swords,Target,Check} from 'lucide-react'
import {puzzles,weeks,games,extra,sets,pages,toc,byId,study,pdf,guide,today,dateKey,formatDay,useApp,pad,norm,pathFor,levels,ItemRow,Empty,PageTitle,DownloadButton,IconButton,SearchBox,Select,Tabs,Dialog,Thumb,exportCSV} from './core'

export function Practice(){
  const {user,view,setView}=useApp()
  const {tab=0,q='',week='',level='',status=''}=view.practice||{}
  const apply=change=>setView(v=>({...v,practice:{...v.practice,...change}}))
  const matches=puzzles.filter(p=>(!level||p.level===level)&&(!week||p.week===+week)&&(!status||!!user.done[p.id]===(status==='done'))&&norm([p.id,p.title,p.question].join(' ')).includes(norm(q)))
  return <>
    <PageTitle title="Luyện tập" desc="120 thế cờ từ nhận diện đến vận dụng.">
      {!tab&&<button disabled={!matches.length} className="btn primary" onClick={()=>location.hash=pathFor(matches[Math.floor(Math.random()*matches.length)])}><Dices/>Bài ngẫu nhiên</button>}
    </PageTitle>
    <Tabs items={['Tất cả bài tập','6 đề trộn']} value={tab} onChange={tab=>apply({tab})}/>
    {!tab?<><div className="filters">
      <SearchBox placeholder="Mã bài, câu hỏi, chủ đề…" value={q} onChange={q=>apply({q})}/>
      <Select title="Tuần" value={week} onChange={week=>apply({week})}><option value="">Tất cả tuần</option>{weeks.map(w=><option key={w.n} value={w.n}>Tuần {pad(w.n)}</option>)}</Select>
      <Select title="Mức độ" value={level} onChange={level=>apply({level})}><option value="">Mọi mức độ</option>{Object.keys(levels).map(k=><option key={k} value={k}>{k} · {levels[k]}</option>)}</Select>
      <Select title="Tiến độ" value={status} onChange={status=>apply({status})}><option value="">Mọi trạng thái</option><option value="done">Đã học</option><option value="new">Chưa học</option></Select>
    </div>
    <p>{matches.length} bài tập</p>
    <div className="grid-list">{matches.map(p=><ItemRow key={p.id} item={p} save meta={p.id+' · Tuần '+pad(p.week)+' · Mức '+p.level}/>)}</div>
    {!matches.length&&<Empty/>}</>:<>
      <p>Mỗi đề có 20 thế cờ lấy từ các tuần khác nhau. Hãy thử giải khi chưa biết chủ đề.</p>
      <div className="card-grid">{sets.map(s=><a key={s.n} aria-label={'Đề trộn '+pad(s.n)} className="paper tile" href={'#/de/'+s.n}>
        <Thumb n={s.n+4}/><div><h3>Đề trộn {pad(s.n)}</h3><p>{s.ids.filter(id=>user.mixed[s.n]?.[id]).length}/20 bài đã học</p></div><ChevronRight className="push"/>
      </a>)}</div>
    </>}
  </>
}
export function Mixed({quiz}){
  const {user}=useApp()
  const done=user.mixed[quiz.n]||{}
  const first=quiz.ids.find(id=>!done[id])
  return <>
    <a className="text-btn" href="#/luyen-tap"><ArrowLeft/>Luyện tập</a>
    <PageTitle title={'Đề trộn '+pad(quiz.n)} desc={Object.keys(done).length+'/20 bài đã học. '+quiz.prompt}>
      <a className="btn primary" href={pathFor(byId[first||quiz.ids[0]],quiz.n)}><Play/>{first?'Vào làm bài':'Làm lại'}</a>
    </PageTitle>
    <div className="grid-list">{quiz.ids.map((id,i)=><a key={id} className="paper mixed" href={pathFor(byId[id],quiz.n)}><span className={'round '+(done[id]?'done':'')}>{done[id]?<Check/>:<Target/>}</span><b>Bài {pad(i+1)}</b>{id}<ChevronRight className="push"/></a>)}</div>
    <div className="actions"><DownloadButton path={quiz.file}>Đề trộn PGN</DownloadButton><DownloadButton path={quiz.answers}>Đáp án PGN</DownloadButton></div>
  </>
}
export function Games(){
  const {user,view,setView}=useApp()
  const q=view.games||''
  const matches=games.filter(g=>norm([g.title,g.id,g.head.White,g.head.Black,g.head.Site,g.head.Date].join(' ')).includes(norm(q)))
  return <>
    <PageTitle title="Ván mẫu" desc="12 ván cờ có chú thích và câu hỏi dừng ván.">
      <SearchBox placeholder="Kỳ thủ, ván đấu, năm…" value={q} onChange={games=>setView(v=>({...v,games}))}/>
    </PageTitle>
    <div className="card-grid">{matches.map(g=><a key={g.id} aria-label={g.id+' · '+g.title} className="paper game-tile" href={pathFor(g)}>
      <div className="row"><span className="accent"><Swords size={17}/>{g.id} · {g.head.Date.slice(0,4)}</span>{user.done[g.id]&&<span className="complete push"><Check/>Đã học</span>}</div>
      <h3>{g.title}</h3><p>{g.head.White} – {g.head.Black}</p>
      <span className="text-btn">Xem ván <ArrowRight/></span>
    </a>)}</div>
    {!matches.length&&<Empty/>}
  </>
}

export function Reader({initial,close}){
  const [page,turn]=useState(initial)
  const [zoom,setZoom]=useState(1)
  const [q,search]=useState('')
  const scroll=useRef(null)
  useEffect(()=>{scroll.current?.scrollTo(0,0)},[page])
  useEffect(()=>{
    function key(e){
      if(e.target.closest('input,select'))return
      if(e.key==='ArrowLeft')turn(p=>Math.max(1,p-1))
      if(e.key==='ArrowRight')turn(p=>Math.min(120,p+1))
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  const info=pages[page-1]
  return <Dialog title="Giáo trình cờ vua" wide close={close}>
    <div className="reader-toolbar">
      <IconButton title="Trang trước" disabled={page===1} onClick={()=>turn(page-1)}><ChevronLeft/></IconButton>
      <Select title="Chọn trang" value={page} onChange={s=>turn(+s)}>{pages.map((p,i)=><option value={i+1} key={i}>{i+1} / 120</option>)}</Select>
      <IconButton title="Trang sau" disabled={page===120} onClick={()=>turn(page+1)}><ChevronRight/></IconButton>
      <IconButton title="Thu nhỏ" onClick={()=>setZoom(zoom-0.5)} disabled={zoom<=1}><Minus/></IconButton>
      <IconButton title="Phóng to" onClick={()=>setZoom(zoom+0.5)} disabled={zoom>=3}><Plus/></IconButton>
      <DownloadButton path={pdf} className="text-btn push">PDF</DownloadButton>
    </div>
    <div className="reader">
      <aside><SearchBox value={q} onChange={search} placeholder="Tìm trong 120 trang"/>
        <div className="toc">{q?pages.map((p,i)=>norm(p.text).includes(norm(q))&&<button key={i} onClick={()=>turn(i+1)}>{i+1}. {p.title}</button>):toc.filter(t=>t[0]<3).map(([level,title,n],i)=><button key={i} className={(level===1?'section ':'')+(page===n?'accent':'')} onClick={()=>turn(n)}>{title}</button>)}
          {q&&!pages.some(p=>norm(p.text).includes(norm(q)))&&<Empty/>}</div>
      </aside>
      <div className="reader-scroll" ref={scroll}>
        <div className="page-image" style={{width:zoom*100+'%'}}>
          <img src={'data:image/webp;base64,'+window.bookImages[page-1]} alt={'Trang '+page+' · '+info.title}/>
          {info.links.map(({dest,rect:[l,t,w,h]},i)=>{
            const props={style:{left:l+'%',top:t+'%',width:w+'%',height:h+'%'},title:typeof dest==='number'?'Trang '+dest:dest}
            return typeof dest==='number'?<button key={i} {...props} onClick={()=>turn(dest)}/>:<a key={i} {...props} href={dest} target="_blank" rel="noreferrer"/>
          })}
          <span className="sr-only">{info.text}</span>
        </div>
      </div>
    </div>
  </Dialog>
}

export function Library(){
  const {view,setView,openBook}=useApp()
  const tab=view.library||0
  return <>
    <PageTitle title="Thư viện" desc="Giáo trình, các nhánh khai cuộc và thế cờ bổ sung.">
      <DownloadButton path="CHESS.zip">Tải 104 tệp gốc</DownloadButton>
    </PageTitle>
    <Tabs items={['Giáo trình','Khai cuộc','Thế bổ sung','Tệp và nguồn']} value={tab} onChange={library=>setView(v=>({...v,library}))}/>
    {!tab&&<>
      <section className="paper book-intro"><img src={'data:image/webp;base64,'+window.bookImages[0]} alt="Bìa giáo trình"/>
        <div><h2>Cờ vua · Tự tìm nước đi</h2><p>Giáo trình nâng cao gồm 120 trang. Chọn một mục bên dưới hoặc tìm trong sách.</p>
          <div className="actions"><button className="btn primary" onClick={()=>openBook(1)}><BookOpen/>Đọc giáo trình</button><DownloadButton path={pdf}>Tải PDF</DownloadButton></div>
        </div>
      </section>
      <div className="grid-list">{toc.filter(([l,,n])=>l===1||(n<7||n>=115)&&l===2).map(([,title,n],i)=><button className="paper chapter" key={i} onClick={()=>openBook(n)}>{title}<small className="push">Tr. {n}</small></button>)}</div>
    </>}
    {tab===1||tab===2?<div className="grid-list">{(tab===1?extra.slice(11):extra.slice(0,11)).map((x,i)=><ItemRow item={x} key={x.id} meta={(tab===1?'Khai cuộc ':'Thế bổ sung ')+pad(i+1)} save/>)}</div>:null}
    {tab===3&&<div className="paper source-list">
      <h3>Bộ tài liệu gốc</h3><p>98 tệp PGN, giáo trình PDF, hai bảng CSV, hai tệp văn bản và bàn cờ HTML. Các bảng đối chiếu có chứa đáp án.</p>
      <div className="actions">{['00_BAT_DAU.txt','FEN_120_bai.txt','Bang_tra_va_nhat_ky.csv','Nguon_va_doi_chieu.csv','Luyen_co_offline.html'].map(path=><DownloadButton key={path} path={path}>{path}</DownloadButton>)}</div>
      <details><summary>Hướng dẫn gốc</summary><pre>{guide}</pre></details>
      <p>Hình quân cờ <a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:Chess_klt45.svg">Cburnett</a> qua python-chess, giữ nguyên hình dáng theo <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>. 84 bài từ Lichess Open Database (CC0).</p>
      <button className="text-btn" onClick={()=>openBook(120)}>Xem toàn bộ nguồn ở trang 120 <ArrowRight/></button>
      <details><summary>Giấy phép phần mềm và phông chữ</summary><pre>{LICENSES}</pre></details>
    </div>}
  </>
}
export function Journal({saved=false}){
  const {user}=useApp()
  const [tab,select]=useState(0)
  const all=[...new Set([...Object.keys(user.notes),...Object.keys(user.done)])].filter(id=>byId[id])
  const time=id=>user.notes[id]?.date||user.done[id]||today
  const due=id=>{
    if(byId[id].type!=='puzzle')return
    const d=[1,7,30].find(d=>!user.notes[id]?.['d'+d])
    if(d)return dateKey(d,user.done[id]||time(id))
  }
  const items=saved?user.saved:all.filter(id=>!tab||due(id)<=today).sort((a,b)=>time(b).localeCompare(time(a)))
  const total=puzzles.filter(p=>user.done[p.id]).length
  const scores=Object.values(user.notes).filter(n=>typeof n.score==='number')
  return <>
    <PageTitle title={saved?'Bài đã lưu':'Nhật ký học tập'} desc={saved?'Mở lại bài học và thế cờ đã đánh dấu.':'Tiến độ và ghi chú được lưu trên trình duyệt này.'}>
      {!saved&&<button className="btn secondary" onClick={()=>exportCSV(user)}><Download/>Xuất nhật ký CSV</button>}
    </PageTitle>
    {!saved&&<>
      <div className="stats paper">
        <div><BookOpen/><b>{study.filter(i=>i.type==='lesson'&&user.done[i.id]).length}/48</b>Bài học</div>
        <div><Target/><b>{total}/120</b>Bài tập</div>
        <div><Swords/><b>{games.filter(i=>user.done[i.id]).length}/12</b>Ván mẫu</div>
        <div><NotebookPen/><b>{scores.length?scores.reduce((t,n)=>t+n.score,0)+'/'+scores.length*3:'–'}</b>Điểm tự chấm</div>
      </div>
      <Tabs items={['Lịch sử','Đến hạn ôn']} value={tab} onChange={select}/>
    </>}
    {!items.length?<Empty>{saved?'Dùng biểu tượng đánh dấu ở mỗi bài để lưu lại tại đây.':tab?'Chưa có bài đến hạn ôn. Bài tập được hẹn sau 1, 7 và 30 ngày.':'Khi bạn hoàn thành bài hoặc viết ghi chú, nhật ký sẽ xuất hiện ở đây.'}<br/><a href="#/" className="text-btn">Về lộ trình <ArrowRight/></a></Empty>:
    <div className="grid-list">{items.map(id=>{
      const item=byId[id],n=user.notes[id]
      return <div className="paper journal-item" key={id}><ItemRow item={item} save meta={saved?undefined:id+' · '+formatDay(time(id))+(n?.score!=null?' · '+n.score+'/3':'')}/>
        {!saved&&<>{[n?.candidates,n?.reply,n?.error].map((t,i)=>t&&<p key={i}>{t}</p>)}
          {due(id)&&<small><CalendarDays size={15}/>Ôn vào {formatDay(due(id))}</small>}</>}
      </div>
    })}</div>}
  </>
}
