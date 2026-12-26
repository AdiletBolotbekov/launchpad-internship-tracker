import React, {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './styles.css'

const stages=['Saved','Applied','Interview','Offer','Closed'] as const
type Status=typeof stages[number]
type Draft={company:string;role:string;location:string;status:Status;applied:string|null;deadline:string|null;notes:string}
type Application=Draft&{id:number}
const empty:Draft={company:'',role:'',location:'',status:'Saved',applied:null,deadline:null,notes:''}
const dateLocal=()=>new Date().toLocaleDateString('en-CA')
const formatted=(v:string|null)=>v?new Date(v+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'—'
const daysUntil=(v:string|null)=>v?Math.round((new Date(v+'T12:00:00').getTime()-new Date(dateLocal()+'T12:00:00').getTime())/86400000):Infinity

async function request<T>(path:string, options?:RequestInit):Promise<T>{
 const response=await fetch('/api/'+path,{...options,headers:{'Content-Type':'application/json',...options?.headers}})
 if(!response.ok)throw new Error(response.status===422?'Check required fields and dates.':'Request failed. Please try again.')
 return response.status===204?undefined as T:response.json()
}

function App(){
 const [items,setItems]=useState<Application[]>([])
 const [search,setSearch]=useState('')
 const [filter,setFilter]=useState<Status|'All'>('All')
 const [page,setPage]=useState<'board'|'list'>('board')
 const [draft,setDraft]=useState<Draft|null>(null)
 const [editing,setEditing]=useState<number|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [loading,setLoading]=useState(true)
 const [deleteConfirm,setDeleteConfirm]=useState(false)
 useEffect(()=>{request<Application[]>('applications').then(setItems).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[])
 const open=(item?:Application)=>{setError('');setEditing(item?.id??null);setDraft(item?{company:item.company,role:item.role,location:item.location,status:item.status,applied:item.applied,deadline:item.deadline,notes:item.notes}: {...empty});setDeleteConfirm(false)}
 const save=async(e:React.FormEvent)=>{e.preventDefault();if(!draft||busy)return;setBusy(true);setError('');try{const saved=await request<Application>(editing?'applications/'+editing:'applications',{method:editing?'PUT':'POST',body:JSON.stringify(draft)});setItems(old=>editing?old.map(x=>x.id===editing?saved:x):[saved,...old]);setDraft(null)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const remove=async()=>{setBusy(true);try{await request('applications/'+editing,{method:'DELETE'});setItems(old=>old.filter(x=>x.id!==editing));setDraft(null)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const filtered=items.filter(x=>(filter==='All'||x.status===filter)&&[x.company,x.role,x.location,x.notes].join(' ').toLowerCase().includes(search.toLowerCase()))
 const due=items.filter(x=>x.deadline&&x.status!=='Closed'&&daysUntil(x.deadline)<=7).sort((a,b)=>daysUntil(a.deadline)-daysUntil(b.deadline))
 return <div className="shell">
 <aside className="sidebar"><a className="brand" href="#"><span className="logo">↗</span><span>launchpad<span className="brand-label">CAREER WORKSPACE</span></span></a><div className="navlabel">WORKSPACE</div><button className={page==='board'?'active':''} onClick={()=>setPage('board')}>▦ &nbsp; Pipeline</button><button className={page==='list'?'active':''} onClick={()=>setPage('list')}>☷ &nbsp; All applications</button><div className="sidebar-bottom"><div className="green-dot"/> Demo workspace<br/><small>Fictional sample data</small></div></aside>
 <main><header><div><div className="eyebrow">YOUR CAREER / APPLICATIONS</div><h1>Make your next move.</h1><p>Track opportunities and stay ahead of deadlines.</p></div><button className="primary" onClick={()=>open()}>＋ New application</button></header>
 <section className="stats" aria-label="Summary">{[['Total applications',items.length,'◎'],['In progress',items.filter(x=>x.status==='Applied'||x.status==='Interview').length,'↗'],['Interviews',items.filter(x=>x.status==='Interview').length,'◫'],['Offers',items.filter(x=>x.status==='Offer').length,'✦']].map(([label,count,icon])=><div className="stat" key={label}><div>{label}<span>{icon}</span></div><strong>{count}</strong><small>{label==='Offers'?'A milestone worth celebrating':'Current pipeline'}</small></div>)}</section>
 <section className="deadline"><div className="deadline-title"><div className="clock">◷</div><div><h2>Next up</h2><span>{due.length} upcoming or overdue follow-ups</span></div></div><div className="due-list">{due.length?due.slice(0,3).map(a=><button key={a.id} className="due-chip" onClick={()=>open(a)}><strong>{a.company}</strong><span className={daysUntil(a.deadline)<0?'late':''}>{daysUntil(a.deadline)<0?'Overdue':daysUntil(a.deadline)===0?'Today':formatted(a.deadline)} →</span></button>):<span>You're all caught up.</span>}</div></section>
 <div className="toolbar"><div><h2>{page==='board'?'Your pipeline':'All applications'}</h2><small>{filtered.length} opportunities</small></div><div className="controls"><label className="search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search applications…" aria-label="Search applications"/></label><select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value as Status|'All')}><option>All</option>{stages.map(s=><option key={s}>{s}</option>)}</select><a className="export" href="/api/export">↓ CSV</a></div></div>
 {error&&!draft&&<p role="alert" className="error">{error}</p>}
 {loading?<p>Loading your pipeline…</p>:page==='board'?<div className="board">{stages.filter(s=>filter==='All'||filter===s).map(s=><section className="column" key={s}><div className="column-title"><span className={'dot '+s.toLowerCase()}/>{s}<span className="count">{filtered.filter(x=>x.status===s).length}</span></div>{filtered.filter(x=>x.status===s).map(x=><button className="card" key={x.id} onClick={()=>open(x)}><div className="company-avatar">{x.company.slice(0,1)}</div><strong>{x.company}</strong><span>{x.role}</span><small>{x.location||'Location not specified'}</small><div className="card-bottom"><span>◷ {formatted(x.deadline)}</span><span>→</span></div></button>)}{!filtered.some(x=>x.status===s)&&<div className="empty">No applications</div>}</section>)}</div>:<div className="table-wrap"><table><thead><tr><th>Company / role</th><th>Status</th><th>Location</th><th>Applied</th><th>Follow-up</th></tr></thead><tbody>{filtered.map(x=><tr key={x.id}><td><button className="text-button" onClick={()=>open(x)}>{x.company}<small>{x.role}</small></button></td><td><span className={'badge '+x.status.toLowerCase()}>{x.status}</span></td><td>{x.location}</td><td>{formatted(x.applied)}</td><td>{formatted(x.deadline)}</td></tr>)}</tbody></table>{!filtered.length&&<p className="empty">No matching applications</p>}</div>}
 <footer>Launchpad • Internship portfolio demo • Local data storage</footer></main>
 {draft&&<div className="overlay" onClick={e=>{if(e.target===e.currentTarget&&!busy)setDraft(null)}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-heading"><div className="modal-head"><h2 id="form-heading">{editing?'Edit application':'New application'}</h2><button aria-label="Close" disabled={busy} onClick={()=>setDraft(null)}>×</button></div><form onSubmit={save}>
 <label>Company<input autoFocus required maxLength={120} value={draft.company} onChange={e=>setDraft({...draft,company:e.target.value})}/></label><label>Role<input required maxLength={120} value={draft.role} onChange={e=>setDraft({...draft,role:e.target.value})}/></label><label>Location<input value={draft.location} maxLength={150} onChange={e=>setDraft({...draft,location:e.target.value})}/></label>
 <label>Status<select aria-label="Status" value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as Status})}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><div className="form-grid"><label>Applied date<input type="date" value={draft.applied||''} onChange={e=>setDraft({...draft,applied:e.target.value||null})}/></label><label>Deadline / follow-up<input type="date" value={draft.deadline||''} onChange={e=>setDraft({...draft,deadline:e.target.value||null})}/></label></div><label>Notes<textarea rows={4} maxLength={3000} value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})}/></label>{error&&<p role="alert" className="error">{error}</p>}<div className="actions">{editing&&<button type="button" className="danger" disabled={busy} onClick={()=>deleteConfirm?remove():setDeleteConfirm(true)}>{deleteConfirm?'Confirm delete':'Delete'}</button>}<button type="button" onClick={()=>setDraft(null)} disabled={busy}>Cancel</button><button type="submit" className="primary" disabled={busy}>{busy?'Saving…':'Save application'}</button></div></form></section></div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
