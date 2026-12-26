# 컨테이너 구성요소

BusyBox 1.37.0과 tini 0.19.0을 musl 1.2.5로 정적 링크합니다.
원본 소스는 수정하지 않습니다. BusyBox의 TC·utmp·wtmp·RPC 기능은 빌드 설정에서 끕니다.
BusyBox 1.37.0의 아키텍처별 빌드 오류를 피하도록 SHA 하드웨어 가속 대신 일반 구현을 사용합니다.
tini에는 musl의 basename 선언을 사용할 수 있도록 컴파일 시 libgen.h를 포함합니다.
musl의 정적 시작 코드에 맞게 두 실행 파일을 `-no-pie`로 링크합니다.

- `sources/`: 정확한 원본 소스와 원문 라이선스입니다.
- `sources.json`, `SHA256SUMS`: 다운로드 위치와 원본 해시입니다.
- 이미지의 `build/`: 최종 BusyBox 설정, musl 설정, tini 설정, 컴파일러 정보와 빌드·설치 스크립트입니다.

이미지에서는 이 디렉터리를 `/licenses/container/`로 제공합니다.
BusyBox는 GPL-2.0-only, musl과 tini·JSON.sh는 MIT 계열입니다.
mailcap은 원본의 공개 도메인 고지를 따릅니다.
CA 인증서 자료에는 MPL-2.0 등이 적용되며 해당 소스 전체를 함께 제공합니다.
각 소스 압축 파일에 있는 개별 저작권·라이선스 고지가 우선합니다.
정적 링크에 쓰이는 GCC 런타임의 GPLv3와 Runtime Library Exception도 동봉합니다.

빌드 환경의 Alpine은 최종 이미지에 복사하지 않습니다.
최종 이미지는 직접 빌드한 프로그램, 인증서·MIME 자료, File Browser와 고지·소스로만 구성합니다.
재빌드 절차는 함께 제공한 Dockerfile과 build-runtime.sh에 있습니다.
