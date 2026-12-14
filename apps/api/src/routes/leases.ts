import{Router}from"express";import{z}from"zod";import mongoose from"mongoose";import{Lease}from"../models/Lease.js";import{optimisticTenantUpdateFilter}from"../optimistic-update.js";import{Property}from"../models/Property.js";import{Counterparty}from"../models/Counterparty.js";import{AuditEvent}from"../models/AuditEvent.js";import{requireAuth,requireOrganizationRole}from"../middleware/auth.js";
export const leaseRouter=Router();leaseRouter.use(requireAuth);
const date=z.string().datetime({offset:true}).transform(v=>new Date(v));
const schedule=z.array(z.object({periodStart:date,periodEnd:date,amount:z.number().min(0),currency:z.string().regex(/^[A-Za-z]{3}$/).transform(v=>v.toUpperCase()),frequency:z.enum(["monthly","quarterly","annually","one_time"]),dueDay:z.number().int().min(1).max(31).optional()}).refine(x=>x.periodStart<=x.periodEnd,{message:"Rent period start must be before end"})).max(120).optional();
const critical=z.array(z.object({kind:z.enum(["commencement","expiry","renewal_option","break_option","rent_review","notice_deadline","inspection","other"]),date,noticeDays:z.number().int().min(0).max(3650).optional(),description:z.string().trim().max(300).optional()})).max(100).optional();
const obligations=z.array(z.object({description:z.string().trim().min(3).max(300),dueDate:date,status:z.enum(["open","in_progress","fulfilled","waived"]).optional()})).max(100).optional();
const evidence=z.array(z.object({name:z.string().trim().min(1).max(180),contentType:z.string().trim().min(3).max(120),sizeBytes:z.number().int().min(1).max(52428800),storageRef:z.string().trim().min(8).max(300)})).max(100).optional();
const create=z.object({leaseReference:z.string().trim().toUpperCase().min(2).max(48).regex(/^[A-Z0-9-]+$/),title:z.string().trim().min(2).max(180),propertyId:z.string().refine(mongoose.isValidObjectId),counterpartyId:z.string().refine(mongoose.isValidObjectId),startDate:date,endDate:date,currency:z.string().regex(/^[A-Za-z]{3}$/).transform(v=>v.toUpperCase()),baseRent:z.number().min(0),rentFrequency:z.enum(["monthly","quarterly","annually"]),rentSchedule:schedule,criticalDates:critical,obligations,evidence}).refine(v=>v.startDate<=v.endDate,{message:"Lease start date must be before end date",path:["endDate"]});
const patch=z.object({title:z.string().trim().min(2).max(180).optional(),status:z.enum(["draft","active","expired","terminated"]).optional(),startDate:date.optional(),endDate:date.optional(),baseRent:z.number().min(0).optional(),rentSchedule:schedule,criticalDates:critical,obligations,evidence}).refine(v=>Object.keys(v).length>0);
const view=(l:any)=>({id:String(l._id),leaseReference:l.leaseReference,title:l.title,propertyId:String(l.propertyId),counterpartyId:String(l.counterpartyId),status:l.status,startDate:l.startDate,endDate:l.endDate,currency:l.currency,baseRent:l.baseRent,rentFrequency:l.rentFrequency,rentSchedule:l.rentSchedule,criticalDates:l.criticalDates,obligations:l.obligations,evidence:l.evidence,createdAt:l.createdAt,updatedAt:l.updatedAt});
leaseRouter.get("/organizations/:organizationId/leases",requireOrganizationRole(),async(req,res,next)=>{try{const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));const filter:any={organizationId:req.membership!.organizationId};if(["draft","active","expired","terminated"].includes(String(req.query.status)))filter.status=String(req.query.status);const [items,total]=await Promise.all([Lease.find(filter).sort({endDate:1}).skip((page-1)*limit).limit(limit).lean(),Lease.countDocuments(filter)]);res.json({items:items.map(view),total,page,limit});}catch(e){next(e);}});
leaseRouter.post("/organizations/:organizationId/leases",requireOrganizationRole("owner","admin","lease_manager"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const data=create.parse(req.body);
 session=await mongoose.startSession();
 let outcome:"created"|"invalid_relationship"="invalid_relationship",created:any=null;
 await session.withTransaction(async()=>{
  const [property,counterparty]=await Promise.all([
   Property.findOne({_id:data.propertyId,organizationId:req.membership!.organizationId,status:"active"}).select("_id").session(session!),
   Counterparty.findOne({_id:data.counterpartyId,organizationId:req.membership!.organizationId,status:"active"}).select("_id").session(session!)
  ]);
  if(!property||!counterparty){outcome="invalid_relationship";return;}
  [created]=await Lease.create([{...data,organizationId:req.membership!.organizationId,createdBy:req.auth!.userId,updatedBy:req.auth!.userId}],{session:session!});
  await AuditEvent.create([{organizationId:req.membership!.organizationId,actorUserId:req.auth!.userId,action:"lease.created",targetType:"lease",targetId:String(created._id),metadata:{leaseReference:created.leaseReference,status:created.status}}],{session:session!});
  outcome="created";
 });
 if(outcome==="invalid_relationship")return res.status(422).json({error:{code:"INVALID_RELATIONSHIP",message:"Property and counterparty must be active records in this organization"}});
 res.status(201).json({lease:view(created)});
 }catch(e){next(e);}finally{await session?.endSession();}});
leaseRouter.patch("/organizations/:organizationId/leases/:leaseId",requireOrganizationRole("owner","admin","lease_manager"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 if(!mongoose.isValidObjectId(req.params.leaseId))return res.status(400).json({error:{code:"INVALID_LEASE",message:"Invalid lease identifier"}});
 const data=patch.parse(req.body);
 session=await mongoose.startSession();
 let outcome:"updated"|"not_found"|"invalid_term"|"concurrent_change"="not_found",updated:any=null;
 await session.withTransaction(async()=>{
  const current=await Lease.findOne({_id:req.params.leaseId,organizationId:req.membership!.organizationId}).session(session!);
  if(!current){outcome="not_found";return;}
  const start=data.startDate??current.startDate,end=data.endDate??current.endDate;
  if(start>end){outcome="invalid_term";return;}
  updated=await Lease.findOneAndUpdate(
   optimisticTenantUpdateFilter(String(current._id),String(req.membership!.organizationId),current.updatedAt),
   {$set:{...data,updatedBy:req.auth!.userId}},
   {new:true,runValidators:true,session:session!}
  );
  if(!updated){outcome="concurrent_change";return;}
  await AuditEvent.create([{organizationId:req.membership!.organizationId,actorUserId:req.auth!.userId,action:"lease.updated",targetType:"lease",targetId:String(updated._id),metadata:{changedFields:Object.keys(data),status:updated.status}}],{session:session!});
  outcome="updated";
 });
 if(outcome==="not_found")return res.status(404).json({error:{code:"LEASE_NOT_FOUND",message:"Lease not found"}});
 if(outcome==="invalid_term")return res.status(422).json({error:{code:"INVALID_TERM",message:"Lease start date must be before end date"}});
 if(outcome==="concurrent_change")return res.status(409).json({error:{code:"LEASE_CHANGED_CONCURRENTLY",message:"The lease changed while this update was being processed. Reload it and retry."}});
 res.json({lease:view(updated)});
 }catch(e){next(e);}finally{await session?.endSession();}});
export default leaseRouter;
