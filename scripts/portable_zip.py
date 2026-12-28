"""Common ZIP writer for Demo artifacts and tracked Skill releases."""
from pathlib import Path, PurePosixPath
import hashlib
import subprocess
import tempfile
import zipfile


def pack_verified(archive, files, unpack):
    """files maps relative POSIX paths to bytes. Only promote verified output."""
    archive = Path(archive)
    if not files:
        raise ValueError('空包')
    for name in files:
        path = PurePosixPath(name)
        if (not path.parts or path.is_absolute() or '..' in path.parts or
                str(path) != name or any(c in name for c in ('\\', ':', '\0'))):
            raise ValueError('非法路径 '+name)
    with tempfile.TemporaryDirectory(dir=archive.parent) as temp:
        candidate = Path(temp)/'candidate.zip'
        with zipfile.ZipFile(candidate,'w') as z:
            for name, data in sorted(files.items()):
                info = zipfile.ZipInfo(name)
                # Apple's Info-ZIP may transcode DOS paths even with bit 11 set.
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(candidate) as z:
            if sorted(z.namelist()) != sorted(files) or z.testzip():
                raise ValueError('ZIP 清单或 CRC 错误')
            for i in z.infolist():
                if not i.filename.isascii() and (i.create_system != 3 or not i.flag_bits & 0x800):
                    raise ValueError('ZIP 中文路径元数据错误 '+i.filename)
            z.extractall(unpack)
        native = Path(temp)/'native'
        subprocess.run(['unzip','-q',str(candidate.resolve()),'-d',str(native)],
                       stdin=subprocess.DEVNULL,check=True)
        for folder in (Path(unpack),native):
            actual = {p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file()}
            if actual != set(files):
                raise ValueError('解压路径不一致 '+repr(actual ^ set(files)))
            for name,data in files.items():
                if (folder/name).read_bytes() != data:
                    raise ValueError('解压内容不一致 '+name)
        candidate.replace(archive)


if __name__ == '__main__':
    import sys, io, tarfile
    root = Path(__file__).resolve().parents[1]
    tag = sys.argv[1]
    output = Path(sys.argv[2]).resolve()
    if not tag.startswith('v0.') or tag != 'v'+(root/'VERSION').read_text().strip():
        raise ValueError('标签与版本不一致')
    raw = subprocess.check_output(['git','archive','--format=tar',tag],cwd=root)
    with tarfile.open(fileobj=io.BytesIO(raw)) as tar:
        files = {}
        for item in tar:
            if item.isdir():
                continue
            if not item.isfile():
                raise ValueError(item.name)
            files['tc-gui-web-skills/'+item.name] = tar.extractfile(item).read()
    if files['tc-gui-web-skills/VERSION'].decode().strip() != tag[1:]:
        raise ValueError('包版本不一致')
    with tempfile.TemporaryDirectory() as unpack:
        pack_verified(output,files,unpack)
    print('PASS Python + unzip',len(files),hashlib.sha256(output.read_bytes()).hexdigest())
