import {Router} from "express";
import {Types} from "mongoose";
import {z} from "zod";
import {AlertRule,DataAsset,Incident,IncidentEvent,Membership} from "../models/index.js";
import {requireAuth,requireOrganizationRole} from "../middleware/auth.js";
import {buildIncidentMutationFilter,isTransactionUnavailable} from "./incident-mutation.js";

export const incidentRouter=Router();
const writers=["owner","admin","data_engineer","data_steward"];
const idSchema=z.string().regex(/^[a-f0-9]{24}$/i);
const signalSchema=z.enum(["freshness","schema","quality","volume"]);
const severitySchema=z.enum(["low","medium","high","critical"]);
const statusSchema=z.enum(["open","acknowledged","investigating","resolved"]);
const ruleInput=z.object({name:z.string().trim().min(3).max(120),signal:signalSchema,severity:severitySchema,assetIds:z.array(idSchema).max(200).default([]),ownerTeam:z.string().trim().min(2).max(120),assigneeUserId:idSchema.nullable().optional(),enabled:z.boolean().default(true)}).strict();
const rulePatch=ruleInput.partial().strict();
const incidentPatch=z.object({status:statusSchema.optional(),ownerTeam:z.string().trim().min(2).max(120).optional(),assigneeUserId:idSchema.nullable().optional(),note:z.string().trim().min(3).max(1000).optional()}).strict().refine(v=>Object.keys(v).length>0);
const noteInput=z.object({note:z.string().trim().min(3).max(1000)}).strict();
const transitions:Record<string,string[]>={open:["acknowledged","investigating","resolved"],acknowledged:["investigating","resolved"],investigating:["acknowledged","resolved"],resolved:["open"]};
export function canTransitionIncident(from:string,to:string){return (transitions[from]??[]).includes(to);}
export function signalMatchesRule(signal:string,statuses:Record<string,string>){const expected:Record<string,string>={freshness:"stale",schema:"changed",quality:"failed",volume:"anomalous"};const key:Record<string,string>={freshness:"freshnessStatus",schema:"schemaStatus",quality:"qualityStatus",volume:"volumeStatus"};return statuses[key[signal]??""]===expected[signal];}
function invalidId(res:any){res.status(400).json({error:{code:"INVALID_ID",message:"The supplied identifier is invalid."}});}
async function validateAssets(ids:string[],organizationId:string){if(!ids.length)return true;const unique=[...new Set(ids)];const count=await DataAsset.countDocuments({_id:{$in:unique},organizationId,status:"active"});return count===unique.length;}
async function validateAssignee(userId:string|null|undefined,organizationId:string){if(!userId)return true;return Boolean(await Membership.exists({organizationId,userId,status:"active"}));}
function pageArgs(req:any){const page=Math.max(1,Math.min(10000,Number(req.query.page)||1));const limit=Math.max(1,Math.min(100,Number(req.query.limit)||20));return {page,limit};}
function escaped(value:string){return value.slice(0,100).split("").map(character=>"\\^$.*+?()[]{}|".includes(character)?"\\"+character:character).join("");}
incidentRouter.use("/organizations/:organizationId",requireAuth,requireOrganizationRole());

incidentRouter.get("/organizations/:organizationId/alert-rules",async(req,res)=>{const items=await AlertRule.find({organizationId:req.membership!.organizationId}).sort({createdAt:-1}).lean();res.json({items,total:items.length});});
incidentRouter.post("/organizations/:organizationId/alert-rules",requireOrganizationRole(...writers),async(req,res)=>{const parsed=ruleInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide a valid alert rule.",issues:parsed.error.issues.map(i=>({path:i.path,message:i.message}))}});return;}const organizationId=req.membership!.organizationId;if(!(await validateAssets(parsed.data.assetIds,organizationId))){res.status(400).json({error:{code:"INVALID_ASSET_REFERENCE",message:"Every selected dataset must be active and belong to this organization."}});return;}if(!(await validateAssignee(parsed.data.assigneeUserId,organizationId))){res.status(400).json({error:{code:"INVALID_ASSIGNEE",message:"The assignee must be an active member of this organization."}});return;}try{const item=await AlertRule.create({...parsed.data,organizationId,createdBy:req.auth!.userId});res.status(201).json({item});}catch(error){if((error as any)?.code===11000){res.status(409).json({error:{code:"ALERT_RULE_EXISTS",message:"An alert rule with this name already exists."}});return;}throw error;}});
incidentRouter.patch("/organizations/:organizationId/alert-rules/:ruleId",requireOrganizationRole(...writers),async(req,res)=>{if(!idSchema.safeParse(req.params.ruleId).success){invalidId(res);return;}const parsed=rulePatch.safeParse(req.body);if(!parsed.success||!Object.keys(parsed.success?parsed.data:{}).length){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide valid alert rule fields to update."}});return;}const organizationId=req.membership!.organizationId;if(parsed.data.assetIds&&!(await validateAssets(parsed.data.assetIds,organizationId))){res.status(400).json({error:{code:"INVALID_ASSET_REFERENCE",message:"Every selected dataset must be active and belong to this organization."}});return;}if("assigneeUserId" in parsed.data&&!(await validateAssignee(parsed.data.assigneeUserId,organizationId))){res.status(400).json({error:{code:"INVALID_ASSIGNEE",message:"The assignee must be an active member of this organization."}});return;}try{const item=await AlertRule.findOneAndUpdate({_id:req.params.ruleId,organizationId},{$set:parsed.data},{new:true,runValidators:true}).lean();if(!item){res.status(404).json({error:{code:"ALERT_RULE_NOT_FOUND",message:"Alert rule not found."}});return;}res.json({item});}catch(error){if((error as any)?.code===11000){res.status(409).json({error:{code:"ALERT_RULE_EXISTS",message:"An alert rule with this name already exists."}});return;}throw error;}});

incidentRouter.get("/organizations/:organizationId/incidents",async(req,res)=>{const {page,limit}=pageArgs(req);const filter:any={organizationId:req.membership!.organizationId};if(typeof req.query.status==="string"&&statusSchema.safeParse(req.query.status).success)filter.status=req.query.status;if(typeof req.query.severity==="string"&&severitySchema.safeParse(req.query.severity).success)filter.severity=req.query.severity;if(typeof req.query.signal==="string"&&signalSchema.safeParse(req.query.signal).success)filter.signal=req.query.signal;if(typeof req.query.q==="string"&&req.query.q.trim())filter.title={$regex:escaped(req.query.q.trim()),$options:"i"};const [items,total]=await Promise.all([Incident.find(filter).sort({lastSeenAt:-1,_id:1}).skip((page-1)*limit).limit(limit).populate("assetId","name key").populate("assigneeUserId","name email").lean(),Incident.countDocuments(filter)]);res.json({items,total,page,limit,pages:Math.ceil(total/limit)});});
incidentRouter.get("/organizations/:organizationId/incidents/:incidentId",async(req,res)=>{if(!idSchema.safeParse(req.params.incidentId).success){invalidId(res);return;}const organizationId=req.membership!.organizationId;const [item,events]=await Promise.all([Incident.findOne({_id:req.params.incidentId,organizationId}).populate("assetId","name key").populate("assigneeUserId","name email").lean(),IncidentEvent.find({incidentId:req.params.incidentId,organizationId}).sort({createdAt:1,_id:1}).limit(200).populate("actorUserId","name email").lean()]);if(!item){res.status(404).json({error:{code:"INCIDENT_NOT_FOUND",message:"Incident not found."}});return;}res.json({item,events});});
incidentRouter.patch("/organizations/:organizationId/incidents/:incidentId",requireOrganizationRole(...writers),async(req,res)=>{
 if(!idSchema.safeParse(req.params.incidentId).success){invalidId(res);return;}
 const parsed=incidentPatch.safeParse(req.body);
 if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide a valid incident update and a note for audit history."}});return;}
 const organizationId=req.membership!.organizationId;
 const session=await Incident.startSession();
 let outcome:{status:number;body:any}|null=null;
 try{
  await session.withTransaction(async()=>{
   outcome=null;
   const current:any=await Incident.findOne({_id:req.params.incidentId,organizationId}).session(session).lean();
   if(!current){outcome={status:404,body:{error:{code:"INCIDENT_NOT_FOUND",message:"Incident not found."}}};return;}
   const statusChanged=Boolean(parsed.data.status&&parsed.data.status!==current.status);
   if(statusChanged&&!canTransitionIncident(current.status,parsed.data.status!)){
    outcome={status:409,body:{error:{code:"INVALID_STATUS_TRANSITION",message:`Cannot move an incident from ${current.status} to ${parsed.data.status}.`}}};return;
   }
   if(statusChanged&&!parsed.data.note){
    outcome={status:400,body:{error:{code:"AUDIT_NOTE_REQUIRED",message:"A note is required for every status transition."}}};return;
   }
   if("assigneeUserId" in parsed.data&&parsed.data.assigneeUserId){
    const activeMember=await Membership.exists({organizationId,userId:parsed.data.assigneeUserId,status:"active"}).session(session);
    if(!activeMember){outcome={status:400,body:{error:{code:"INVALID_ASSIGNEE",message:"The assignee must be an active member of this organization."}}};return;}
   }
   const update:any={};
   if(parsed.data.status)update.status=parsed.data.status;
   if(parsed.data.ownerTeam)update.ownerTeam=parsed.data.ownerTeam;
   if("assigneeUserId" in parsed.data)update.assigneeUserId=parsed.data.assigneeUserId??null;
   if(parsed.data.status==="resolved")update.resolvedAt=new Date();
   if(parsed.data.status==="open"&&current.status==="resolved"){update.resolvedAt=null;update.activeKey=`${current.assetId}:${current.signal}:${current.alertRuleId}`;}
   const filter:any=buildIncidentMutationFilter({id:current._id,organizationId,status:current.status,version:current.__v});
   const updateDoc:any={$set:update,$inc:{__v:1}};
   if(parsed.data.status==="resolved")updateDoc.$unset={activeKey:1};
   const item:any=await Incident.findOneAndUpdate(filter,updateDoc,{new:true,runValidators:true,session}).lean();
   if(!item){outcome={status:409,body:{error:{code:"INCIDENT_CHANGED",message:"The incident changed while you were updating it. Reload and retry."}}};return;}
   const events:any[]=[];
   if(statusChanged)events.push({organizationId,incidentId:current._id,actorUserId:req.auth!.userId,type:"status_changed",fromStatus:current.status,toStatus:parsed.data.status,note:parsed.data.note,metadata:{}});
   const assignmentChanged=(parsed.data.ownerTeam&&parsed.data.ownerTeam!==current.ownerTeam)||("assigneeUserId" in parsed.data&&String(parsed.data.assigneeUserId??"")!==String(current.assigneeUserId??""));
   if(assignmentChanged)events.push({organizationId,incidentId:current._id,actorUserId:req.auth!.userId,type:"assignment_changed",note:parsed.data.note??"Incident ownership updated.",metadata:{ownerTeam:item.ownerTeam,assigneeUserId:item.assigneeUserId}});
   if(parsed.data.note&&!statusChanged&&!parsed.data.ownerTeam&&!("assigneeUserId" in parsed.data))events.push({organizationId,incidentId:current._id,actorUserId:req.auth!.userId,type:"note_added",note:parsed.data.note,metadata:{}});
   if(events.length)await IncidentEvent.create(events,{session});
   outcome={status:200,body:{item}};
  });
  const response=outcome as unknown as {status:number;body:any}|null;
  if(!response)throw new Error("Incident update transaction completed without a result.");
  res.status(response.status).json(response.body);
 }catch(error){
  if((error as any)?.code===11000){res.status(409).json({error:{code:"ACTIVE_INCIDENT_EXISTS",message:"An active incident already exists for this dataset and signal."}});return;}
  if(isTransactionUnavailable(error)){res.status(503).json({error:{code:"INCIDENT_TRANSACTIONS_REQUIRED",message:"Incident updates and their audit events require MongoDB transactions. Configure this deployment with a replica set or sharded cluster and retry."}});return;}
  throw error;
 }finally{await session.endSession();}
});
incidentRouter.post("/organizations/:organizationId/incidents/:incidentId/events",requireOrganizationRole(...writers),async(req,res)=>{if(!idSchema.safeParse(req.params.incidentId).success){invalidId(res);return;}const parsed=noteInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"A note between 3 and 1000 characters is required."}});return;}const organizationId=req.membership!.organizationId;const incident=await Incident.exists({_id:req.params.incidentId,organizationId});if(!incident){res.status(404).json({error:{code:"INCIDENT_NOT_FOUND",message:"Incident not found."}});return;}const event=await IncidentEvent.create({organizationId,incidentId:req.params.incidentId,actorUserId:req.auth!.userId,type:"note_added",note:parsed.data.note,metadata:{}});res.status(201).json({event});});

incidentRouter.get("/organizations/:organizationId/reliability",async(req,res)=>{const days=Math.max(1,Math.min(90,Number(req.query.days)||30));const from=new Date(Date.now()-days*86400000);const incidents:any[]=await Incident.find({organizationId:req.membership!.organizationId,createdAt:{$gte:from}}).select("status severity signal createdAt resolvedAt").limit(10000).lean();const bySeverity:Record<string,number>={low:0,medium:0,high:0,critical:0};const byStatus:Record<string,number>={open:0,acknowledged:0,investigating:0,resolved:0};const bySignal:Record<string,number>={freshness:0,schema:0,quality:0,volume:0};const durations:number[]=[];for(const item of incidents){bySeverity[item.severity]=(bySeverity[item.severity]??0)+1;byStatus[item.status]=(byStatus[item.status]??0)+1;bySignal[item.signal]=(bySignal[item.signal]??0)+1;if(item.resolvedAt)durations.push(Math.max(0,(new Date(item.resolvedAt).getTime()-new Date(item.createdAt).getTime())/60000));}res.json({periodDays:days,from:from.toISOString(),total:incidents.length,bySeverity,byStatus,bySignal,meanTimeToResolutionMinutes:durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length):null,resolvedInPeriod:durations.length});});

export async function routeObservationToIncidents(input:{organizationId:string;assetId:string;observationId:string;observedAt:Date;signals:Record<string,string>;anomalies:Array<{code:string;message:string;observedValue:number;baselineValue:number;modelVersion:string}>;actorUserId:string}){
 const rules:any[]=await AlertRule.find({organizationId:input.organizationId,enabled:true}).lean();
 const asset:any=await DataAsset.findOne({_id:input.assetId,organizationId:input.organizationId}).select("name ownerTeam").lean();
 if(!asset)return;
 for(const rule of rules){if(rule.assetIds?.length&&!rule.assetIds.some((id:any)=>String(id)===input.assetId))continue;if(!signalMatchesRule(rule.signal,input.signals))continue;const key=`${input.assetId}:${rule.signal}:${String(rule._id)}`;const anomaly=input.anomalies.find(a=>rule.signal==="volume"&&a.code.startsWith("ROW_COUNT_"));const description=anomaly?.message??`The ${rule.signal} signal matched alert rule “${rule.name}”.`;const item:any=await Incident.findOneAndUpdate({organizationId:input.organizationId,activeKey:key},{$set:{lastSeenAt:input.observedAt,lastObservationId:input.observationId,description,severity:rule.severity,ownerTeam:rule.ownerTeam,assigneeUserId:rule.assigneeUserId??null},$setOnInsert:{organizationId:input.organizationId,assetId:input.assetId,alertRuleId:rule._id,signal:rule.signal,status:"open",title:`${rule.signal[0].toUpperCase()+rule.signal.slice(1)} alert: ${asset.name}`,firstSeenAt:input.observedAt,occurrenceCount:0,createdBy:rule.createdBy,activeKey:key},$inc:{occurrenceCount:1}},{new:true,upsert:true,setDefaultsOnInsert:true}).lean();await IncidentEvent.create({organizationId:input.organizationId,incidentId:item._id,actorUserId:input.actorUserId,type:item.occurrenceCount===1?"opened":"signal_observed",note:item.occurrenceCount===1?"Incident opened by an enabled alert rule.":"A further observation matched the active alert rule.",metadata:{alertRuleId:String(rule._id),observationId:input.observationId,signal:rule.signal,anomalyCode:anomaly?.code??null}});}
}
