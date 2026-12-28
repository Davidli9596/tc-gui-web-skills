"""Small regression fixture, no Demo generation."""
from pathlib import Path
from tempfile import TemporaryDirectory
from portable_zip import pack_verified

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    for i,prefix in enumerate(('', 'tc-gui-web-skills/assets/tongchi-web-starter/')):
        files = {prefix+name:content for name,content in {
            'index.html':b'entry', '运单事件.csv':'事件,时间'.encode(),
            '运单回执.pdf':b'%PDF-\x00\xff', '资料/权限 中文.xlsx':b'abc', '空文件.txt':b''
        }.items()}
        pack_verified(root/'中文 安装包.zip',files,root/str(i))
    print('PASS ZIP Python + native: flat, nested, Chinese, spaces, binary, empty')
    for bad in ['CON.csv','目录/LPT1.txt','a?.txt','目录./a','a ','../x','C:/x','a|b','a'*256]:
        try:
            pack_verified(root/'bad.zip',{bad:b'x'},root/'failed')
        except ValueError:
            continue
        raise AssertionError(bad)
    for pair in [('中文A.csv','中文a.csv'),('A','a/b'),('dir/x','DIR/y')]:
        try:
            pack_verified(root/'bad.zip',dict.fromkeys(pair,b'x'),root/'failed')
        except ValueError:
            continue
        raise AssertionError(pair)
    print('PASS Windows path guards')
