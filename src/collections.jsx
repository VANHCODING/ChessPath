import {useMemo,useState} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,CalendarDays,ChevronRight,Download,Dices,NotebookPen,Play,Swords,Target,Check} from 'lucide-react'
import {lessons,puzzles,puzzleSearch,weeks,games,gameSearch,extra,sets,byId,today,dateKey,formatDay,useApp,pad,norm,pathFor,levels,ItemRow,Empty,PageTitle,DownloadButton,SearchBox,Select,Tabs,Dialog,Thumb,exportCSV} from './core'

export function Practice(){
  const {user,view,setView}=useApp()
  const {tab=0,q='',week='',level='',status=''}=view.practice||{}
  const apply=change=>setView(v=>({...v,practice:{...v.practice,...change}}))
  const matches=useMemo(()=>{
    const needle=norm(q)
    return puzzles.filter(p=>(!level||p.level===level)&&(!week||p.week===+week)&&(!status||!!user.done[p.id]===(status==='done'))&&(!needle||puzzleSearch.get(p.id).includes(needle)))
  },[level,week,status,q,user.done])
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
  const doneCount=quiz.ids.filter(id=>done[id]).length
  const first=quiz.ids.find(id=>!done[id])
  return <>
    <a className="text-btn" href="#/luyen-tap"><ArrowLeft/>Luyện tập</a>
    <PageTitle title={'Đề trộn '+pad(quiz.n)} desc={doneCount+'/20 bài đã học. '+quiz.prompt}>
      <a className="btn primary" href={pathFor(byId[first||quiz.ids[0]],quiz.n)}><Play/>{first?'Vào làm bài':'Làm lại'}</a>
    </PageTitle>
    <div className="grid-list">{quiz.ids.map((id,i)=><a key={id} className="paper mixed" href={pathFor(byId[id],quiz.n)}><span className={'round '+(done[id]?'done':'')}>{done[id]?<Check/>:<Target/>}</span><b>Bài {pad(i+1)}</b>{id}<ChevronRight className="push"/></a>)}</div>
    <div className="actions"><DownloadButton path={quiz.file}>Đề trộn PGN</DownloadButton><DownloadButton path={quiz.answers}>Đáp án PGN</DownloadButton></div>
  </>
}
export function Games(){
  const {user,view,setView}=useApp()
  const q=view.games||''
  const matches=useMemo(()=>{
    const needle=norm(q)
    return needle?games.filter(g=>gameSearch.get(g.id).includes(needle)):games
  },[q])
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

const helpTopics={
  method:{title:'Cách học một thế cờ',steps:[
    ['Đọc thế cờ','Xác định bên đi. Đối phương đang dọa gì? Quân nào thiếu bảo vệ?'],
    ['Chọn hai nước','Tìm các nước chiếu, bắt quân hoặc tạo đe dọa. Nếu chưa có đòn chiến thuật, hãy cải thiện quân ít hoạt động nhất.'],
    ['Tính nước đáp','Với từng lựa chọn, tìm cách đối phương có thể khiến kế hoạch của bạn thất bại. So sánh hai thế cuối.'],
    ['Thử trên bàn','Chạm quân rồi chạm ô đích hoặc kéo thả. Mở Nhật ký để ghi nhận xét, tự chấm điểm và ôn lại sau 1, 7 và 30 ngày.']
  ]},
  notation:{title:'Ký hiệu cờ vua',steps:[
    ['K, Q, R, B, N','Vua, Hậu, Xe, Tượng, Mã. Ví dụ, Nf3 là Mã đến f3. Nước Tốt không có chữ cái tên quân, như e4.'],
    ['x, +, #','Bắt quân, chiếu, chiếu hết. Bxf7+ nghĩa là Tượng bắt quân ở f7 và chiếu.'],
    ['O-O và O-O-O','Nhập thành gần và nhập thành xa. Trên bàn cờ hãy chọn Vua rồi chọn ô đích của Vua.'],
    ['e8=Q','Tốt đến e8 và phong Hậu. Bạn cũng có thể chọn Xe, Tượng hoặc Mã.'],
    ['Nbd2 và 3... Nc6','Nbd2 là Mã từ cột b đến d2. Ba dấu chấm chỉ lượt Đen đi nước thứ ba.']
  ]},
  score:{title:'Tự chấm trên thang 3 điểm',steps:[
    ['1 điểm cho nước đi','Bạn đã chọn được một nước hợp lệ, đúng mục tiêu trước khi xem lời giải.'],
    ['1 điểm cho nước đáp','Bạn dự đoán được cách đối phương phản bác mạnh nhất. Nếu chiếu hết ngay, hãy chỉ ra vì sao Vua không thể chạy, chắn hoặc bắt quân đang chiếu.'],
    ['1 điểm cho kết luận','Bạn giải thích được thế cuối dựa vào số quân, độ an toàn của Vua và khả năng hoạt động của hai bên.']
  ]}
}
export function Help({topic,close}){
  const {title,steps}=helpTopics[topic]
  return <Dialog title={title} close={close}>
    <div className="study-help">{steps.map(([name,body])=><section key={name}><strong>{name}</strong><p>{body}</p></section>)}</div>
  </Dialog>
}
export function Library(){
  const {view,setView,openHelp}=useApp()
  const tab=view.library||0
  const openings=extra.filter(x=>x.group==='opening')
  const bonus=extra.filter(x=>x.group!=='opening')
  return <>
    <PageTitle title="Thư viện" desc={`${openings.length} nhánh khai cuộc và ${bonus.length} thế cờ bổ sung.`}>
      <DownloadButton path="CHESS.zip">Tải bộ luyện tập</DownloadButton>
    </PageTitle>
    <Tabs items={['Khai cuộc','Thế bổ sung',HAS_FILES?'Tệp và nguồn':'Nguồn']} value={tab} onChange={library=>setView(v=>({...v,library}))}/>
    {tab<2?<div className="grid-list">{(tab===0?openings:bonus).map((x,i)=><ItemRow item={x} key={x.id} meta={(tab===0?'Khai cuộc ':'Thế bổ sung ')+pad(i+1)} save/>)}</div>:
    <div className="paper source-list">
      {HAS_FILES&&<>
        <h3>Bộ luyện tập</h3>
        <p>82 tệp PGN, hai bảng CSV, hai tệp văn bản và một bàn cờ ngoại tuyến. Bảng đối chiếu có chứa lời giải.</p>
        <div className="actions">{['00_BAT_DAU.txt','FEN_120_bai.txt','Bang_tra_va_nhat_ky.csv','Nguon_va_doi_chieu.csv','Luyen_co_offline.html'].map(path=><DownloadButton key={path} path={path}>{path}</DownloadButton>)}</div>
      </>}
      <h3>Nguồn dữ liệu</h3>
      <p>84 bài từ <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noreferrer">Lichess Open Database</a> (CC0). Biên bản ván mẫu từ PGN Mentor qua <a href="https://github.com/rozim/ChessData/tree/master/PgnMentor" target="_blank" rel="noreferrer">ChessData</a>. Các gợi ý Stockfish 19 là kết quả phân tích có sẵn.</p>
      <p>Hình quân cờ <a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:Chess_klt45.svg">Cburnett</a> qua python-chess, giữ nguyên hình dáng theo <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>
      <button className="text-btn" onClick={()=>openHelp('notation')}>Ký hiệu cờ vua <ArrowRight/></button>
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
  const items=saved
    ?user.saved.filter(id=>byId[id])
    :all.filter(id=>{
      if(!tab)return true
      const d=due(id)
      return Boolean(d&&d<=today)
    }).sort((a,b)=>tab?due(a).localeCompare(due(b)):time(b).localeCompare(time(a)))
  const total=puzzles.filter(p=>user.done[p.id]).length
  const scores=puzzles.map(p=>user.notes[p.id]).filter(n=>typeof n?.score==='number')
  return <>
    <PageTitle title={saved?'Bài đã lưu':'Nhật ký học tập'} desc={saved?'Mở lại bài học và thế cờ đã đánh dấu.':'Tiến độ và ghi chú được lưu trên trình duyệt này.'}>
      {!saved&&<button className="btn secondary" onClick={()=>exportCSV(user)}><Download/>Xuất nhật ký CSV</button>}
    </PageTitle>
    {!saved&&<>
      <div className="stats paper">
        <div><BookOpen/><b>{lessons.filter(i=>user.done[i.id]).length}/{lessons.length}</b>Bài học</div>
        <div><Target/><b>{total}/{puzzles.length}</b>Bài tập</div>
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
