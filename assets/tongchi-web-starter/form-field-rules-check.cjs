const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const Module=require('node:module');
const path=require('node:path');
const filename=path.join(__dirname,'form-field-validation.js');
const compiled=buildSync({entryPoints:[filename],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
const mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;mod._compile(compiled,filename);
const {validateFieldValue:validate,validateFieldConfiguration:configure,formatFieldNumber:format}=mod.exports;
const types=['单行文字','多行文字','数字','链接','日期','起止时间','单项选择','下拉选择','多项选择','附件上传'];
const field=(type,settings={},extra={})=>({type,title:type,required:true,options:[{id:1,label:'一'},{id:2,label:'二'},{id:3,label:'三'}],settings,...extra});
let count=0;
function test(label,actual,expected){assert.equal(actual,expected,label);count++;console.log('PASS '+label);}
const val=(type,s,value,expected,label,context)=>test(type+' '+label,validate(field(type,s),value,context),expected);
const cfg=(type,s,expected,label)=>test(type+' '+label,configure(field(type,s)),expected);
for(const type of types){test(type+' 空必填',validate(field(type),null),'请填写此字段');test(type+' 空非必填',validate(field(type,{}, {required:false}),null),null);test(type+' 空标题',configure(field(type,{}, {title:' '})),'请输入字段标题');}
for(const type of types.slice(0,2)){
 const s={limitLength:true,minLength:2,maxLength:3};
 for(const [v,e] of [['a','字数超出允许范围'],['中😀',null],['abc',null],['abcd','字数超出允许范围']])val(type,s,v,e,'字数 '+v);
 cfg(type,{...s,minLength:4},'字数范围不正确','倒置限制');cfg(type,{...s,defaultValue:'abcd'},'字数超出允许范围','默认值超限');
}
val('单行文字',{unique:true},'A','该值已存在','重复值',{existingValues:['A']});val('单行文字',{unique:true},'B',null,'唯一值',{existingValues:['A']});
const num={limitRange:true,min:-2,max:2,decimals:2,minDecimals:1};
for(const [v,e] of [[-2,null],[-2.01,'数值超出允许范围'],[0,null],[2,null],[2.01,'数值超出允许范围'],['1.23',null],['1.234','最多允许2位小数'],['1e-3','最多允许2位小数'],['1e-2',null]])val('数字',num,v,e,'边界 '+v);
cfg('数字',{...num,min:3},'数值范围不正确','倒置范围');cfg('数字',{...num,minDecimals:3},'小数位范围不正确','精度倒置');cfg('数字',{decimals:21},'小数位范围不正确','超出20位');cfg('数字',{decimals:2,defaultValue:1.234},'最多允许2位小数','默认值精度');val('数字',{decimals:0},'1.1','最多允许0位小数','整数精度');test('金额千分位及最少小数',format(1234.5,{grouping:true,minDecimals:2,numberStyle:'decimal-amount'}),'¥ 1,234.50');val('数字',{decimals:20},'0.12345678901234567890',null,'20位精度');val('数字',{decimals:20},'0.123456789012345678901','最多允许20位小数','21位精度');test('20位精度显示不丢失',format('0.12345678901234567890',{decimals:20}),'0.12345678901234567890');test('精度错误不静默舍入',format(1.234,{decimals:2}), '1.234');
for(const [v,e] of [['https://example.com',null],['http://example.com/a',null],['invalid','请输入有效链接'],['javascript:alert(1)','请输入有效链接']])val('链接',{},v,e,'URL '+v);
val('链接',{unique:true},'https://example.com','该值已存在','重复URL',{existingValues:['https://example.com']});cfg('链接',{defaultValue:'bad'},'请输入有效链接','默认URL');
val('日期',{},'2028-02-29',null,'闰日');val('日期',{},'invalid','请选择有效日期','无效日期');val('日期',{},'2026-02-29','请选择有效日期','非闰年日期');
for(const [v,e] of [[['2026-01-01','2026-01-01'],null],[['2026-01-01','2026-01-02'],null],[['2026-01-02','2026-01-01'],'结束时间不能早于开始时间'],[['2026-01-01',null],'结束时间不能早于开始时间']])val('起止时间',{},v,e,'区间 '+v);
cfg('起止时间',{defaultValue:['2026-01-02','2026-01-01']},'结束时间不能早于开始时间','默认区间');
for(const type of ['单项选择','下拉选择','多项选择']){
 const mult=type==='多项选择',v=x=>mult?[x]:x;
 val(type,{},v(1),null,'已存在选项');val(type,{},v(4),'请选择有效选项','失效选项');val(type,{other:true},v('other'),null,'其他选项');val(type,{},v('other'),'请选择有效选项','关闭其他');cfg(type,{defaultValue:v(4)},'请选择有效选项','失效默认值');test(type+' 空选项',configure(field(type,{}, {options:[]})),'请完善选项内容');}
const many={limitChoices:true,minChoices:2,maxChoices:2};for(const [v,e] of [[[1],'所选数量超出允许范围'],[[1,2],null],[[1,2,3],'所选数量超出允许范围'],[[1,1],'请选择有效选项']])val('多项选择',many,v,e,'数量 '+v);cfg('多项选择',{...many,minChoices:3},'选项数量范围不正确','倒置数量');
const files={maxMB:1,limitCount:true,maxFiles:2,limitTypes:true,fileTypes:'.pdf,.png'};const f=(name,size)=>({name,size});const mb=1024*1024;
for(const [v,e] of [[[f('a.PDF',mb)],null],[[f('a.pdf',mb+1)],'附件体积超过上限'],[[f('a.pdf',1),f('b.png',1)],null],[[f('a.pdf',1),f('b.png',1),f('c.pdf',1)],'附件数量超过上限'],[[f('a.exe',1)],'附件类型不在允许范围内']])val('附件上传',files,v,e,'文件 '+v.map(x=>x.name+':'+x.size));
cfg('附件上传',{...files,maxMB:0},'附件体积上限不正确','零体积');cfg('附件上传',{...files,maxFiles:0},'附件数量上限不正确','零数量');cfg('附件上传',{...files,fileTypes:''},'请设置允许文件类型','空类型');cfg('附件上传',{...files,files:[f('a.exe',1)]},'附件类型不在允许范围内','非法默认附件');
console.log(`PASS ${count} 个属性/值/边界断言`);
