import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {receiveStudioHandoff} from '../server/studioHandoff.js';
test('Studio handoff is versioned, idempotent and never trusts catalog prices',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-test-'));
 try{
 const h={schema_version:1,project_id:'project-1',design_version:1,room:{width:5,depth:4},flags:['Review dimensions'],
 items:[{name:'Cabinet',model_code:'ABC',quantity:1,width_m:1,depth_m:.5,height_m:2,source_price:999,approved_unit_price:1}]};
 const first=receiveStudioHandoff(h,dir);
 assert.equal(first.status,'awaiting_approved_pricing');assert.equal(first.items[0].beforePriceRM,null);
 assert.equal(receiveStudioHandoff(h,dir).id,first.id);
 assert.throws(()=>receiveStudioHandoff({...h,items:[{...h.items[0],quantity:2}]},dir),/version/);
 const second=receiveStudioHandoff({...h,design_version:2},dir);assert.equal(second.supersedes,first.id);
 assert.throws(()=>receiveStudioHandoff({...h,design_version:3,items:[{...h.items[0],width_m:-1}]},dir),/positive/);
 assert.throws(()=>receiveStudioHandoff({...h,project_id:null},dir),/Save/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
