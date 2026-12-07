import {useCallback,useEffect,useState,type FormEvent} from "react";
type Org={id:string;name:string;role:string};
type Metric={windowDays:number;totalObservations:number;compliantObservations:number;failedObservations:number;achievedPercent:number|null;allowedFailures:number;remainingFailures:number;errorBudgetRemainingPercent:number;status:"no_data"|"met"|"at_risk"|"breached"};
type Objective={_id:string;name:string;signal:"freshness"|"quality";targetPercent:number;windowDays:number;ownerTeam:string;enabled:boolean;metrics:Metric};
export function SloWorkspace({token,organizations}:{token:string;organizations:Org[]}){
 const [organizationId,setOrganizationId]=useState(organizations[0]?.id??"");
 const [items,setItems]=useState<Objective[]>([]);
 const [name,setName]=useState("Critical dataset freshness");
 const [signal,setSignal]=useState<"freshness"|"quality">("freshness");
 const [target,setTarget]=useState("99");
 const [windowDays,setWindowDays]=useState("30");
 const [ownerTeam,setOwnerTeam]=useState("Data Platform");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const canWrite=["owner","admin","data_engineer","data_steward"].includes(organizations.find(org=>org.id===organizationId)?.role??"");
 const api=useCallback(async(path:string,options:RequestInit={})=>{
  const response=await fetch(`${import.meta.env.VITE_API_URL??"http://localhost:4000/api/v1"}${path}`,{...options,headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`,...options.headers}});
  const data=response.status===204?{}:await response.json();
  if(!response.ok)throw new Error(data.error?.message??"Reliability objective request failed.");
  return data;
 },[token]);
 const load=useCallback(async()=>{if(!organizationId)return;try{const data=await api(`/organizations/${organizationId}/slo-objectives`);setItems(data.items);}catch(error){setMessage(error instanceof Error?error.message:"Unable to load SLO objectives.");}},[api,organizationId]);
 useEffect(()=>{if(!organizationId&&organizations[0])setOrganizationId(organizations[0].id);},[organizations,organizationId]);
 useEffect(()=>{void load();},[load]);
 async function create(event:FormEvent){event.preventDefault();setBusy(true);setMessage("");try{await api(`/organizations/${organizationId}/slo-objectives`,{method:"POST",body:JSON.stringify({name,signal,targetPercent:Number(target),windowDays:Number(windowDays),datasetIds:[],ownerTeam,enabled:true})});setMessage("Reliability objective created. Metrics are calculated from recorded metadata observations.");await load();}catch(error){setMessage(error instanceof Error?error.message:"Unable to create objective.");}finally{setBusy(false);}}
 async function toggle(item:Objective){try{if(item.enabled)await api(`/organizations/${organizationId}/slo-objectives/${item._id}`,{method:"DELETE"});else await api(`/organizations/${organizationId}/slo-objectives/${item._id}`,{method:"PATCH",body:JSON.stringify({enabled:true})});await load();}catch(error){setMessage(error instanceof Error?error.message:"Unable to update objective.");}}
 if(!organizations.length)return null;
 return <section className="slo-panel">
  <div className="registry-heading"><div><p className="eyebrow">RELIABILITY ENGINEERING / SLO MANAGEMENT</p><h2>Service-level objectives</h2><p className="muted">Set measurable freshness and quality targets, inspect error-budget burn, and identify objectives that need attention.</p></div><span className="signal-model">OBSERVATION-BASED · NO SCHEDULED COLLECTORS</span></div>
  {message&&<p className="message" role="status">{message}</p>}
  {canWrite&&<form className="slo-form" onSubmit={create}>
   <label>Objective name<input value={name} onChange={event=>setName(event.target.value)} minLength={3} maxLength={120} required/></label>
   <label>Signal<select value={signal} onChange={event=>setSignal(event.target.value as "freshness"|"quality")}><option value="freshness">Freshness</option><option value="quality">Data quality</option></select></label>
   <label>Target (%)<input type="number" min="90" max="99.99" step="0.01" value={target} onChange={event=>setTarget(event.target.value)} required/></label>
   <label>Window<select value={windowDays} onChange={event=>setWindowDays(event.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="60">60 days</option><option value="90">90 days</option></select></label>
   <label>Owner team<input value={ownerTeam} onChange={event=>setOwnerTeam(event.target.value)} minLength={2} maxLength={120} required/></label>
   <button disabled={busy}>{busy?"Saving…":"＋ Create objective"}</button>
  </form>}
  <div className="slo-grid">{items.map(item=><article className="slo-card" key={item._id}>
   <div className="slo-card-heading"><div><strong>{item.name}</strong><small>{item.signal} · {item.windowDays}-day rolling window · {item.ownerTeam}</small></div><span className={`slo-status ${item.metrics.status}`}>{item.metrics.status.replaceAll("_"," ")}</span></div>
   <div className="slo-main-metrics"><div><strong>{item.metrics.achievedPercent===null?"—":item.metrics.achievedPercent.toFixed(2)+"%"}</strong><small>Observed achievement</small></div><div><strong>{item.targetPercent.toFixed(2)}%</strong><small>Target</small></div><div><strong>{item.metrics.errorBudgetRemainingPercent.toFixed(1)}%</strong><small>Error budget remaining</small></div></div>
   <div className="slo-progress"><span style={{width:`${item.metrics.errorBudgetRemainingPercent}%`}}/></div>
   <p className="slo-footnote">{item.metrics.totalObservations.toLocaleString()} observations · {item.metrics.failedObservations.toLocaleString()} misses · {item.metrics.remainingFailures.toFixed(2)} budgeted misses remaining</p>
   {canWrite&&<button className="secondary" onClick={()=>void toggle(item)}>{item.enabled?"Pause objective":"Resume objective"}</button>}
  </article>)}</div>
  {!items.length&&<p className="empty-state">No objectives configured yet. Create a freshness or quality target to start tracking reliability.</p>}
  <p className="registry-footnote">SLOs are computed on request from recorded synthetic or metadata observations. A missing observation is not counted as a success or failure. This is not a scheduled uptime monitor, contractual SLA, or guarantee of source-system availability.</p>
 </section>;
}
