# 공개 포크 배포

File Browser 이름을 유지하는 [JoungSik/filebrowser](https://github.com/JoungSik/filebrowser) 공개 포크입니다.
원본 기준은 v2.63.23, 커밋 `e8a388f840173580116f2743813d03b22286e44e`입니다.
본체의 Apache-2.0과 원래 저작권·출처 고지를 유지합니다.
변경한 원본 파일에는 수정 사실을 표시합니다.

## 배포 범위

| 배포물 | 대상 | 위치 |
| --- | --- | --- |
| 실행 파일 | Linux·macOS·Windows의 AMD64·ARM64 | 이 포크의 GitHub Releases |
| 기본 이미지 | Linux AMD64·ARM64 | `ghcr.io/joungsik/filebrowser:<버전>` |
| 안정 버전 이미지 | 같은 두 아키텍처 | `ghcr.io/joungsik/filebrowser:latest` |

이 포크는 기본 이미지만 배포합니다. 기존 s6 이미지·Homebrew 탭·원본 Docker Hub 배포 설정은 제외했습니다.
32비트·BSD·RISC-V 배포물도 이번 공개 대상에 포함하지 않습니다.
프로그램의 업로드·삭제·이름 변경·이동·다운로드 기능은 유지합니다.
검색·이름 정렬의 동작과 검증 범위는 [검색·이름 정렬 문서](search-sorting.md)에 기록합니다.

## 포크 버전 규칙

원본 태그는 유지하고 포크는 독립적인 버전을 사용합니다.

| 구분 | 첫 정식 배포 | 사전 릴리스 예시 |
| --- | --- | --- |
| Git 태그·GitHub Release | `fork-v1.0.0` | `fork-v1.0.0-rc.1` |
| 프로그램 표시·이미지 태그 | `1.0.0` | `1.0.0-rc.1` |
| 기반 원본 | File Browser v2.63.23 | File Browser v2.63.23 |

버전은 `fork-v` 뒤의 SemVer를 사용합니다. 이미지 태그와 일치하도록 `+` 빌드 메타데이터는 사용하지 않습니다.
`scripts/release_version.py`가 로컬 빌드와 CI의 버전을 결정합니다.
태그 없는 개발 빌드는 `0.0.0-dev.<커밋>`으로 시작합니다.
포크 태그 이후에는 해당 버전에 `-dev.<커밋>`을 붙이고, 미커밋 변경이 있으면 `.dirty`를 붙입니다.
원본의 `v*` 태그는 포크의 버전 선택과 공개를 유발하지 않습니다.

## 폰트와 고지

- Roboto 21개를 Google Fonts 공식 Noto Sans·Noto Sans KR WOFF2로 교체했습니다.
- 원본 URL·SHA-256·OFL 전문을 보존합니다. 분리형 한글 자모 범위를 포함하며 외부 폰트 서버에 접속하지 않습니다.
- 내장 Ubuntu 폰트가 있던 배너를 제거하고 README에 기존 아이콘을 사용합니다.
- npm 의존성의 고지와 원본의 허가 선언, Go 모듈·Go 1.26.5의 고지, 직접 포함한 자료의 출처를 동봉합니다.
- 별도 LICENSE 파일이 없는 패키지 4개의 처리 근거는 `frontend/public/licenses/supplemental/README.md`에 있습니다.
- MPL-2.0 대상 `golang-lru` 2.0.7의 전체 모듈 소스를 동봉합니다.
- `jszip`은 MIT, `dompurify`는 Apache-2.0을 선택합니다. 나머지 의존성은 각각의 라이선스를 유지합니다.

배포물의 `frontend/public/licenses/`와 이미지의 `/licenses/`에서 자료를 확인할 수 있습니다.
프런트엔드에도 같은 자료를 내장합니다.

## 이미지 소스 동봉

BusyBox 1.37.0과 tini 0.19.0을 musl 1.2.5로 직접 정적 빌드합니다.
빌드용 Alpine의 파일 시스템은 최종 이미지에 포함하지 않습니다.
BusyBox·musl·tini·CA 인증서·MIME 자료·JSON.sh의 정확한 소스와 고지를 `/licenses/container/`에 동봉합니다.
최종 BusyBox `.config`, musl·tini 설정, 컴파일러·패키지 버전, Dockerfile과 빌드·설치 스크립트도 함께 제공합니다.
소스만 안내하는 외부 링크에 의존하지 않습니다.

자료를 꺼내는 예시는 다음과 같습니다. `<버전>`에는 실제 공개한 버전을 사용합니다.

```sh
docker create --name filebrowser-licenses ghcr.io/joungsik/filebrowser:<버전>
docker cp filebrowser-licenses:/licenses ./filebrowser-licenses
docker rm -v filebrowser-licenses
```

## 로컬 빌드와 검증

필요한 도구는 Go 1.26.5, Node.js 24, pnpm 10.33.4, Python 3, GoReleaser 2.20.7, Docker Buildx입니다.
다른 아키텍처의 이미지 검사에는 Docker의 에뮬레이션 지원이 필요합니다.

```sh
export GOTOOLCHAIN=go1.26.5
python3 scripts/verify-distribution.py --release
python3 -m unittest discover -s scripts -p 'test_*.py'
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend run lint
pnpm --dir frontend run test
pnpm --dir frontend run build
go test --race ./...
goreleaser check
python3 scripts/release_version.py --package
python3 scripts/verify-distribution.py --release --archives dist
python3 scripts/build-images.py
```

`task release`는 프런트엔드 빌드부터 같은 배포 검증을 수행합니다.
커밋·태그·푸시·공개는 수행하지 않습니다.
`scripts/build-images.py --architectures arm64`로 한 아키텍처만 로컬 검사할 수도 있습니다.
릴리스 CI는 반드시 두 아키텍처를 검사합니다.
CI는 AMD64·ARM64 네이티브 실행 환경에서 같은 검사를 병렬로 수행합니다.
두 이미지 검사가 모두 통과하면 검증한 이미지 파일을 공개 작업으로 전달합니다.

GoReleaser는 모든 빌드에서 공개 없는 패키징만 수행합니다.
`--snapshot`을 사용하되 `snapshot.version_template`에 검증한 포크 버전을 전달합니다.
정식 배포물에는 `SNAPSHOT` 접미사를 붙이지 않습니다.
`--release-tag fork-v1.0.0`으로 패키징하면 태그 형식·현재 커밋 일치·미커밋 변경·`origin/master` 포함 여부를 먼저 검사합니다.
GitHub Release와 이미지 공개는 기존 CI의 배포물 검증을 통과한 뒤 수행합니다.

검사는 잠금 파일·폰트·소스·고지 해시, Go 버전, 실제 압축 배포물의 동봉 자료를 대조합니다.
이미지에서는 소스·빌드 기록과 실제 바이너리를 대조합니다.
격리한 임시 컨테이너에서 웹 화면·업로드·이름 변경·이동·다운로드·삭제·상태 확인을 검사합니다.
임시 컨테이너와 테스트 볼륨은 검사 후 삭제합니다.
검사용 무인증 옵션은 이 임시 컨테이너에만 적용합니다. 배포 이미지의 인증 기본값은 유지합니다.

## GitHub 공개 절차

1. 작업 브랜치의 변경을 PR로 제출합니다.
2. PR의 테스트와 배포물 검증을 통과한 뒤 머지 커밋으로 머지합니다.
3. 승인된 머지 커밋에 `fork-v1.0.0`과 같은 새 태그를 생성하고 푸시합니다.
4. CI는 다시 검사한 실행 파일과 이미지로 GitHub Release와 GHCR 태그를 공개합니다.

CI는 태그의 커밋이 `master`에 포함되어 있는지도 확인합니다.
`fork-v1.0.0-rc.1`은 사전 릴리스이며 `latest` 이미지를 갱신하지 않습니다.
사전 릴리스 여부는 `fork-v`를 제거한 제품 버전으로 판단합니다.
`fork-v1.0.0`은 정식 릴리스이며 이미지 `1.0.0`과 `latest`를 공개합니다.
기존 태그는 이동시키지 않습니다.
원본 프로젝트의 Docker Hub·Homebrew 자격 증명은 필요하지 않습니다.
CI는 이 저장소의 `GITHUB_TOKEN`과 `contents: write`, `packages: write` 권한을 사용합니다.
포크에서 GitHub Actions를 활성화해야 합니다.
GHCR 패키지는 첫 공개 후 공개 범위가 Public인지 확인해야 익명으로 내려받을 수 있습니다.

현재 운영 시스템에 연결할 때는 이미지 주소·태그를 교체하고 `/srv`, `/config`, `/database` 마운트를 유지합니다.
실행 UID/GID는 기본 1000:1000입니다. 기존 폴더에 해당 사용자의 쓰기 권한이 필요합니다.
설치 예시는 `compose.yaml`과 [설치 문서](installation.md)에 있습니다.

## 의존성 변경

`manifest.json`은 검토한 버전과 파일 해시를 고정합니다.
의존성·폰트·툴체인·이미지 구성을 바꾸면 해당 소스와 고지를 먼저 검토합니다.
그 결과에 맞게 manifest를 갱신하고 전체 배포 검사를 다시 수행합니다.
해시만 갱신하거나 미해결 항목만 지우는 것으로 검토를 대신하지 않습니다.

## 근거

- [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
- [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/)
- [BusyBox 소스·설정 동봉 안내](https://busybox.net/license.html)
- [폰트 원본 커밋](https://github.com/google/fonts/tree/d50d12f162efc7bde4ce60f64b03949c56c9f317)
