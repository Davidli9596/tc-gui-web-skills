const assert=require('node:assert/strict');
(async()=>{
 const {fileName,visibleJobs,exportScope}=await import('./export-policy.mjs');
 const data=Array.from({length:60001},(_,id)=>({id}));
 assert.equal(exportScope(data).rows.length,60001);
 assert.equal(exportScope(data.slice(1),[],60000).overLimit,false);
 const result=exportScope(data,[],60000);
 assert(result.overLimit);assert.equal(result.rows.at(-1).id,59999);
 assert.deepEqual(exportScope(data.slice(-2),[0,60000],1),{rows:[{id:60000}],overLimit:false});
 assert.deepEqual(exportScope(data,[99999]).rows,[]);
 assert.equal(fileName('测试.xlsx',new Date(2026,0,1,1,2,3)),'测试_20260101_010203.xlsx');
 const jobs=['A','B','A'].map((system,i)=>({spec:{system},expiresAt:i+1,name:'test'+i}));
 assert.deepEqual(visibleJobs(jobs,'A','test',1),[jobs[2]]);
 assert.deepEqual(visibleJobs(jobs,null,'test1',1),[jobs[1]]);
 console.log('PASS shared export policy');
})().catch(e=>{console.error(e);process.exitCode=1});
