import type {StepContext,StepPlan} from './sequentialRecipe.js';
import {officialAreaCatalog} from './officialAreaCatalog.js';
const HASH='21d8465e638a46e56376075f12462cc64714c156f0a4fadbe29a7febb69ebe92';
/** Staged Area 1 implementation; not enabled in the online planner until source acceptance. */
export function planArea1(context:StepContext):StepPlan{
 const {recipe,step,customer}=context;
 const stop=(reason:string):StepPlan=>({stepId:step.id,status:'needs_review',reason,operations:[],executor:'deterministic'});
 if(recipe.area!==1||recipe.sourceSha256!==HASH||officialAreaCatalog.find(r=>r.area===1)?.steps.find(s=>s.id===step.id)?.text!==step.text)return stop('Area 1 source wording does not match the reviewed document.');
 if(context.history.some(e=>e.status==='needs_review'))return stop('An earlier instruction requires review.');
 if(step.id==='A1-S001')return {stepId:step.id,status:'no_change',reason:'Document title.',operations:[],executor:'deterministic'};
 const matches=context.sheets.filter(s=>s.cells.E1&&(String(s.cells.A5?.value).includes('全屋汇总')||s.cells.A5?.value==='Whole House Total'));
 if(matches.length!==1)return stop('Cannot identify the summary sheet.');
 const sheet=matches[0],operations:StepPlan['operations']=[];
 // Prior to row insertion, one-room sources have their original total at row 8.
 if(['A1-S002','A1-S003','A1-S004','A1-S005','A1-S006','A1-S007'].includes(step.id)&&![sheet.cells.A8?.value,sheet.cells.B8?.value].some(v=>/合计|Total Price/i.test(String(v))))return stop('Expected a one-room source with its summary total at row 8. No rows were changed.');
 const add=(op:any)=>operations.push({...op,sheetName:sheet.name,evidence:step.text});
 const set=(address:string,value:string|number)=>add({kind:'set',address,value});
 switch(step.id){
 case 'A1-S002':for(const targetColumn of ['I','J'])add({kind:'copy_column',address:'',sourceColumn:'H',targetColumn});set('E1','MOCOF Whole House Quotation');set('A5','Whole House Total');break;
 case 'A1-S003':for(const [c,v]of Object.entries({A:'No.',B:'Space',D:'Wall Panel (m²)',E:'Cabinet (m²)',F:'RM49800',G:'RM79800',H:'Software Price',I:'Before Price',J:'After Price'}))set(c+'6',v);break;
 case 'A1-S004':
 if(customer.currency!=='MYR'||!customer.name.trim()||!customer.address.trim()||!Number.isFinite(customer.sqft)||customer.sqft<=0||!Number.isFinite(customer.budget)||customer.budget<0)return stop('Complete MYR customer details are required.');
 for(const [a,v]of Object.entries({E2:'Customer Name',E3:'Address',E4:'Sqft',F2:customer.name,F3:customer.address,F4:customer.sqft}))set(a,v);
 add({kind:'clear',address:'G2:J4'});for(const [a,v]of Object.entries({G2:'Currency',H2:6.88,G3:'Budget',H3:customer.budget,G4:'RM/sqft'}))set(a,v);break;
 case 'A1-S005':set('I2',.9);add({kind:'format_cells',address:'',range:'I2',numberFormat:'0.00E+00'});break;
 case 'A1-S006':add({kind:'clear',address:'D7:G8'});break;
 case 'A1-S007':add({kind:'insert_rows',address:'',beforeRow:8,count:6,inheritHorizontalMerges:true});['Extra m2','Curve','Wall Panel','Aluminium Frame','Add-on finishing','Deduct Design fee.'].forEach((v,i)=>set('B'+(i+8),v));break;
 case 'A1-S008':if(!customer.quotationType)return stop('Quotation type is required.');add({kind:'sequence',address:'',range:'A7:A13'});if(customer.quotationType==='project')for(const a of ['F13','G13','J13'])add({kind:'clear',address:a});break;
 default:return stop('Area 1 later steps await source-layout and formula review.');
 }
 return {stepId:step.id,status:'ready',reason:'Area 1 source-specific rule; no Area 3 row mapping reused.',operations,executor:'deterministic'};
}
