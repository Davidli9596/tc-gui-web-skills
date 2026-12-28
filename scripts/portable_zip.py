"""Common ZIP writer for Demo artifacts and tracked Skill releases."""
from pathlib import Path
import os, re, shutil
import hashlib
import subprocess
import tempfile
import zipfile


def check_paths(files):
    # Win32 names are case-insensitive by default, including directory names.
    seen = {}
    reserved = re.compile(r'(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³])', re.I)
    for name in files:
        parts = name.split('/')
        for i, part in enumerate(parts, 1):
            if (not part or part.endswith((' ', '.')) or
                    re.search(r'[<>:"\\|?*\x00-\x1f]', part) or
                    reserved.fullmatch(part.split('.')[0].rstrip()) or
                    len(part.encode('utf-16-le')) > 510):
                raise ValueError('Windows 非法路径 '+name)
            prefix = '/'.join(parts[:i])
            value = (prefix, i == len(parts))
            if seen.setdefault(prefix.upper(), value) != value:
                raise ValueError('Windows 路径冲突 '+name)


def extract_native(candidate, native):
    if os.name != 'nt':
        subprocess.run(['unzip','-q',str(candidate.resolve()),'-d',str(native)],
                       stdin=subprocess.DEVNULL,check=True)
        return
    shells = [path for cmd in ('powershell.exe', 'pwsh.exe') if (path := shutil.which(cmd))]
    if not shells:
        raise RuntimeError('Windows 需要 PowerShell Expand-Archive')
    for i, shell in enumerate(shells):
        dest = native.parent / ('windows'+str(i))
        subprocess.run([shell, '-NoProfile', '-NonInteractive', '-Command',
                        "$ErrorActionPreference='Stop'; "
                        "Import-Module (Join-Path $PSHOME 'Modules/Microsoft.PowerShell.Archive/Microsoft.PowerShell.Archive.psd1') -Force; "
                        "Expand-Archive -LiteralPath $env:TC_ARCHIVE -DestinationPath $env:TC_DEST"],
                       env=dict(os.environ, TC_ARCHIVE=str(candidate.resolve()), TC_DEST=str(dest.resolve())),
                       check=True, stdin=subprocess.DEVNULL)
        print('PASS Expand-Archive',shell)
    return [native.parent / ('windows'+str(i)) for i in range(len(shells))]


def pack_verified(archive, files, unpack):
    """files maps relative POSIX paths to bytes. Only promote verified output."""
    archive = Path(archive)
    if not files:
        raise ValueError('空包')
    check_paths(files)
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
        outputs = extract_native(candidate, native) or [native]
        for folder in [Path(unpack), *outputs]:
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
    print('PASS Python + native',len(files),hashlib.sha256(output.read_bytes()).hexdigest())
