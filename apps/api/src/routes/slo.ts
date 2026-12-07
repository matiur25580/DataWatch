import {Router} from "express";
import {Types} from "mongoose";
import {z} from "zod";
import {DataAsset,Observation,ReliabilityObjective} from "../models/index.js";
import {requireAuth,requireOrganizationRole} from "../middleware/auth.js";

export const sloRouter=Router();
const writers=["owner","admin","data_engineer","data_steward"];
const idSchema=z.string().regex(/^[a-f0-9]{24}$/i);
const objectiveInput=z.object({
 name:z.string().trim().min(3).max(120),
 signal:z.enum(["freshness","quality"]),
 targetPercent:z.number().min(90).max(99.99),
 windowDays:z.number().int().min(7).max(90).default(30),
 datasetIds:z.array(idSchema).max(200).default([]),
 ownerTeam:z.string().trim().min(2).max(120),
 enabled:z.boolean().default(true)
}).strict();
const objectivePatch=objectiveInput.partial().strict().refine(value=>Object.keys(value).length>0);
type ObjectiveInput={signal:"freshness"|"quality";targetPercent:number;windowDays:number;};
export function calculateSloMetrics(input:{total:number;compliant:number;targetPercent:number}){
 const total=Math.max(0,input.total);
 const compliant=Math.max(0,Math.min(total,input.compliant));
 const failed=total-compliant;
 const allowedFailures=total*(1-input.targetPercent/100);
 const remainingFailures=Math.max(0,allowedFailures-failed);
 const remainingPercent=allowedFailures>0?Math.max(0,remainingFailures/allowedFailures*100):failed===0?100:0;
 const achievedPercent=total?compliant/total*100:null;
 const status: "no_data"|"met"|"at_risk"|"breached" = total===0?"no_data":failed>allowedFailures?"breached":allowedFailures>0&&failed>=allowedFailures*0.8?"at_risk":"met";
 return {totalObservations:total,compliantObservations:compliant,failedObservations:failed,achievedPercent:achievedPercent===null?null:Number(achievedPercent.toFixed(4)),allowedFailures:Number(allowedFailures.toFixed(4)),remainingFailures:Number(remainingFailures.toFixed(4)),errorBudgetRemainingPercent:Number(remainingPercent.toFixed(2)),status};
}
function validObjectId(value:string){return Types.ObjectId.isValid(value);}
async function validateDatasets(datasetIds:string[],organizationId:string){
 if(!datasetIds.length)return true;
 const unique=[...new Set(datasetIds)];
 if(unique.length!==datasetIds.length)return false;
 const count=await DataAsset.countDocuments({_id:{$in:unique},organizationId,status:"active"});
 return count===unique.length;
}
async function evaluateObjective(objective:any,organizationId:string){
 const from=new Date(Date.now()-objective.windowDays*86400000);
 let assetIds:Types.ObjectId[]=[];
 if(objective.datasetIds?.length)assetIds=objective.datasetIds.map((id:any)=>new Types.ObjectId(String(id)));
 else {
  const assets=await DataAsset.find({organizationId,status:"active"}).select("_id").lean();
  assetIds=assets.map((asset:any)=>asset._id as Types.ObjectId);
 }
 if(!assetIds.length)return {from:from.toISOString(),windowDays:objective.windowDays,...calculateSloMetrics({total:0,compliant:0,targetPercent:objective.targetPercent})};
 const field=objective.signal==="freshness"?"freshnessStatus":"qualityStatus";
 const passing=objective.signal==="freshness"?"healthy":"passed";
 const [summary]=await Observation.aggregate([
  {$match:{organizationId,assetId:{$in:assetIds},observedAt:{$gte:from}}},
  {$group:{_id:null,total:{$sum:1},compliant:{$sum:{$cond:[{$eq:[`$signals.${field}`,passing]},1,0]}}}}
 ]);
 return {from:from.toISOString(),windowDays:objective.windowDays,...calculateSloMetrics({total:summary?.total??0,compliant:summary?.compliant??0,targetPercent:objective.targetPercent})};
}
sloRouter.use("/organizations/:organizationId",requireAuth,requireOrganizationRole());
sloRouter.get("/organizations/:organizationId/slo-objectives",async(req,res)=>{
 const organizationId=req.membership!.organizationId;
 const objectives:any[]=await ReliabilityObjective.find({organizationId}).sort({createdAt:-1}).limit(100).lean();
 const items=await Promise.all(objectives.map(async objective=>({...objective,metrics:await evaluateObjective(objective,organizationId)})));
 res.json({items,total:items.length});
});
sloRouter.post("/organizations/:organizationId/slo-objectives",requireOrganizationRole(...writers),async(req,res)=>{
 const parsed=objectiveInput.safeParse(req.body);
 if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide a valid reliability objective.",issues:parsed.error.issues.map(issue=>({path:issue.path,message:issue.message}))}});return;}
 const organizationId=req.membership!.organizationId;
 if(!(await validateDatasets(parsed.data.datasetIds,organizationId))){res.status(400).json({error:{code:"INVALID_DATASET_REFERENCE",message:"Every selected dataset must be unique, active and belong to this organization."}});return;}
 try{
  const item=await ReliabilityObjective.create({...parsed.data,organizationId,createdBy:req.auth!.userId});
  res.status(201).json({item,metrics:await evaluateObjective(item.toObject(),organizationId)});
 }catch(error){if((error as any)?.code===11000){res.status(409).json({error:{code:"SLO_OBJECTIVE_EXISTS",message:"An objective with this name already exists in this organization."}});return;}throw error;}
});
sloRouter.patch("/organizations/:organizationId/slo-objectives/:objectiveId",requireOrganizationRole(...writers),async(req,res)=>{
 if(!idSchema.safeParse(req.params.objectiveId).success){res.status(400).json({error:{code:"INVALID_ID",message:"Objective identifier is invalid."}});return;}
 const parsed=objectivePatch.safeParse(req.body);
 if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Provide valid objective fields to update."}});return;}
 const organizationId=req.membership!.organizationId;
 if(parsed.data.datasetIds&&!(await validateDatasets(parsed.data.datasetIds,organizationId))){res.status(400).json({error:{code:"INVALID_DATASET_REFERENCE",message:"Every selected dataset must be unique, active and belong to this organization."}});return;}
 try{
  const item:any=await ReliabilityObjective.findOneAndUpdate({_id:req.params.objectiveId,organizationId},{$set:parsed.data},{new:true,runValidators:true}).lean();
  if(!item){res.status(404).json({error:{code:"SLO_OBJECTIVE_NOT_FOUND",message:"Reliability objective not found."}});return;}
  res.json({item,metrics:await evaluateObjective(item,organizationId)});
 }catch(error){if((error as any)?.code===11000){res.status(409).json({error:{code:"SLO_OBJECTIVE_EXISTS",message:"An objective with this name already exists in this organization."}});return;}throw error;}
});
sloRouter.delete("/organizations/:organizationId/slo-objectives/:objectiveId",requireOrganizationRole(...writers),async(req,res)=>{
 if(!idSchema.safeParse(req.params.objectiveId).success){res.status(400).json({error:{code:"INVALID_ID",message:"Objective identifier is invalid."}});return;}
 const item=await ReliabilityObjective.findOneAndUpdate({_id:req.params.objectiveId,organizationId:req.membership!.organizationId},{$set:{enabled:false}},{new:true}).lean();
 if(!item){res.status(404).json({error:{code:"SLO_OBJECTIVE_NOT_FOUND",message:"Reliability objective not found."}});return;}
 res.json({item});
});
