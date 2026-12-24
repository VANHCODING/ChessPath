import {createContext,useContext,useEffect,useRef} from 'react'
import {Bookmark,ChevronDown,ChevronRight,Check,Search,X,Download,BookOpen,Target,Swords,Layers} from 'lucide-react'
import {unzipSync} from 'fflate'
import course from '../data/course.json'

export const {weeks,games,extra,sets}=course
export const study = weeks.flatMap(w=>w.items)
export const lessons = study.filter(x=>x.type==='lesson')
export const puzzles = study.filter(x=>x.type==='puzzle')
export const byId=Object.assign(Object.create(null),Object.fromEntries([...study,...games,...extra].map(x=>[x.id,x])))
export const pad=n=>String(n).padStart(2,'0')
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
export const puzzleSearch=new Map(puzzles.map(p=>[p.id,norm([p.id,p.title,p.question].join(' '))]))
export const gameSearch=new Map(games.map(g=>[g.id,norm([g.title,g.id,g.head.White,g.head.Black,g.head.Site,g.head.Date].join(' '))]))
export const app=createContext(null)
export const useApp=()=>useContext(app)
export const levels={A:'Nhận diện',B:'Tính biến',C:'Vận dụng'}
export const kind={lesson:'Bài học',puzzle:'Bài tập',game:'Ván mẫu',extra:'Mở rộng'}
export const label=item=>item.type==='puzzle'?item.question:item.title
export const dateKey=(delta=0,from)=>{
  const d=from?new Date(from+'T12:00:00'):new Date()
  d.setDate(d.getDate()+delta)
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
}
export const formatDay=s=>s?.split('-').reverse().join('/')
const challenges=['B007','B005','B018','B004','B021','B092','B095','B025']
export const dailyFor=day=>byId[challenges[Math.floor(Date.parse(day)/86400000)%challenges.length]]
export const reviewStart=(user,id,today)=>user.done[id]||user.notes[id]?.start||user.notes[id]?.date||today
export const sequence=s=>s?sets[s-1]?.ids.map(id=>byId[id]):study
export const pathFor=(x,set)=>'#/hoc/'+x.id+(set?'/'+set:'')
let cachedZip=null
function sourceBytes(){
  if(!HAS_FILES||!window.sourceZip) return new Uint8Array(0)
  if(!cachedZip) cachedZip=Uint8Array.from(atob(window.sourceZip),c=>c.charCodeAt(0))
  return cachedZip
}
function download(name,content,mime='application/octet-stream'){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type:mime}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function original(path){
  if(!HAS_FILES||!window.sourceZip) return
  if(path==='CHESS.zip') return download(path,sourceBytes(),'application/zip')
  const data=unzipSync(sourceBytes(),{filter:f=>f.name===path||f.name.endsWith('/'+path)})
  const file=Object.keys(data)[0]
  if(file) download(file.split('/').pop(),data[file])
  else window.alert('Không tìm thấy tệp. Bạn có thể tải cả bộ trong Thư viện.')
}
export function exportCSV(user){
  const rows=[course.csv,...puzzles.map(p=>{
    const n=user.notes[p.id]||{}
    return [p.id,p.week,p.title,p.level,p.fen.split(' ')[1]==='w'?'Trắng':'Đen',p.question,p.fen,n.candidates,n.reply,n.score,n.error,...[1,7,30].map(d=>n['d'+d]?formatDay(n['d'+d]):'')]
  })]
  const quote=value=>'"'+String(value??'').replace(/^\s*[=+\-@]/,"'$&").replaceAll('"','""')+'"'
  download('Nhat-ky-ChessPath.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
export function IconButton({title,children,className='',type='button',...props}){
  return <button type={type} title={title} aria-label={title} className={'icon-btn '+className} {...props}>{children}</button>
}
export function Save({item}){
  const {user,update}=useApp()
  const on=user.saved.includes(item.id)
  return <IconButton className={on?'active':''} title={on?'Bỏ lưu':'Lưu bài'} aria-pressed={on} onClick={()=>update(u=>({...u,saved:on?u.saved.filter(v=>v!==item.id):[item.id,...u.saved]}))}>
    <Bookmark fill={on?'currentColor':'none'}/>
  </IconButton>
}
export function Thumb({n}){
  const i=(n-1)%12
  return <span aria-hidden="true" className="thumb" style={{backgroundPosition:(i%4)*100/3+'% '+Math.floor(i/4)*50+'%'}}/>
}
export function Select({title,value,onChange,children,icon}){
  return <label className="select">{icon}<select aria-label={title} value={value} onChange={e=>onChange(e.target.value)}>{children}</select><ChevronDown size={16}/></label>
}
export function SearchBox({value,onChange,placeholder}){
  return <label className="search"><Search size={18}/><input type="search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={e=>onChange(e.target.value)}/></label>
}
export function Dialog({title,close,children}){
  const ref=useRef(null)
  const backdrop=useRef(false)
  useEffect(()=>{
    const d=ref.current
    if(d&&!d.open)d.showModal()
    return ()=>{if(d?.open)d.close()}
  },[])
  return <dialog aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();close()}}
    onPointerDown={e=>{backdrop.current=e.target===ref.current}}
    onClick={e=>{if(backdrop.current&&e.target===ref.current)close();backdrop.current=false}}>
    <div><div className="dialog-heading"><h2>{title}</h2><IconButton title="Đóng" onClick={close}><X/></IconButton></div>{children}</div>
  </dialog>
}
export function Empty({children}){
  return <div className="empty">{children||'Không có kết quả phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.'}</div>
}
export function DownloadButton({path,children,className='btn secondary'}){
  if(!HAS_FILES)return null
  return <button className={className} onClick={()=>original(path)}><Download/>{children}</button>
}
export function ItemRow({item:x,meta,set,save=false,title=label(x)}){
  const {user}=useApp()
  const Icon={lesson:BookOpen,puzzle:Target,game:Swords,extra:Layers}[x.type]
  const done=Boolean(set?user.mixed[set]?.[x.id]:user.done[x.id])
  return <div className="item-row">
    <a href={pathFor(x,set)} aria-label={x.id+' · '+title}>
      <span className={'round '+(done?'done':'')}>{done?<Check/>:<Icon/>}</span>
      <div><small>{meta||[kind[x.type],x.id].join(' ')}</small><strong>{title}</strong></div>
      {!save&&<ChevronRight className="push" size={18}/>}
    </a>
    {save&&<Save item={x}/>}
  </div>
}
export function PageTitle({title,desc,children}){
  return <div className="page-title"><div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div>{children}</div>
}
export function Tabs({items,value,onChange}){
  return <div className="tabs" role="tablist">{items.map((name,i)=><button key={name} type="button" role="tab" aria-selected={value===i} className={value===i?'active':''} onClick={()=>onChange(i)}>{name}</button>)}</div>
}
const xrefRe=/(\b[Bb]ài\s+)(\d{3})(?:(\s*(?:và|[–-])\s*)(\d{3}))?\b|\b([VLM]\d{2}|B\d{3})\b|(Hai Xe cầu thang)/g
export function RichText({text}){
  if(!text)return null
  const out=[]
  let last=0,k=0
  for(const m of text.matchAll(xrefRe)){
    if(m.index>last)out.push(text.slice(last,m.index))
    if(m[2]){
      const a=byId['B'+m[2]]
      out.push(a?<a key={k++} className="inline-link" href={pathFor(a)}>{m[1]+m[2]}</a>:m[1]+m[2])
      if(m[3]&&m[4]){
        out.push(m[3])
        const b=byId['B'+m[4]]
        out.push(b?<a key={k++} className="inline-link" href={pathFor(b)}>{m[4]}</a>:m[4])
      }
    }else if(m[5]){
      const g=byId[m[5]]
      out.push(g?<a key={k++} className="inline-link" href={pathFor(g)}>{m[5]}</a>:m[5])
    }else{
      const ex=byId.M01
      out.push(ex?<a key={k++} className="inline-link" href={pathFor(ex)}>{m[6]}</a>:m[6])
    }
    last=m.index+m[0].length
  }
  if(last<text.length)out.push(text.slice(last))
  return out
}
export function WeekGuide({week}){
  const {view,setView}=useApp()
  const guide=week.guide
  if(!guide)return null
  return <details className="week-guide" open={!!view.guides?.[week.n]} onToggle={e=>{
    const visible=e.currentTarget.open
    if(visible!==!!view.guides?.[week.n])setView(v=>({...v,guides:{...v.guides,[week.n]:visible}}))
  }}>
    <summary>{guide.title}</summary>
    {guide.steps.map(step=><section key={step.title}>
      <strong>{step.title}</strong>
      <p><RichText text={step.text}/></p>
      {step.answer&&<details><summary>Đối chiếu sau khi thử</summary><p><RichText text={step.answer}/></p></details>}
    </section>)}
  </details>
}
