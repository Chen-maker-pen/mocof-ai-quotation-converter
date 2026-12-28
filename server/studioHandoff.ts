import {createHash,randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Local review inbox. Catalog display prices are intentionally never treated as approved prices. */
export function receiveStudioHandoff(input:any,directory:string) {
 if(input?.schema_version!==1 || typeof input.project_id!=='string' || !input.project_id.trim() ||
 !Number.isInteger(input.design_version) || input.design_version<1) throw Error('Save the Studio project before sending it.');
 if(!Array.isArray(input.items)||!input.items.length||input.items.length>1000)throw Error('Send 1–1000 design items.');
 if(!input.room || ![input.room.width,input.room.depth].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0))throw Error('Valid room dimensions are required.');
 if(!Array.isArray(input.flags)||!input.flags.every((x:any)=>typeof x==='string'))throw Error('Review flags are required.');
 for(const item of input.items){
  if(typeof item.name!=='string'||!Number.isInteger(item.quantity)||item.quantity<1||
  ![item.width_m,item.depth_m,item.height_m].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0))
   throw Error('Item quantities and dimensions must be positive.');
 }
 const snapshot=JSON.parse(JSON.stringify(input));
 const designHash=createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
 fs.mkdirSync(directory,{recursive:true,mode:0o700});
 const file=path.join(directory,createHash('sha256').update(input.project_id).digest('hex')+'.json');
 const records=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];
 const duplicate=records.find((r:any)=>r.designHash===designHash);if(duplicate)return duplicate;
 const latest=records.at(-1);
 if(latest&&input.design_version<=latest.designVersion)throw Error('Design version changed or is outdated. Save a new version before sending.');
 const receipt={id:randomUUID(),projectId:input.project_id,designVersion:input.design_version,designHash,
 status:'awaiting_approved_pricing',requiresStaffReview:true,createdAt:new Date().toISOString(),
 supersedes:latest?.id||null,items:input.items.map((item:any,index:number)=>({lineId:index+1,
 productId:item.product_id||null,modelCode:item.model_code||null,name:item.name,quantity:item.quantity,
 beforePriceRM:null,afterPriceRM:null,matchStatus:'pending_approved_supplier_match'})),
 flags:[...input.flags,'Approved supplier pricing and labour mapping are required.'],snapshot};
 const next=[...records,receipt];const temp=file+'.'+randomUUID()+'.tmp';
 fs.writeFileSync(temp,JSON.stringify(next,null,2),{mode:0o600});fs.renameSync(temp,file);
 return receipt;
}
