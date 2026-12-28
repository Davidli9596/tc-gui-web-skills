"""Build a single-domain archive and verify exactly the extracted deliverable."""
import argparse,json,shutil,subprocess,tempfile,zipfile
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('project',type=Path)
parser.add_argument('--plan',required=True,type=Path)
parser.add_argument('--preview',action='store_true')
parser.add_argument('--originals',type=Path,required=True,help='Separate UTF-8 JSON keyed by source id with url and original text')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
base=root/'assets/tongchi-web-starter'
project=args.project.resolve()
plan=json.loads(args.plan.read_text())
from business_gate import validate
digests=validate(plan,args.originals)
def require(test,msg):
    if not test:raise SystemExit(msg)
require(digests==json.loads((project/'.source-review.json').read_text()),'原始材料已变更，需重新独立核对并初始化')
require(plan==json.loads((project/'business-plan.json').read_text()),'项目与外部需求清单不一致')
require(plan['version']==(root/'VERSION').read_text().strip(),'版本不一致')
require(plan['mode']==('preview' if args.preview else 'delivery'),'预览不可正式交付')
app=json.loads((base/'business-entries.json').read_text())[plan['app']]
require(app['system']==plan['system'],'业务不一致')
for f in ['page-contract.cjs','delivery-check.cjs','business-entries.json','verify-project.cjs','list-contract.cjs','export-policy.mjs','export-policy-check.cjs']:
    require((project/f).read_bytes()==(base/f).read_bytes(),'验收组件版本不匹配 '+f)
subprocess.run(['node','export-policy-check.cjs'],cwd=project,check=True)
if plan['system']=='eiam':
    require((project/'eiam-page.cjs').read_bytes()==(base/'eiam-page.cjs').read_bytes(),'菜单专项脚本不匹配')
if plan['app']=='eiam' and plan['runner']=='eiam-regression.cjs':
    for test in base.glob('eiam-*.cjs'):
        require((project/test.name).read_bytes()==test.read_bytes(),'专项脚本不匹配 '+test.name)
require((project/'index.html').read_bytes()==(project/app['entry']).read_bytes(),'默认入口与业务入口不一致')
subprocess.run([str(project/'node_modules/.bin/esbuild'),'components.jsx','--bundle','--minify','--format=iife','--legal-comments=eof','--loader:.csv=dataurl','--loader:.svg=dataurl','--outfile=ant-components.js'],cwd=project,check=True)
name=plan['app']+'-'+plan['mode']+'-'+plan['version']
files=['index.html','ant-components.js',*app.get('extra',[]),*app.get('assets',[])]
files.extend(p.name for p in project.iterdir() if p.suffix in ('.css','.svg'))
with tempfile.TemporaryDirectory(dir=project.parent) as tmp:
    stage=Path(tmp)/'build'
    stage.mkdir()
    archive=Path(tmp)/(name+'.zip')
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(set(files)):
            require(Path(f).name==f and not (project/f).is_symlink(),'非法产物路径')
            shutil.copyfile(project/f,stage/f)
            z.write(stage/f,f)
    unpack=Path(tmp)/'unpacked'
    with zipfile.ZipFile(archive) as z:
        require(not z.testzip() and set(z.namelist())==set(files),'ZIP 清单不一致')
        z.extractall(unpack)
    for f in files:require((unpack/f).read_bytes()==(project/f).read_bytes(),'文件不一致 '+f)
    for spec in plan['pages']:
        if spec.get('type','list')!='list':continue
        url=(unpack/'index.html').as_uri()+'?route='+spec['route']
        subprocess.run(['node','verify-project.cjs',url,'--standard-list','--system='+plan['system'],'--route='+plan['system']+':'+spec['route'],'--menus='+','.join(spec.get('menus',plan['menus'])),'--actions='+','.join(spec['actions']),'--skill-version='+plan['version']],cwd=project,check=True)
    subprocess.run(['node','delivery-check.cjs',str(stage),str(unpack)]+(['--preview'] if args.preview else []),cwd=project,check=True)
    output=project.parent/archive.name
    archive.replace(output)
    print('VERIFIED',plan['mode'],output)
