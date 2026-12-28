import {exportScope} from './export-policy.mjs';
import StandardTable from './standard-table';
import {canManage,canTransition,demoRoles,releaseLog} from './eiam-policy';
import React,{useState,useLayoutEffect,useRef} from 'react';
import {Button,Form,Input,DatePicker,Tag,Empty,Descriptions,Switch,Space,Checkbox,Dropdown,Modal,message,Select} from 'antd';
import QueryForm from './query-form';
import ListAction from './list-action';
import {ListToolbar} from './table-tools';
import Drawer from './shared-drawer';
import FormDialog from './shared-form-dialog';
import ConfirmBubble from './confirm-bubble';
import ListPagination from './list-pagination';
import Editor,{systems} from './eiam-init';

const people=['林晓','陆晨','周宁',...Array.from({length:50},(_,i)=>'测试成员'+(i+1))].map((name,id)=>({id:String(3000-id),name,phone:'1380000'+String(3000-id),dept:['信息中心','运营中心'][id%2],job:['管理员','专员'][id%2],kind:'正式员工',state:['正常','冻结','正常','注销'][id%4]}));
const meta={creator:'3000 林晓',time:'2026-12-01 09:30:00',updater:'3000 林晓',updated:'2026-12-01 09:30:00'};
const seeds={
 users:people,
 groups:{业务管理员:['2999'],组织管理员:['3000']},
 init:[{...meta,updater:null,id:1,code:'6792',name:'初始化配置示例',version:'1.1.0',system:systems[0],state:'草稿',menus:[],points:[]}],
 dict:[{...meta,id:1,code:'account_status',name:'账号状态',kind:'枚举型',system:systems[0],note:'账号可用状态',items:[{value:'active',name:'正常',weight:9999,enabled:true},{value:'frozen',name:'冻结',weight:9999,enabled:true}]}]
};
const columns={
 users:{id:'工号',name:'姓名',phone:'手机号码',dept:'所属部门',job:'职位',kind:'用户类别',state:'账号状态'},
 groups:{id:'工号',name:'姓名',dept:'所属部门',job:'职位'},
 init:{code:'需求编码',name:'需求名称',version:'产品版本号',system:'所属系统',state:'状态',creator:'创建人',time:'创建时间',updater:'更新人',updated:'更新时间'},
 dict:{code:'字典编码',name:'字典名称',kind:'字典类型',system:'所属系统',count:'字典项数量',note:'字典描述',creator:'创建人',time:'创建时间',updater:'更新人',updated:'更新时间'}
};
function Dictionary({row,read,close,commit,data}){
 const [f]=Form.useForm();
 const required=[{required:true,whitespace:true}];
 const unique=k=>({validator:(_,v)=>data.some(r=>r[k]===v&&r.id!==row?.id)?Promise.reject(Error('不可重复')):Promise.resolve()});
 const fresh={value:'',name:'',weight:9999,enabled:true};
 return <FormDialog open title={'数据字典'+(read?'详情':row.id?'编辑':'新增')} onCancel={close} footer={read?null:undefined} okText="保存" onOk={()=>f.submit()}>
 <Form form={f} disabled={read} labelCol={{flex:'112px'}} initialValues={row.id?row:{items:[fresh]}} onFinish={v=>{
 if(new Set(v.items.map(i=>i.value)).size!==v.items.length)return message.error('字典项值不能重复');
 commit({...row,...v,kind:'枚举型'});close();
 }}>
 <Form.Item name="code" label="字典编码" rules={[...required,{pattern:/^[a-z0-9_:-]{1,40}$/i},unique('code')]}><Input disabled={read||!!row.id}/></Form.Item>
 <Form.Item name="name" label="字典名称" rules={[...required,{pattern:/^[一-龥a-z0-9]{1,10}$/i},unique('name')]}><Input/></Form.Item>
 <Form.Item name="system" label="所属系统" rules={required}><Select options={systems.map(value=>({value}))}/></Form.Item>
 <Form.Item name="note" label="字典描述"><Input/></Form.Item>
 <Form.List name="items">{(fields,{add,remove})=><>
 <h4>字典项信息</h4>
 {fields.map(({key,name:i})=><Space key={key} align="start" wrap>
 <Form.Item name={[i,'value']} rules={required}><Input placeholder="字典项值" style={{width:116}}/></Form.Item>
 <Form.Item name={[i,'name']} rules={required}><Input placeholder="字典项名称" style={{width:116}}/></Form.Item>
 <Form.Item name={[i,'weight']} rules={[{required:true}]}><Input type="number" placeholder="排序权重值" style={{width:90}}/></Form.Item>
 <Form.Item name={[i,'enabled']} valuePropName="checked"><Switch checkedChildren="正常" unCheckedChildren="停用"/></Form.Item>
 {!read&&<Button type="link" danger disabled={i<(row.items?.length||0)||fields.length===1} onClick={()=>remove(i)}>删除</Button>}
 </Space>)}
 {!read&&<Button onClick={()=>add({...fresh})}>新增字典项</Button>}
 </>}</Form.List></Form></FormDialog>
}
function Directory({route,openWorkspaceTab,onExport,role,changeRole}){
 const manage=canManage(role,route);
 const key='tc:eiam:51:'+route,group=route==='groups',init=route==='init',dict=route==='dict';
 const [data,setData]=useState(()=>JSON.parse(localStorage.getItem(key)||'null')||seeds[route]);
 const [query]=Form.useForm(),[filters,filter]=useState({}),[search,find]=useState(''),[detail,show]=useState(null),[members,select]=useState([]),[prefs,customize]=useState();
 const [word,lookup]=useState(''),[dept,setDept]=useState();
 const [team,setTeam]=useState(()=>Object.keys(data)[0]),[term,setTerm]=useState(''),[checked,check]=useState([]),[page,go]=useState(1),[size,setSize]=useState(50);
 const target=useRef(),table=useRef(),[height,resize]=useState(300);
 useLayoutEffect(()=>{const obs=new ResizeObserver(([e])=>resize(Math.max(48,e.contentRect.height-48)));obs.observe(table.current);return ()=>obs.disconnect()},[]);
 function save(next){localStorage.setItem(key,JSON.stringify(next));setData(next);check([])}
 function reset(){query.resetFields();filter({});find('');go(1);check([])}
 function commit(row,transitionLabel,switches=[]){
  if(!transitionLabel&&!manage)return;
  const stamp=new Date().toLocaleString('sv-SE'),prior=JSON.parse(localStorage.getItem(key)||'null')||data;
  const next={...meta,time:stamp,...row,updater:role,id:row.id||crypto.randomUUID(),updated:stamp};
  if(init){
   const previous=prior.find(item=>item.id===next.id);
   const action=transitionLabel||(next.state==='待发布'?'保存并执行':previous?'编辑':'新增');
   next.audit=[...(previous?.audit||[]),...releaseLog(next,action,role,stamp),...switches.map(({before,after})=>({actor:role,time:stamp,area:'初始化配置',action:'切换所属系统',target:next.name,change:before+' → '+after,before,after}))];
  }
  save([next,...prior.filter(r=>r.id!==next.id)]);reset();
 }
 const accounts=JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null')?.accounts||{};
 const raw=group?(data[team]||[]).map(id=>people.find(r=>r.id===id)):dict?data.map(r=>({...r,count:r.items.length})):route==='users'?data.map(r=>({...r,state:accounts[r.name]||r.state})):data;
 const results=raw.filter(r=>Object.entries(filters).every(([k,v])=>!v||(k==='time'?r.time.slice(0,10)>=v[0].format('YYYY-MM-DD')&&r.time.slice(0,10)<=v[1].format('YYYY-MM-DD'):k==='person'?r.id===v||r.name.includes(v):['id','code','state','system'].includes(k)?[].concat(v).includes(r[k]):String(r[k]).includes(v)))&&Object.values(r).some(v=>String(v).includes(search)));
 const current=Math.min(page,Math.max(1,Math.ceil(results.length/size))),rows=results.slice((current-1)*size,current*size);
 const labels=columns[route];
 const fields=(init?['code','name','system','state','creator','time']:dict?['code','name','system','time']:group?['person','dept']:['id','name','dept','job','kind','state']).map(k=>({key:k,label:labels[k]||'用户',options:k==='state'?(init?['草稿','待发布','已发布']:['正常','冻结','注销']):k==='kind'?['正式员工']:undefined,render:k==='time'?()=> <DatePicker.RangePicker/>:k==='system'?()=> <Select allowClear mode={init?'multiple':undefined} options={systems.map(value=>({value}))}/>:undefined}));
 const cols=(prefs||Object.keys(labels).map(key=>({key}))).filter(f=>Object.hasOwn(labels,f.key)&&f.visible!==false).map(f=>({title:labels[f.key],dataIndex:f.key,key:f.key,ellipsis:true,fixed:f.pin||undefined,width:['time','updated'].includes(f.key)?190:145}));
 cols.unshift({title:'序号',width:52,render:(_,r,i)=>(current-1)*size+i+1});
 function editor(row,read=false){const title='初始化配置-'+(read?'详情':row?'编辑':'新增');openWorkspaceTab({key:title+(row?.id||''),title,read,row,rows:data,commit})}
 function remove(ids){save({...data,[team]:data[team].filter(id=>!ids.includes(id))})}
 function transition(row,label){
  if(!canTransition(role,label,row.state))return;
  Modal.confirm({okText:'确定',cancelText:'取消',title:'确定'+label+'该需求？',onOk:()=>{
   const latest=JSON.parse(localStorage.getItem(key)||'null')?.find(item=>item.id===row.id);
   if(!canTransition(role,label,latest?.state))return;
   commit({...latest,state:label==='发布'?'已发布':'草稿'},label);
  }})}
 function actions(r){
  const link=(label,fn)=><Button key={label} type="link" onClick={fn}>{label}</Button>;
  if(group)return manage&&<ConfirmBubble title="确认删除成员？" onConfirm={()=>remove([r.id])}><Button type="link" danger>删除</Button></ConfirmBubble>;
  if(init){
   const draft=r.state==='草稿',published=r.state==='已发布',label=published?'撤销发布':'发布';
   const copy=()=>navigator.clipboard.writeText(JSON.stringify(r)).then(()=>message.success('已复制'),()=>message.error('无法访问剪贴板'));
   return <Space size={12}>{draft?(manage&&link('编辑',()=>editor(r))):(canTransition(role,label,r.state)&&link(label,()=>transition(r,label)))}{link('详情',()=>editor(r,true))}
   {published?link('复制json',copy):<Dropdown trigger={['click']} menu={{items:[...(manage?[{key:'state',label:draft?'删除':'退回草稿',danger:draft}]:[]),{key:'copy',label:'复制json'}],onClick:({key})=>key==='copy'?copy():draft?Modal.confirm({okText:'确定',cancelText:'取消',title:'您确定要删除吗？',onOk:()=>save(data.filter(x=>x.id!==r.id))}):transition(r,'退回草稿')}}><Button type="link">更多</Button></Dropdown>}</Space>
  }
  return <Space size={12}>{dict&&manage&&link('编辑',()=>show({row:r}))}{link('详情',()=>show({row:r,read:true}))}</Space>
 }
 cols.push({title:'操作',className:'tc-table-actions',fixed:'right',width:init?216:dict?100:80,render:(_,r)=>actions(r)});
 const add=<ListAction kind="create" type="primary" onClick={()=>init?editor():show({row:{}})}>新增</ListAction>;
 function download(){
 const rows=exportScope(results,checked).rows;
 onExport(rows.flatMap(r=>r.items.map(i=>({...r,item:i.name,value:i.value,weight:i.weight,status:i.enabled?'正常':'停用'}))),{format:'xlsx',name:'数据字典.xlsx',columns:Object.entries({code:'字典编码',name:'字典名称',kind:'字典类型',system:'所属系统',note:'字典描述',value:'字典项值',item:'字典项名称',weight:'排序权重值',status:'字典项状态',creator:'创建人',time:'创建时间',updater:'更新人',updated:'更新时间'})});
 }
 const close=()=>{show(null);select([]);lookup('');setDept()};
 const list=<main className="inspection-plans" style={{flex:1,minWidth:0}}>
 <QueryForm form={query} fields={fields} name={'eiam-'+route} onQuery={v=>{filter(v);go(1);check([])}} onReset={reset}/>
 <section data-tc-workspace-region={group?true:undefined} className="plan-result inspection-result" ref={target}>
 <ListToolbar targetRef={target} onSearch={v=>{check([]);find(v);go(1)}} columns={Object.entries(labels)} onColumns={customize} actions={<>{manage&&(init||dict||group&&team)&&add}{dict&&manage&&<ListAction kind="export" onClick={download}>导出</ListAction>}{group&&manage&&<Button disabled={!checked.length} onClick={()=>Modal.confirm({okText:'确定',cancelText:'取消',title:'确定删除选中的成员？',onOk:()=>remove(checked)})}>批量删除</Button>}<Select aria-label="演示角色" value={role} style={{width:132}} options={demoRoles.map(value=>({value}))} onChange={value=>{sessionStorage.setItem('tc:eiam:role',value);location.reload()}}/></>}/>
 <div ref={table} className={'inspection-table'+(rows.length?'':' is-empty')}>
 <StandardTable size="small" columns={cols} rowKey="id" dataSource={rows} pagination={false} rowSelection={group||dict?{selectedRowKeys:checked,onChange:check,fixed:true}:undefined} scroll={{x:cols.reduce((a,b)=>a+b.width,group||dict?32:0),y:height}}/>
 {!rows.length&&<div className="inspection-empty"><Empty image="no-results.svg" description="无搜索结果"><Button type="link" onClick={reset}>清空筛选</Button></Empty></div>}
 </div>
 <ListPagination className="plan-pagination" current={current} pageSize={size} total={results.length} showTotal={n=>'共 '+n+' 条'} showSizeChanger onChange={(p,s)=>{go(p);setSize(s)}}/>
 </section>
 {detail&&(group?<FormDialog open title="新增成员" okText="保存" okButtonProps={{disabled:!members.length}} onCancel={close} onOk={()=>{save({...data,[team]:[...members,...data[team]]});close()}}>
 <Space><Input allowClear placeholder="请输入工号或姓名" value={word} onChange={e=>lookup(e.target.value)}/><Select allowClear placeholder="所属部门" style={{width:160}} value={dept} options={['信息中心','运营中心'].map(value=>({value}))} onChange={setDept}/></Space>
 <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:12}}>
 <div style={{height:230,overflow:'auto'}}>{people.filter(p=>(!dept||p.dept===dept)&&(!word||p.name.includes(word)||p.id===word)).map(p=><div key={p.id} style={{lineHeight:'32px'}}><Checkbox disabled={data[team].includes(p.id)} checked={members.includes(p.id)} onChange={e=>select(e.target.checked?[...members,p.id]:members.filter(id=>id!==p.id))}>{p.id} {p.name}</Checkbox></div>)}</div>
 <div>已选择人员（{members.length}）{members.map(id=><div key={id}><Tag closable onClose={()=>select(members.filter(x=>x!==id))}>{people.find(p=>p.id===id).name}</Tag></div>)}</div></div>
 </FormDialog>:dict?<Dictionary {...detail} close={close} commit={commit} data={data}/>:<Drawer open title="用户详情" size="min(640px,100vw)" onClose={close}>
 <Descriptions column={1} bordered items={Object.entries(labels).map(([k,label])=>({key:k,label,children:detail.row[k]}))}/>
 </Drawer>)}
 </main>;
 return group?<div style={{display:'flex',height:'100%',gap:8}}><aside data-tc-workspace-region style={{padding:12,background:'white',width:220}}><Input allowClear placeholder="用户组名称" value={term} onChange={e=>setTerm(e.target.value)}/>{Object.keys(data).filter(t=>t.includes(term)).map(t=><Button type="text" block key={t} style={{marginTop:8,textAlign:'left',background:t===team?'#f0f7ff':'',color:t===team?'#3370ff':''}} onClick={()=>{setTeam(t);reset()}}>{t}</Button>)}</aside>{list}</div>:list;
}
export default function Eiam(props){
 const [role,changeRole]=useState(()=>sessionStorage.getItem('tc:eiam:role')||demoRoles[0]);
 if(props.workspacePage)return <Editor {...props}/>;
 return <Directory key={role} {...props} role={role} changeRole={changeRole}/>;
}
