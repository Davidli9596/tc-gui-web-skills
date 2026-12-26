"""Compare separately supplied original text with the proposed business plan."""
import hashlib
import json
import re
from pathlib import Path

DECLARATION = re.compile(
    r'(?:本需求所属系统|需求归属(?:系统)?|主系统|目标系统|PRD\s*所属系统|所属系统为|'
    r'^(?:\s*所属系统(?=\s*[:：])|\s*(?:本需求|本文档)属于))'
    r'\s*(?:明确)?\s*(?:为|是|[:：])?\s*([A-Za-z][A-Za-z0-9-]*)',re.I|re.M)


def verify_text(text, app, original=False):
    code,name=app['name'].split(maxsplit=1)
    text=text.strip()
    # Metadata ends at the document body. Embedded forms may describe other systems.
    header='\n'.join(text.splitlines()[:12])
    if original:
        title=next((line for line in header.splitlines() if re.match(r'^\d+_[A-Za-z]',line)),None)
        if title and re.match(r'^\d+_([A-Za-z0-9-]+)',title)[1].upper()!=code.upper():
            raise ValueError('原始文档标题与目标系统冲突，请询问产品')
        if not (re.search(r'(?<![a-zA-Z0-9])'+re.escape(code)+r'\s*'+re.escape(name),header,re.I)
                or any(m[1].upper()==code.upper() for m in DECLARATION.finditer(header))):
            raise ValueError('原文缺少明确归属，请核对原始标题或提供产品确认的归属声明')
    for match in DECLARATION.finditer(text):
        if original and match.start()>=len(header) and re.match(r'\s*所属系统\s*[:：]',match[0]):
            previous=text[:match.start()].rstrip().splitlines()[-4:]
            if any(re.match(r'产品版本号[:：]',line) for line in previous) and any(
                    re.match(r'需求编码[:：]',line) for line in previous):
                continue
        if match[1].upper()!=code.upper():
            raise ValueError('原文明确归属 '+match[1]+'，与 '+code+' 冲突，请询问产品')


def review(plan, path, app):
    originals=json.loads(Path(path).read_text(encoding='utf-8'))
    if not isinstance(originals,dict) or originals.keys()!=plan['sources'].keys():
        raise ValueError('原始材料与需求来源不一一对应')
    hashes={}
    for key,url in plan['sources'].items():
        item=originals[key]
        if not isinstance(item,dict) or item.get('url')!=url or not isinstance(item.get('text'),str):
            raise ValueError('原始来源地址或正文缺失 '+key)
        text=item['text']
        verify_text(text,app,original=True)
        hashes[key]=hashlib.sha256(text.encode()).hexdigest()
    if len(set(hashes.values()))!=len(hashes):
        raise ValueError('不同来源重复使用相同原文')
    return hashes
