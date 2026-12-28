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
        pack_verified(root/'test.zip',files,root/str(i))
    print('PASS ZIP Python + unzip: flat, nested, Chinese, spaces, binary, empty')
