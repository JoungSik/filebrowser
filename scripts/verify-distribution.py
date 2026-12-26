#!/usr/bin/env python3
"""배포 자료와 검토 대상 버전의 일치 여부를 검사합니다."""

import argparse
import hashlib
import json
from pathlib import Path
import sys
import subprocess
import tarfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]


def verify(root, is_release=False):
    licenses = root / "frontend/public/licenses"
    manifest = json.loads((licenses / "manifest.json").read_text())
    fonts = json.loads((licenses / "fonts.json").read_text())
    errors = []
    for entry in manifest["files"] + fonts["files"]:
        path = root / entry["path"]
        if not path.is_file():
            errors.append(f"필수 파일이 없습니다: {entry['path']}")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
            errors.append(f"검토한 파일과 내용이 다릅니다: {entry['path']}")

    source = licenses / "sources/golang-lru-v2.0.7.zip"
    if source.is_file():
        try:
            with zipfile.ZipFile(source) as archive:
                if archive.testzip() is not None:
                    errors.append("golang-lru 소스 압축 파일이 손상되었습니다.")
                prefix = "github.com/hashicorp/golang-lru/v2@v2.0.7/"
                for required in ("LICENSE", "go.mod", "lru.go", "simplelru/lru.go"):
                    if prefix + required not in archive.namelist():
                        errors.append(f"golang-lru 소스에 필수 파일이 없습니다: {required}")
        except zipfile.BadZipFile:
            errors.append("golang-lru 소스 압축 파일을 읽을 수 없습니다.")

    if is_release:
        errors.extend(manifest["release_blockers"])
        version = subprocess.check_output(["go", "env", "GOVERSION"], text=True).strip()
        if version != manifest["toolchain"]:
            errors.append(f"검토한 Go 버전이 아닙니다: {version}, 필요 버전: {manifest['toolchain']}")
    return errors


def verify_archive(root, archive_path):
    licenses = root / "frontend/public/licenses"
    required = [root / "LICENSE", *sorted(licenses.rglob("*"))]
    errors = []
    opener = zipfile.ZipFile if archive_path.suffix == ".zip" else tarfile.open
    with opener(archive_path) as archive:
        for source in required:
            if not source.is_file():
                continue
            name = source.relative_to(root).as_posix()
            try:
                contents = archive.read(name) if isinstance(archive, zipfile.ZipFile) else archive.extractfile(name).read()
            except (KeyError, AttributeError):
                errors.append(f"압축 배포물에 필수 파일이 없습니다: {archive_path.name}: {name}")
                continue
            if contents != source.read_bytes():
                errors.append(f"압축 배포물의 내용이 다릅니다: {archive_path.name}: {name}")
        names = archive.namelist() if isinstance(archive, zipfile.ZipFile) else archive.getnames()
        if not {"filebrowser", "filebrowser.exe"}.intersection(names):
            errors.append(f"압축 배포물에 실행 파일이 없습니다: {archive_path.name}")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", action="store_true", help="미해결 배포 조건도 검사합니다.")
    parser.add_argument("--archives", type=Path, help="지정한 디렉터리의 압축 배포물을 검사합니다.")
    arguments = parser.parse_args()
    try:
        errors = verify(ROOT, arguments.release)
        if arguments.archives:
            archives = sorted(arguments.archives.glob("*.tar.gz")) + sorted(arguments.archives.glob("*.zip"))
            if not archives:
                errors.append("검사할 압축 배포물이 없습니다.")
            for archive_path in archives:
                errors.extend(verify_archive(ROOT, archive_path))
    except (OSError, ValueError, KeyError, tarfile.TarError, zipfile.BadZipFile, subprocess.CalledProcessError) as error:
        print(f"배포 자료를 읽을 수 없습니다: {error}", file=sys.stderr)
        return 1
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print("폰트, 라이선스 고지, 의존성 소스와 잠금 파일의 일치를 확인했습니다.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
