#!/usr/bin/env python3
"""Check the configured GitHub remote and install a newer tagged Skill release."""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SKILL = "tc-gui-web-skills"
SEMVER = re.compile(
    r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
    r"(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?",
    re.ASCII,
)


def version_key(value):
    match = SEMVER.fullmatch(value)
    if not match:
        raise ValueError(f"invalid semantic version: {value}")
    major, minor, patch, prerelease = match.groups()
    identifiers = []
    for part in prerelease.split(".") if prerelease else ():
        if part.isdecimal() and len(part) > 1 and part.startswith("0"):
            raise ValueError(f"invalid numeric prerelease identifier: {part}")
        identifiers.append((0, int(part)) if part.isdecimal() else (1, part))
    return (int(major), int(minor), int(patch), prerelease is None, tuple(identifiers))


def git(*args, cwd=None):
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    result = subprocess.run(
        ["git", *args], cwd=cwd, env=env, check=True,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=45,
    )
    return result.stdout.strip()


def repository(root):
    remote = os.environ.get("TC_GUI_WEB_SKILLS_GITHUB_URL")
    config = root / "release-source.json"
    if not remote and config.is_file():
        remote = json.loads(config.read_text(encoding="utf-8"))["github"]
    if not remote:
        return None
    url = urlsplit(remote)
    https = url.scheme == "https" and url.hostname and not (url.username or url.password)
    ssh = url.scheme == "ssh" and url.hostname and not url.password
    scp = re.fullmatch(r"git@[a-zA-Z0-9.-]+:[^\s]+", remote)
    if not (https or ssh or scp) or url.query or url.fragment or any(char.isspace() for char in remote):
        raise ValueError("configure a GitHub HTTPS or SSH URL without embedded credentials")
    return remote


def latest_tag(remote):
    releases = []
    for line in git("ls-remote", "--tags", "--refs", "--", remote, "v*").splitlines():
        oid, ref = line.split("\t", 1)
        tag = ref.removeprefix("refs/tags/")
        try:
            key = version_key(tag[1:])
        except ValueError:
            continue
        releases.append((key, tag, oid))
    return max(releases, default=None)


def install(root, remote, tag, oid, fresh=False):
    with tempfile.TemporaryDirectory(prefix=f".{SKILL}-", dir=root.parent) as temporary:
        staging = Path(temporary) / "release"
        backup = root.with_name(f".{root.name}.previous")
        if backup.exists():
            raise ValueError(f"recovery copy already exists: {backup}")
        git("clone", "--template=", "--depth", "1", "--single-branch",
            "--branch", tag, "--", remote, str(staging))
        if git("rev-parse", f"refs/tags/{tag}", cwd=staging) != oid:
            raise ValueError("GitHub tag changed during download")
        if any(path.is_symlink() for path in staging.rglob("*")):
            raise ValueError("release contains symbolic links")
        manifest = (staging / "SKILL.md").read_text(encoding="utf-8")
        if not manifest.startswith("---\n") or f"name: {SKILL}" not in manifest.split("---", 2)[1].splitlines():
            raise ValueError("release name does not match the installed Skill")
        if (staging / "VERSION").read_text(encoding="utf-8").strip() != tag[1:]:
            raise ValueError("release VERSION does not match GitHub tag")
        if not (staging / "scripts" / "update.py").is_file():
            raise ValueError("release is missing its updater")
        # Preserve the locally trusted release source even when the release changes its copy.
        config = root / "release-source.json"
        if config.is_file():
            shutil.copyfile(config, staging / config.name)
        shutil.rmtree(staging / ".git")
        if fresh:
            if root.exists() or root.is_symlink():
                raise ValueError("destination already exists")
            staging.rename(root)
            return
        root.rename(backup)
        try:
            staging.rename(root)
        except OSError:
            backup.rename(root)
            raise
        shutil.rmtree(backup, ignore_errors=True)


def update(root):
    installed = (root / "VERSION").read_text(encoding="utf-8").strip()
    version_key(installed)
    remote = repository(root)
    if not remote:
        print(f"NOT_CONFIGURED {installed}")
        return 0
    lock = root.parent / f".{SKILL}.update-lock"
    try:
        lock.mkdir()
    except FileExistsError:
        print(f"UPDATE_BUSY {installed}")
        return 2
    try:
        # A second invocation may have updated the installed version before this lock.
        installed = (root / "VERSION").read_text(encoding="utf-8").strip()
        current = version_key(installed)
        latest = latest_tag(remote)
        if latest is None:
            raise ValueError("no valid release tag found on the configured GitHub repository")
        key, tag, oid = latest
        if key <= current:
            print(f"CURRENT {installed}")
            return 0
        if (root / ".git").exists():
            raise ValueError("update an installed Skill copy rather than a Git checkout")
        install(root, remote, tag, oid)
        print(f"UPDATED {installed} -> {tag[1:]}")
        return 0
    finally:
        lock.rmdir()


if __name__ == "__main__":
    try:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--install-dir", type=Path, help="First install into a new Skill directory")
        args = parser.parse_args()
        if args.install_dir is None:
            sys.exit(update(ROOT))
        target = args.install_dir.expanduser().absolute()
        if target.exists() or target.is_symlink() or target.name != SKILL:
            raise ValueError("choose a new tc-gui-web-skills directory")
        remote = repository(ROOT)
        latest = latest_tag(remote) if remote else None
        if not latest:
            raise ValueError("no release available")
        _, tag, oid = latest
        target.parent.mkdir(parents=True, exist_ok=True)
        install(target, remote, tag, oid, fresh=True)
        print(f"INSTALLED {tag[1:]} {target}")
    except subprocess.CalledProcessError as error:
        print(f"UPDATE_FAILED Git command failed with exit status {error.returncode}", file=sys.stderr)
        sys.exit(1)
    except (OSError, ValueError, KeyError, subprocess.TimeoutExpired) as error:
        print(f"UPDATE_FAILED {error}", file=sys.stderr)
        sys.exit(1)
