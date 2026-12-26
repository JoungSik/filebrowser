#!/usr/bin/env python3
"""컨테이너의 동봉 자료와 실제 파일 관리 동작을 검사합니다."""

import argparse
import hashlib
import http.client
import json
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parents[1]


def docker(*arguments):
    return subprocess.check_output(["docker", *arguments], text=True).strip()


def verify_files(container, destination):
    docker("cp", f"{container}:/licenses", str(destination))
    bundled = destination / "licenses"
    for directory, target in [(ROOT / "frontend/public/licenses", bundled), (ROOT / "docker/licenses", bundled / "container")]:
        for source in directory.rglob("*"):
            if source.is_file() and (target / source.relative_to(directory)).read_bytes() != source.read_bytes():
                raise ValueError(f"이미지의 동봉 자료가 다릅니다: {source}")
    records = bundled / "container/build"
    if "CONFIG_STATIC=y" not in (records / "busybox.config").read_text():
        raise ValueError("BusyBox의 정적 링크 설정이 없습니다.")
    for name in ["musl-config.mak", "tiniConfig.h", "compiler.txt", "builder-packages.txt"]:
        if not (records / name).is_file():
            raise ValueError(f"이미지에 빌드 기록이 없습니다: {name}")
    for source, name in [(ROOT / "Dockerfile", "Dockerfile"), (ROOT / "docker/build-runtime.sh", "build-runtime.sh")]:
        if (records / name).read_bytes() != source.read_bytes():
            raise ValueError(f"이미지의 빌드 스크립트가 다릅니다: {name}")
    for line in (records / "binaries.sha256").read_text().splitlines():
        digest, runtime_path = line.split()
        binary_path = runtime_path.removeprefix("/runtime")
        binary = destination / Path(binary_path).name
        docker("cp", f"{container}:{binary_path}", str(binary))
        if hashlib.sha256(binary.read_bytes()).hexdigest() != digest:
            raise ValueError(f"빌드 기록과 실행 파일이 다릅니다: {binary_path}")


def verify_service(container):
    port = docker("port", container, "80/tcp").rsplit(":", 1)[1]
    base_url = f"http://127.0.0.1:{port}"
    headers = {}

    def request(method, path, body=None):
        request_url = base_url + urllib.parse.quote(path, safe="/?=&%")
        with urllib.request.urlopen(urllib.request.Request(request_url, data=body, method=method, headers=headers), timeout=5) as response:
            return response.read()

    deadline = time.monotonic() + 90
    while True:
        try:
            request("GET", "/health")
            break
        except (urllib.error.URLError, TimeoutError, ConnectionError, http.client.RemoteDisconnected):
            if time.monotonic() >= deadline:
                raise RuntimeError("컨테이너가 제한 시간 안에 시작되지 않았습니다.")
            time.sleep(1)

    headers["X-Auth"] = request("POST", "/api/login", b"{}").decode().strip()
    payload = "파일 관리 배포 검증 Café 123\n".encode()
    original = "/한글 English 2.txt"
    renamed = "/한글 English 10.txt"
    moved = "/배포 검사/한글 English 10.txt"
    request("POST", "/api/resources" + original, payload)
    request("PATCH", "/api/resources" + original + "?" + urllib.parse.urlencode({"action": "rename", "destination": renamed}))
    request("POST", "/api/resources/배포 검사/", b"")
    request("PATCH", "/api/resources" + renamed + "?" + urllib.parse.urlencode({"action": "rename", "destination": moved}))
    if request("GET", "/api/raw" + moved) != payload:
        raise ValueError("업로드한 파일과 다운로드한 파일이 다릅니다.")
    request("DELETE", "/api/resources" + moved)
    request("DELETE", "/api/resources/배포 검사/")
    listing = json.loads(request("GET", "/api/resources/"))
    if listing.get("items"):
        raise ValueError("파일 관리 검사 후 파일이 남았습니다.")
    docker("exec", container, "/healthcheck.sh")
    if not request("GET", "/"):
        raise ValueError("웹 화면이 비어 있습니다.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("--platform", required=True)
    arguments = parser.parse_args()
    configuration = json.loads(docker("image", "inspect", arguments.image))[0]["Config"]
    if configuration["User"] != "1000:1000":
        raise ValueError("기본 사용자가 UID/GID 1000이 아닙니다.")
    name = "filebrowser-check-" + uuid.uuid4().hex[:12]
    try:
        docker("run", "--detach", "--platform", arguments.platform, "--name", name,
               "--publish", "127.0.0.1::80", arguments.image, "--noauth")
        with tempfile.TemporaryDirectory(prefix="filebrowser-image-") as directory:
            verify_files(name, Path(directory))
            verify_service(name)
        print(f"동봉 자료·웹 화면·업로드·이름 변경·이동·다운로드·삭제 검사 통과: {arguments.platform}")
    finally:
        docker("rm", "--force", "--volumes", name)


if __name__ == "__main__":
    main()
