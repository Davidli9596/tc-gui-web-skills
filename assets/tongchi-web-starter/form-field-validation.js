import dayjs from 'dayjs';

const choices=new Set(['单项选择','下拉选择','多项选择']);
const blank=value=>value==null||value===''||typeof value==='string'&&!value.trim()||Array.isArray(value)&&!value.length;
const outside=(value,min,max)=>(min!=null&&value<min)||(max!=null&&value>max);
const decimalPlaces=value=>{
  const [coefficient,exponent='0']=String(value).toLowerCase().split('e');
  return Math.max(0,(coefficient.split('.')[1]||'').length-Number(exponent));
};
const validDate=value=>dayjs(value).isValid()&&(!(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))||dayjs(value).format('YYYY-MM-DD')===value);
const permitted=(field)=>new Set([...(field.options||[]).map(option=>option.id),...(field.settings?.other?['other']:[])]);
const fileExtensions=settings=>(settings.fileTypes||'').toLowerCase().split(',').map(value=>value.trim()).filter(Boolean);

export function validateFieldValue(field,value,{checkRequired=true,existingValues=[]}={}) {
  if(blank(value))return checkRequired&&field.required?'请填写此字段':null;
  const settings=field.settings||{};
  if(['单行文字','多行文字'].includes(field.type)) {
    if(typeof value!=='string')return '请输入文字';
    if(settings.limitLength&&outside(Array.from(value).length,settings.minLength,settings.maxLength))return '字数超出允许范围';
  }
  if(field.type==='链接') {
    try { const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||!url.hostname)return '请输入有效链接'; }
    catch { return '请输入有效链接'; }
  }
  if(settings.unique&&['单行文字','链接'].includes(field.type)&&existingValues.includes(value))return '该值已存在';
  if(field.type==='数字') {
    if(!Number.isFinite(Number(value)))return '请输入有效数字';
    if(settings.limitRange&&outside(Number(value),settings.min,settings.max))return '数值超出允许范围';
    if(settings.decimals!=null&&decimalPlaces(value)>settings.decimals)return `最多允许${settings.decimals}位小数`;
  }
  if(field.type==='日期'&&!validDate(value))return '请选择有效日期';
  if(field.type==='起止时间'&&(!Array.isArray(value)||value.length!==2||value.some(item=>!item||!validDate(item))||dayjs(value[1]).isBefore(dayjs(value[0]))))return '结束时间不能早于开始时间';
  if(choices.has(field.type)) {
    const multiple=field.type==='多项选择';
    const selected=multiple?value:[value];
    if(!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(item=>!permitted(field).has(item)))return '请选择有效选项';
    if(multiple&&settings.limitChoices&&outside(selected.length,settings.minChoices,settings.maxChoices))return '所选数量超出允许范围';
  }
  if(field.type==='附件上传') {
    if(!Array.isArray(value))return '请选择附件';
    if(settings.limitCount&&settings.maxFiles!=null&&value.length>settings.maxFiles)return '附件数量超过上限';
    if(value.some(file=>(file.size??0)>(settings.maxMB??20)*1024*1024))return '附件体积超过上限';
    const extensions=fileExtensions(settings);
    if(settings.limitTypes&&extensions.length&&value.some(file=>!extensions.some(ext=>file.name.toLowerCase().endsWith(ext))))return '附件类型不在允许范围内';
  }
  return null;
}

export function validateFieldConfiguration(field) {
  const s=field.settings||{};
  if(!field.title?.trim())return '请输入字段标题';
  const limit=(active,min,max,integer)=>active&&([min,max].some(v=>v!=null&&(!Number.isFinite(Number(v))||integer&&(!Number.isInteger(v)||v<0)))||min!=null&&max!=null&&min>max);
  if(['单行文字','多行文字'].includes(field.type)&&limit(s.limitLength,s.minLength,s.maxLength,true))return '字数范围不正确';
  if(field.type==='数字') {
    if(limit(s.limitRange,s.min,s.max,false))return '数值范围不正确';
    if([s.minDecimals,s.decimals].some(v=>v!=null&&(!Number.isInteger(v)||outside(v,0,20)))||s.minDecimals!=null&&s.decimals!=null&&s.minDecimals>s.decimals)return '小数位范围不正确';
  }
  if(choices.has(field.type)) {
    if(!field.options?.length||field.options.some(option=>!option.label.trim()))return '请完善选项内容';
    if(field.type==='多项选择'&&(limit(s.limitChoices,s.minChoices,s.maxChoices,true)||s.limitChoices&&s.minChoices>permitted(field).size))return '选项数量范围不正确';
  }
  if(field.type==='附件上传') {
    if(s.maxMB!=null&&(!Number.isFinite(s.maxMB)||s.maxMB<=0))return '附件体积上限不正确';
    if(s.limitCount&&(!Number.isInteger(s.maxFiles)||s.maxFiles<1))return '附件数量上限不正确';
    if(s.limitTypes&&!fileExtensions(s).length)return '请设置允许文件类型';
  }
  return validateFieldValue(field,s.defaultValue??s.files,{checkRequired:false});
}

// Fractional minimum controls display padding; maximum is checked against the entered value.
export function formatFieldNumber(value,settings={}) {
  if(blank(value)||!Number.isFinite(Number(value)))return '';
  const raw=String(value);
  const minimum=Math.min(20,Math.max(0,settings.minDecimals||0));
  if(settings.numberStyle==='percent')return Number(raw).toLocaleString('zh-CN',{style:'percent',useGrouping:!!settings.grouping,minimumFractionDigits:minimum,maximumFractionDigits:Math.max(minimum,Math.min(20,decimalPlaces(value)))});
  const [coefficient,exponent='0']=raw.toLowerCase().replace(/^[-+]/,'').split('e');
  const [integer,fraction='']=coefficient.split('.');
  const digits=integer+fraction;
  const power=Number(exponent);
  if(!Number.isFinite(power)||Math.abs(power)>324)return raw;
  const point=integer.length+power;
  const whole=point<=0?'0':digits.slice(0,point).padEnd(point,'0');
  const decimal=(point<0?'0'.repeat(-point)+digits:digits.slice(point)).padEnd(minimum,'0');
  const grouped=settings.grouping?whole.replace(/\B(?=(\d{3})+(?!\d))/g,','):whole;
  const formatted=(raw.startsWith('-')?'-':'')+grouped+(decimal?'.'+decimal:'');
  return settings.showAmount||settings.numberStyle==='decimal-amount'?'¥ '+formatted:formatted;
}

export async function compressFieldImage(file,settings={}) {
  if(!settings.compressImages||!['image/jpeg','image/png','image/webp'].includes(file.type))return file;
  let bitmap;
  try {
    bitmap=await createImageBitmap(file);
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type,0.8));
    return blob&&blob.type===file.type&&blob.size<file.size?new File([blob],file.name,{type:file.type,lastModified:file.lastModified}):file;
  } catch {return file;}
  finally {bitmap?.close();}
}
