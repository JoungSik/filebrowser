"""포크 태그에서 버전을 결정하고 같은 버전으로 배포물을 패키징합니다."""

import argparse
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
TAG_PREFIX = "fork-v"
VERSION_PATTERN = re.compile(
    r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
    r"(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?"
)


def git(root, *arguments):
    return subprocess.check_output(["git", *arguments], cwd=root, text=True).strip()


def parse_tag(tag):
    version = tag.removeprefix(TAG_PREFIX)
    match = VERSION_PATTERN.fullmatch(version)
    if not tag.startswith(TAG_PREFIX) or not match:
        raise ValueError(f"포크 태그 형식이 아닙니다: {tag}")
    for identifier in (match[4] or "").split("."):
        if identifier.isdigit() and len(identifier) > 1 and identifier.startswith("0"):
            raise ValueError(f"사전 릴리스 숫자에 불필요한 0이 있습니다: {tag}")
    return version


def resolve_version(root, release_tag=None):
    if release_tag:
        version = parse_tag(release_tag)
        if git(root, "rev-parse", f"refs/tags/{release_tag}^{{commit}}") != git(root, "rev-parse", "HEAD"):
            raise ValueError("릴리스 태그가 현재 커밋을 가리키지 않습니다.")
        if git(root, "status", "--porcelain"):
            raise ValueError("커밋하지 않은 변경이 있어 릴리스할 수 없습니다.")
        subprocess.run(["git", "merge-base", "--is-ancestor", "HEAD", "origin/master"], cwd=root, check=True)
        return version

    tags = subprocess.run(
        ["git", "describe", "--tags", "--abbrev=0", "--match", f"{TAG_PREFIX}*"],
        cwd=root, text=True, capture_output=True, check=False,
    )
    version = parse_tag(tags.stdout.strip()) if tags.returncode == 0 else "0.0.0"
    revision = git(root, "rev-parse", "--short", "HEAD")
    suffix = ".dirty" if git(root, "status", "--porcelain") else ""
    return f"{version.split('-')[0]}-dev.{revision}{suffix}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release-tag", help="공개할 fork-v 태그를 검증합니다.")
    parser.add_argument("--package", action="store_true", help="공개 없이 실행 파일과 압축 배포물을 만듭니다.")
    arguments = parser.parse_args()
    try:
        version = resolve_version(ROOT, arguments.release_tag)
        if arguments.package:
            environment = dict(os.environ, FILEBROWSER_VERSION=version, GORELEASER_CURRENT_TAG=f"v{version}")
            subprocess.run(
                ["goreleaser", "release", "--snapshot", "--clean", "--skip=publish"],
                cwd=ROOT, env=environment, check=True,
            )
        else:
            print(version)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"배포 버전을 준비할 수 없습니다: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
