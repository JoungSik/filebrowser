#!/usr/bin/env python3
"""검증한 압축 배포물의 실행 파일로 아키텍처별 이미지를 만듭니다."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--architectures", nargs="+", choices=["amd64", "arm64"], default=["amd64", "arm64"])
    arguments = parser.parse_args()
    artifacts = json.loads((ROOT / "dist/artifacts.json").read_text())
    for architecture in arguments.architectures:
        matches = [entry for entry in artifacts if entry["type"] == "Binary" and entry.get("goos") == "linux" and entry.get("goarch") == architecture and entry.get("goamd64", "v1") == "v1"]
        if len(matches) != 1:
            raise ValueError(f"Linux 실행 파일을 하나로 확정할 수 없습니다: {architecture}")
        image = f"filebrowser-validation:{architecture}"
        with tempfile.TemporaryDirectory(prefix="filebrowser-build-") as directory:
            context = Path(directory)
            shutil.copy2(ROOT / matches[0]["path"], context / "filebrowser")
            shutil.copyfile(ROOT / "Dockerfile", context / "Dockerfile")
            shutil.copytree(ROOT / "docker", context / "docker")
            shutil.copytree(ROOT / "frontend/public/licenses", context / "frontend/public/licenses")
            subprocess.run(["docker", "buildx", "build", "--load", "--platform", f"linux/{architecture}", "--tag", image, str(context)], check=True)
        subprocess.run(["python3", str(ROOT / "scripts/verify-image.py"), image, "--platform", f"linux/{architecture}"], check=True)


if __name__ == "__main__":
    main()
