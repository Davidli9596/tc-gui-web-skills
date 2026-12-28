const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const check=require('./page-contract.cjs');
(async()=>{
 const js=require('esbuild').buildSync({stdin:{resolveDir:__dirname,loader:'jsx',contents:`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import QueryForm from './query-form';
 import ListAction from './list-action';
 import StandardTable from './standard-table';
 const data=[null,undefined,'','  ',0,false].map((value,id)=>({id,value}));
 createRoot(document.getElementById('root')).render(<>
 <div><div className="plan-result"><ListAction kind="import" type="primary">导入</ListAction>
 <ListAction kind="export" type="primary">导出</ListAction></div></div>
 <QueryForm fields={data.map(x=>({key:'q'+x.id,label:'条件'+x.id}))}/>
 <StandardTable pagination={false} rowKey="id" dataSource={data} columns={[
 {title:'账号',dataIndex:'value'},{title:'展示',render:(_,r)=>r.value},
 {title:'操作',render:()=> <><a>查看</a><a>修改</a></>} ]}/>
 </>);
 `},bundle:true,write:false}).outputFiles[0].text;
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage();
 await p.setContent('<body style="margin:0"><div id="root"></div></body>');
 for(const path of ['query-form.css','table-header.css'])await p.addStyleTag({path});
 await p.addScriptTag({content:js});
 await p.locator('tr[data-row-key]').first().waitFor({timeout:5000});
 const v=p.locator('#root');
 const validate=()=>require('./surface-check.cjs').content(p,v);
 await validate();
 for(const kind of ['import','export']){
  const button=v.locator('[data-tc-action='+kind+']');
  await button.evaluate(b=>b.classList.add('ant-btn-primary'));
  await assert.rejects(validate(),/次按钮/);
  await button.evaluate(b=>b.classList.remove('ant-btn-primary'));
  await button.locator('svg').evaluate(svg=>svg.style.display='none');
  await assert.rejects(validate(),/图标/);
  await button.locator('svg').evaluate(svg=>svg.style.display='');
 }
 console.log('PASS import/export icon and secondary action guards');
 await check(p,v,{route:'shared',headers:['账号','展示','操作'],queries:Array.from({length:6},(_,i)=>'条件'+i),actions:[],rowActions:['查看','修改']});
 for(const i of [1,2])assert.deepEqual(await v.locator('tr[data-row-key] td:nth-child('+i+')').allInnerTexts(),['-','-','-','-','0','false']);
 for(const width of [340,735,736,1097,1098,1459,1460,1821,1822,2400]){
  await p.setViewportSize({width,height:900});
  const cols=await v.locator('.ant-form-item').evaluateAll(items=>new Set(items.map(e=>e.offsetLeft)).size);
  assert.equal(cols,Math.min(5,Math.max(1,Math.floor((width-12)/362))),String(width));
 }
 console.log('PASS shared query boundaries, declared columns, values and actions');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
