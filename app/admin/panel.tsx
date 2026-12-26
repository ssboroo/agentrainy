"use client";

import { useEffect, useState, useCallback, useRef, type FormEvent } from "react";
import { KeyRound, LogOut, RotateCw, Plus, Search } from "lucide-react";
import type { inventory } from "@/lib/license-admin";
import { PERIODS } from "@/lib/pricing";
import { Diagnostics } from "./diagnostics";
import { LicenseForm } from "./license-form";

type Row = Awaited<ReturnType<typeof inventory>>[number];
const card = "rounded-3xl bg-white border border-white shadow-lg shadow-blue-900/5";
const field = "rounded-xl border border-slate-200 bg-white px-4 py-3 focus:outline-blue-600";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60";
const states = ["Идэвхтэй","Идэвхжүүлээгүй","Дууссан","Цуцалсан","Тодорхойгүй"];
const colors = ["bg-emerald-50 text-emerald-800","bg-blue-50 text-blue-800","bg-amber-50 text-amber-900","bg-rose-50 text-rose-800","bg-slate-100"];
function status(r:Row, now:number) {
  if (r.revoked) return 3;
  if (r.expires && r.expires <= now) return 2;
  return r.devices == null ? 4 : r.devices > 0 ? 0 : 1;
}
function date(seconds:number|null) {
  return seconds ? new Date(seconds*1000).toLocaleDateString("sv-SE",{timeZone:"Asia/Ulaanbaatar"}) : "—";
}
async function call(action:string,password?:FormDataEntryValue|null) {
  return fetch("/api/admin/licenses",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,password}),redirect:"error",cache:"no-store"});
}

export function Panel({initial,enabled,native,qpay}:{initial:number;enabled:boolean;native:boolean;qpay:boolean}) {
  const [expires,setExpires]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function login(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form=e.currentTarget;
    const password=new FormData(form).get("password");
    form.reset();
    setBusy(true);
    setError("");
    try {
      const res=await call("login",password);
      const data=await res.json();
      if(res.ok && data.expires) setExpires(data.expires);
      else setError(data.error || "Нэвтэрч чадсангүй.");
    } catch { setError("Холболтоо шалгана уу."); }
    finally {setBusy(false);}
  }
  const close=useCallback(()=>setExpires(0),[]);
  useEffect(()=>{
    if(!expires) return;
    const timer=setTimeout(close,Math.max(0,expires-Date.now()));
    const restore=(e:PageTransitionEvent)=>{if(e.persisted) location.reload();};
    window.addEventListener("pageshow",restore);
    return ()=>{clearTimeout(timer);window.removeEventListener("pageshow",restore);};
  },[expires,close]);
  return expires ? <Dashboard native={native} qpay={qpay} close={close}/> :
    <form onSubmit={login} className={card+" mx-auto mt-[10vh] max-w-md space-y-6 p-8 sm:p-10"}>
      <KeyRound className="rounded-2xl bg-blue-50 p-3 text-blue-600" size={52}/>
      <div><p className="text-xs font-bold tracking-widest text-blue-700">RAINY STUDIO · АДМИН</p>
      <h1 className="mt-2 text-2xl font-extrabold">Лицензийн удирдлага</h1></div>
      <label className="block text-sm font-semibold">Админ нууц үг
        <input className={field+" mt-2 w-full text-base"} name="password" required type="password" autoComplete="current-password"/>
      </label>
      {(!enabled||error) && <p role="alert" className="text-red-700">{error||"Лицензийн сервер тохируулаагүй байна."}</p>}
      <button className={primary+" w-full"} disabled={!enabled||busy}>{busy?"Шалгаж байна…":"Нэвтрэх"}</button>
    </form>;
}

function Dashboard({native,qpay,close}:{native:boolean;qpay:boolean;close:()=>void}) {
  const [rows,setRows]=useState<Row[]>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(native);
  const [show,setShow]=useState(!native);
  const [query,search]=useState("");
  const [product,choose]=useState("");
  const [filter,select]=useState("");
  const [now,tick]=useState(0);
  const seq=useRef(0);
  const refresh=useCallback(async()=>{
    if(!native) return;
    const id=++seq.current;
    setBusy(true);
    setError("");
    try {
      const res=await call("list");
      const data=await res.json();
      if(id!==seq.current) return;
      if(res.status===401) return close();
      if(!res.ok) setError(data.error||"Дахин оролдоно уу.");
      else {setRows(data.rows);tick(Date.now()/1000);}
    } catch {setError("Сервертэй холбогдож чадсангүй.");}
    finally {if(id===seq.current) setBusy(false);}
  },[native,close]);
  useEffect(()=>{
    const start=setTimeout(refresh,0);
    const interval=setInterval(()=>{if(!document.hidden) void refresh();},60000);
    return ()=>{clearTimeout(start);clearInterval(interval);};
  },[refresh]);
  async function logout(){
    try {
      if((await call("logout")).ok) return close();
    } catch {}
    setError("Гарч чадсангүй. Холболтоо шалгаад дахин оролдоно уу.");
  }
  const matches=rows.filter(r=>(!product||r.product===product)&&
    [r.name,r.email,r.key].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
  const visible=matches.filter(r=>!filter||states[status(r,now)]===filter);
  return <div className="space-y-5 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-extrabold">Лицензийн хяналт</h1>
        <p className="mt-2 text-slate-600">QPay · {qpay?"Тохиргоо бүртгэгдсэн":"Тохиргоо дутуу"}</p></div>
      <div className="flex items-center gap-4">
        {native && <button className={primary} onClick={()=>setShow(!show)}><Plus size={17}/>{show?"Хаах":"Лиценз үүсгэх"}</button>}
        <button className="flex items-center gap-2 font-semibold" onClick={logout}><LogOut size={16}/>Гарах</button>
      </div>
    </div>
    {show&&<div className={card+" mx-auto max-w-xl p-6"}><LicenseForm enabled refresh={refresh}/></div>}
    {error&&<p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">{error}</p>}
    {native&&<>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {["",...states.slice(0,4)].map((s,i)=><button key={s} onClick={()=>select(s)} aria-pressed={s===filter}
          className={card+" p-4 text-left "+(s===filter?"ring-2 ring-blue-600":"hover:ring-1 hover:ring-blue-300")}>
          <span className="text-xs font-semibold text-slate-600">{s||"Нийт лиценз"}</span>
          <strong className="mt-2 block text-3xl">{!now?"—":i?matches.filter(r=>status(r,now)===i-1).length:matches.length}</strong>
        </button>)}
      </div>
      <section className={card+" overflow-hidden"}>
        <div className="flex flex-wrap items-center gap-3 p-5">
          <label className="relative min-w-0 grow basis-64"><Search className="absolute left-3 top-3 text-slate-400" size={18}/>
            <input type="search" aria-label="Лиценз хайх" placeholder="Нэр, имэйл, түлхүүрээр хайх" value={query}
              onChange={e=>search(e.target.value)} className={field+" w-full pl-10!"}/></label>
          <select className={field} aria-label="Программ" value={product} onChange={e=>choose(e.target.value)}>
            <option value="">Бүх программ</option><option value="rainydive">RAINYDIVE</option><option value="rainy-lens">RAINY LENS</option>
          </select>
          <button className="flex items-center gap-2 p-2 font-semibold text-blue-700" disabled={busy} onClick={refresh}><RotateCw size={16} className={busy?"animate-spin":""}/>Шинэчлэх</button>
        </div>
        <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left">
          <thead className="bg-slate-50 text-xs text-slate-600"><tr>{["Хэрэглэгч","Программ","Төлөв","Төхөөрөмж","Үүссэн","Дуусах","Түлхүүр"].map(h=><th key={h} className="p-4">{h}</th>)}</tr></thead>
          <tbody>{visible.map(r=><tr key={r.key} className="border-t border-slate-100 hover:bg-slate-50">
            <td className="max-w-60 truncate p-4 font-semibold" title={r.name+" "+r.email}>{r.name||r.email||"—"}
              {r.email!==r.name&&<div className="truncate font-normal">{r.email}</div>}
              <div className="text-xs font-normal text-slate-500">{r.qpay?"QPay":"Бусад"}</div></td>
            <td className="p-4 font-bold">{r.product==="rainydive"?"RAINYDIVE":"RAINY LENS"}<div className="font-normal">{PERIODS.find(p=>p.id===r.plan)?.label||r.plan}</div></td>
            <td className="p-4"><span className={"rounded-full px-3 py-1.5 text-xs font-semibold "+colors[status(r,now)]}>{states[status(r,now)]}</span></td>
            <td className="p-4">{r.devices??"—"} / {r.max||"—"}</td>
            <td className="p-4">{date(r.created)}</td><td className="p-4">{date(r.expires)}</td>
            <td className="p-4"><details><summary className="cursor-pointer font-mono text-blue-700">•••• {r.key.slice(-4)}</summary><code className="select-all">{r.key}</code></details></td>
          </tr>)}</tbody>
        </table></div>
        {!visible.length&&!error&&<p role="status" className="p-10 text-center">{busy?"Уншиж байна…":"Илэрц олдсонгүй."}</p>}
        <p className="border-t border-slate-100 p-5 text-xs text-slate-600">{visible.length} илэрц · Программ тус бүрийн сүүлийн 200 лиценз · Улаанбаатарын цаг · Минут тутам шинэчлэгдэнэ</p>
      </section>
      <Diagnostics/>
    </>}
  </div>;
}
