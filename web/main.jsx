import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {roles,statuses} from '../roles.mjs';
import {barcode128} from './barcode.js';
import './style.css';

const role=roles[__CABINET__];
const API=(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/,'');
const sessionKey='pochta:'+role.key;
const date=new Intl.DateTimeFormat('uz-UZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tashkent'});
const fields=[['recipient','Qabul qiluvchi',80],['city','Boradigan shahar',60],['address','Yetkazish manzili',160]];
document.title=role.name+' kabineti | Pochta Markazi';

async function request(path,{token,body,method='GET'}={}){
  const response=await fetch(API+'/api/'+path,{
    method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined
  });
  if(!response.ok){
    const error=await response.json().catch(()=>({}));
    throw Object.assign(new Error(error.error || 'So‘rov bajarilmadi.'),{status:response.status});
  }
  return response.json();
}

function Modal({title,close,children}){
  const ref=useRef();
  useEffect(()=>{ref.current.showModal();},[]);
  return <dialog ref={ref} onCancel={close} aria-label={title}>
    <div className="dialog-head"><h2>{title}</h2><button type="button" className="close" onClick={close} aria-label="Yopish">×</button></div>
    {children}
  </dialog>;
}

function Badge({stage}){return <span className={'badge s'+stage}><b/>{statuses[stage]}</span>;}

function App(){
  const [token,setToken]=useState(()=>sessionStorage.getItem(sessionKey) || '');
  const [rows,setRows]=useState([]);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [creating,setCreating]=useState(false);
  const [detail,setDetail]=useState(null);
  const readVersion=useRef(0);

  function updateToken(value){
    if(value) sessionStorage.setItem(sessionKey,value);
    else sessionStorage.removeItem(sessionKey);
    readVersion.current++;
    setToken(value);
    setRows([]);
    setDetail(null);
    setCreating(false);
  }

  async function refresh(current=token){
    const version=++readVersion.current;
    try {
      const shipments=await request('shipments',{token:current});
      if(version===readVersion.current) setRows(shipments);
    } catch(error){
      if(version!==readVersion.current) return;
      if(error.status===401) updateToken('');
      setMessage(error.message);
    }
  }

  useEffect(()=>{
    if(!token) return;
    refresh(token);
    const timer=setInterval(()=>{if(!document.hidden) refresh(token);},15000);
    const focus=()=>refresh(token);
    window.addEventListener('focus',focus);
    return ()=>{
      readVersion.current++;
      clearInterval(timer);
      window.removeEventListener('focus',focus);
    };
  },[token]);

  async function perform(action){
    setBusy(true);
    setMessage('');
    try {await action();}
    catch(error){
      if(error.status===401 && token) updateToken('');
      setMessage(error.message);
    } finally {setBusy(false);}
  }

  function login(event){
    event.preventDefault();
    const form=Object.fromEntries(new FormData(event.currentTarget));
    return perform(async()=>{
      const result=await request('login',{method:'POST',body:{...form,phone:form.phone.trim(),role:role.key}});
      updateToken(result.token);
    });
  }
  function create(event){
    event.preventDefault();
    const form=Object.fromEntries(new FormData(event.currentTarget));
    return perform(async()=>{
      const row=await request('shipments',{method:'POST',token,body:{...form,weight:Number(form.weight)}});
      setCreating(false);
      setFilter('');
      setQuery('');
      await refresh();
      setMessage('Jo‘natma yaratildi. '+row.id);
    });
  }
  function advance(row){
    return perform(async()=>{
      const updated=await request('advance',{method:'POST',token,body:{id:row.id,stage:row.stage}});
      await refresh();
      if(role.key==='intake') setDetail(updated);
      setMessage(updated.id+' · '+statuses[updated.stage]);
    });
  }
  function scan(event){
    event.preventDefault();
    const code=String(new FormData(event.currentTarget).get('code')).trim().toUpperCase();
    const row=rows.find(item=>item.id===code);
    if(row){
      event.currentTarget.reset();
      setDetail(row);
    } else setMessage('Bu kabinetda ushbu shtrix-kod topilmadi.');
  }

  const visible=rows.filter(row=>(filter==='' || row.stage===Number(filter)) &&
    [row.id,row.recipient,row.city].some(value=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const scanner=['sorter','courier'].includes(role.key);
  return <>
    <aside><div className="brand"><span className="logo" aria-hidden="true">PM</span><div>Pochta Markazi<small>{role.name} kabineti</small></div></div></aside>
    <main>
      <header><div className="crumb">{role.name} kabineti</div>{token && <button className="action" disabled={busy} onClick={()=>perform(async()=>{
        try {await request('logout',{token,method:'POST'});}
        finally {updateToken('');}
      })}>Chiqish</button>}</header>
      <div className="content">
        <section className="hero"><div><h1>{role.name} kabineti</h1><p>{role.intro}</p></div>
          {token && role.key==='customer' && <button className="primary" onClick={()=>setCreating(true)}>Yangi jo‘natma</button>}
        </section>
        {!token ? <section className="panel auth-panel">
          <h2>Kabinetga kirish</h2><form onSubmit={login}>
            <label>Telefon raqami<input name="phone" type="tel" placeholder="+998…" autoComplete="username" required/></label>
            <label>Parol<input name="password" type="password" autoComplete="current-password" required maxLength={128}/></label>
            <button className="primary" disabled={busy}>Kirish</button>
          </form>
        </section> : <section className="panel auth-panel">
          <div className="panel-head"><div><h2>{role.key==='customer'?'Mening jo‘natmalarim':'Jo‘natmalar'}</h2><p>{rows.length} ta jo‘natma</p></div>
            <div className="filters">
              <label className="search"><input type="search" aria-label="Qidirish" placeholder="Kod, ism yoki shahar" value={query} onChange={e=>setQuery(e.target.value)}/></label>
              <select aria-label="Holat" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Barcha holatlar</option>
                {role.stages.map(stage=><option key={stage} value={stage}>{statuses[stage]}</option>)}
              </select>
            </div>
          </div>
          {scanner && <form className="scan" onSubmit={scan}><label htmlFor="code">Shtrix-kod skaneri</label><div>
            <input id="code" name="code" autoComplete="off" placeholder="PM-…" required maxLength={30}/><button className="primary">Ochish</button>
          </div></form>}
          <div className="table-wrap"><table><thead><tr><th>Kuzatuv kodi</th><th>Qabul qiluvchi</th><th>Yo‘nalish</th><th>Holat</th><th>Amallar</th></tr></thead><tbody>
            {visible.map(row=><tr key={row.id}><td><strong>{row.id}</strong></td><td>{row.recipient}</td><td>{row.city}</td><td><Badge stage={row.stage}/></td>
              <td><button className="action" onClick={()=>setDetail(row)}>Tafsilotlar</button>
                {role.actions?.[row.stage] && <button className="action" disabled={busy} onClick={()=>advance(row)}>{role.actions[row.stage]}</button>}</td>
            </tr>)}
            {visible.length===0 && <tr><td colSpan="5" className="empty">Jo‘natma topilmadi.</td></tr>}
          </tbody></table></div>
        </section>}
      </div>
    </main>
    {creating && <Modal title="Yangi jo‘natma" close={()=>setCreating(false)}><form onSubmit={create}>
      {fields.map(([name,label,max])=><label key={name}>{label}<input name={name} required maxLength={max}/></label>)}
      <label>Og‘irligi (kg)<input name="weight" type="number" min="0.01" max="1000" step="0.01" required/></label>
      <button className="primary" disabled={busy}>Yaratish</button>
    </form></Modal>}
    {detail && <Modal title="Jo‘natma tafsilotlari" close={()=>setDetail(null)}><div id="details">
      <p><strong>{detail.id}</strong> <Badge stage={detail.stage}/></p>
      <p>{detail.recipient} · {detail.city}, {detail.address}</p><p>{detail.weight} kg</p>
      <h3>Holatlar tarixi</h3>
      <ol>{detail.history.map((time,stage)=><li key={stage}>{statuses[stage]} · {date.format(time)}</li>)}</ol>
      {role.key==='intake' && detail.stage>0 && <>
        <div id="label-print" className="postal-label"><strong>Pochta Markazi</strong>
          <div dangerouslySetInnerHTML={{__html:barcode128(detail.id)}}/><strong>{detail.id}</strong>
        </div><button className="action" onClick={()=>window.print()}>Yorliqni chop etish</button>
      </>}
      {role.key==='courier' && detail.stage===4 && <a className="action map-link" target="_blank" rel="noreferrer" href={'https://yandex.com/maps/?text='+encodeURIComponent(detail.city+', '+detail.address)}>Yandex Maps’da ochish</a>}
    </div></Modal>}
    {message && <div id="toast" role="status">{message} <button className="action" onClick={()=>setMessage('')} aria-label="Xabarni yopish">×</button></div>}
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
