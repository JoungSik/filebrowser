이 릴리스는 JoungSik/filebrowser 공개 포크의 배포본입니다.
공식 File Browser 배포판과는 별도로 관리합니다.

- 실행 파일 압축 배포물에 본체·의존성·폰트 고지와 MPL 의존성 소스를 포함합니다.
- 컨테이너 이미지는 `ghcr.io/joungsik/filebrowser`에서 같은 버전 태그로 제공합니다.
- 이미지는 Linux AMD64와 ARM64를 지원합니다.
- 이미지의 `/licenses/container/`에 BusyBox·musl·tini·인증서 등의 소스와 실제 빌드 설정을 포함합니다.
- 사용 방법과 라이선스 자료 입수 방법은 저장소의 `docs/distribution.md`에 있습니다.

이번 배포 준비 작업은 폰트와 배포 구성을 보완합니다.
검색과 정렬 규칙은 원본과 같습니다.
