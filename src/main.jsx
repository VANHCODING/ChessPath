import {useState,useEffect,useRef,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {Map,Target,Swords,LibraryBig,NotebookPen,Flame,Bookmark,ChevronDown,BookOpen,Check,Settings2,ChartNoAxesColumn} from 'lucide-react'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/be-vietnam-pro/800.css'
import logo from '../assets/logo.svg'
import avatar from '../assets/avatar.svg'
import {app,useApp,dateKey,byId,sets,pad,Dialog} from './core'
import {Home} from './home'
import {Studio} from './studio'
import {Practice,Games,Library,Journal,Mixed,Help} from './collections'
import './style.css'

const tabs=[['','Lộ trình',Map],['luyen-tap','Luyện tập',Target],['van-mau','Ván mẫu',Swords],['thu-vien','Thư viện',LibraryBig],['nhat-ky','Nhật ký',NotebookPen]]
const key='chesspath.vi.v1'
const themes=['violet','forest','wood','blue']
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v)
const isDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&dateKey(0,v)===v
function loadNotes(notes){
  if(!isObj(notes))return {}
  return Object.fromEntries(Object.entries(notes).filter(([,n])=>isObj(n)).map(([id,n])=>{
    const note={...n}
    for(const k of ['date','start','d1','d7','d30'])if(!isDay(note[k]))delete note[k]
    for(const k of ['candidates','reply','error'])if(typeof note[k]!=='string')delete note[k]
    if(![0,1,2,3].includes(note.score))delete note.score
    return [id,note]
  }))
}
function load(){
  const initial={notes:{},done:{},saved:[],activity:[],theme:'violet',mixed:{},name:'',last:''}
  try{
    const raw=JSON.parse(localStorage.getItem(key))
    if(!isObj(raw))return initial
    return {
      notes:loadNotes(raw.notes),
      done:isObj(raw.done)?Object.fromEntries(Object.entries(raw.done).filter(([,day])=>isDay(day))):{},
      saved:Array.isArray(raw.saved)?[...new Set(raw.saved.filter(x=>typeof x==='string'))]:[],
      activity:Array.isArray(raw.activity)?raw.activity.filter(isDay):[],
      theme:themes.includes(raw.theme)?raw.theme:'violet',
      mixed:isObj(raw.mixed)?raw.mixed:{},
      name:typeof raw.name==='string'?raw.name.slice(0,30):'',
      last:typeof raw.last==='string'?raw.last:''
    }
  }catch{return initial}
}
function Header({route}){
  const {user,update,openHelp,today}=useApp()
  const [menu,setMenu]=useState(false)
  const [settings,show]=useState(false)
  const panel=useRef(null)
  useEffect(()=>{
    if(!menu)return
    const onPointer=e=>{if(!panel.current?.contains(e.target))setMenu(false)}
    const onKey=e=>{if(e.key==='Escape')setMenu(false)}
    document.addEventListener('pointerdown',onPointer)
    document.addEventListener('keydown',onKey)
    return ()=>{document.removeEventListener('pointerdown',onPointer);document.removeEventListener('keydown',onKey)}
  },[menu])
  const streak=useMemo(()=>{
    const days=new Set(user.activity)
    let count=0,delta=days.has(today)?0:-1
    while(days.has(dateKey(delta-count)))count++
    return count
  },[user.activity,today])
  return <header><div className="wrap top">
    <a href="#/" className="brand" aria-label="ChessPath"><img src={logo} alt=""/><span>Chess<em>Path</em></span></a>
    <nav>{tabs.map(([path,name,Icon])=><a key={path} href={'#/'+path} aria-current={route===path?'page':undefined}><Icon/>{name}</a>)}</nav>
    <div className="user-tools">
      <a className="streak" href="#/nhat-ky" title="Chuỗi ngày hoàn thành bài"><Flame/>{streak} ngày</a>
      <a className={'icon-btn'+(route==='da-luu'?' active':'')} href="#/da-luu" title="Bài đã lưu" aria-label="Bài đã lưu"><Bookmark/></a>
      <div className="profile" ref={panel}>
        <button className="avatar" aria-label="Hồ sơ học tập" aria-expanded={menu} onClick={()=>setMenu(!menu)}><img src={avatar} alt=""/><ChevronDown size={16}/></button>
        {menu&&<div className="menu paper" onClick={()=>setMenu(false)}>
          <strong>{user.name||'Hồ sơ học tập'}</strong>
          <a href="#/nhat-ky"><ChartNoAxesColumn/>Tiến độ học</a>
          <a href="#/da-luu"><Bookmark/>Bài đã lưu</a>
          <button onClick={()=>show(true)}><Settings2/>Tùy chỉnh</button>
          <button onClick={()=>openHelp('notation')}><BookOpen/>Ký hiệu cờ vua</button>
        </div>}
      </div>
    </div>
    {settings&&<Dialog title="Tùy chỉnh" close={()=>show(false)}>
      <form className="settings" onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        update(u=>({...u,name:data.get('name').trim(),theme:data.get('theme')}))
        show(false)
      }}>
        <label className="field">Tên của bạn<input name="name" defaultValue={user.name} maxLength={30}/></label>
        <label className="field">Màu bàn cờ<select name="theme" defaultValue={user.theme}><option value="violet">Tím oải hương</option><option value="forest">Xanh lá</option><option value="wood">Gỗ sáng</option><option value="blue">Xanh dương</option></select></label>
        <button className="btn primary"><Check/>Lưu</button>
      </form>
    </Dialog>}
  </div></header>
}
function App(){
  const [today,setToday]=useState(()=>dateKey())
  useEffect(()=>{
    let timer
    function refresh(){
      clearTimeout(timer)
      const now=new Date()
      setToday(dateKey())
      timer=setTimeout(refresh,now.setHours(24,0,0,0)-Date.now()+50)
    }
    refresh()
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
  },[])
  const [user,update]=useState(load)
  const [error,setError]=useState(false)
  const [hash,setHash]=useState(location.hash)
  const [view,setView]=useState({})
  const [help,openHelp]=useState(null)
  const from=useRef(null)
  const scrolls=useRef({})
  const prevHash=useRef(location.hash||'#/')
  const [,route='',id,setNum,mode]=hash.split('/')
  const item=byId[id]
  const quiz=sets[+id-1]
  const set=sets[+setNum-1]?.ids.includes(id)?+setNum:0
  const student=route==='hoc'&&item
  const active=student?item.type==='game'?'van-mau':item.type==='extra'?'thu-vien':set||item.type==='puzzle'?'luyen-tap':'':route==='de'?'luyen-tap':route
  useEffect(()=>{
    try{localStorage.setItem(key,JSON.stringify(user))}catch{setError(true)}
  },[user])
  useEffect(()=>{
    history.scrollRestoration='manual'
    function navigate(){
      const prev=prevHash.current
      const next=location.hash||'#/'
      if(!prev.startsWith('#/hoc/')){
        scrolls.current[prev]=scrollY
        if(next.startsWith('#/hoc/'))from.current=prev
      }
      prevHash.current=next
      setHash(location.hash);openHelp(null)
    }
    addEventListener('hashchange',navigate)
    return ()=>removeEventListener('hashchange',navigate)
  },[])
  useEffect(()=>{
    window.scrollTo(0,scrolls.current[hash||'#/']||0)
    const pageTitle=student
      ?(set>0?'Bài '+(sets[set-1].ids.indexOf(item.id)+1)+' · Đề trộn '+pad(set):item.title)
      :route==='de'&&quiz?'Đề trộn '+pad(quiz.n)
      :(tabs.find(t=>t[0]===active)?.[1]||'Bài đã lưu')
    document.title=pageTitle+' · ChessPath'
  },[hash])
  const back=def=>{location.hash=from.current||def}
  const complete=(item,n)=>update(u=>({...u,
    done:{...u.done,[item.id]:u.done[item.id]||today},
    mixed:n?{...u.mixed,[n]:{...u.mixed[n],[item.id]:today}}:u.mixed,
    activity:[...new Set([...u.activity,today])]
  }))
  return <app.Provider value={{user,update,complete,openHelp,view,setView,back,origin:from.current,today}}>
    <Header route={active}/>
    {error&&<p role="alert">Trình duyệt đang chặn lưu tiến độ. Hãy xuất nhật ký trước khi đóng trang.</p>}
    <main className="wrap" key={hash}>
      {student?<Studio item={item} set={set} solved={mode==='giai'}/>:
      route==='de'&&quiz?<Mixed quiz={quiz}/>:
      route==='van-mau'?<Games/>:route==='luyen-tap'?<Practice/>:route==='thu-vien'?<Library/>:
      route==='nhat-ky'||route==='da-luu'?<Journal saved={route==='da-luu'}/>:<Home/>}
    </main>
    {help&&<Help topic={help} close={()=>openHelp(null)}/>}
  </app.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
