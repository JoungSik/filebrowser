# 배포 라이선스 자료

이 프로그램은 File Browser v2.63.23을 기반으로 한 공개 포크입니다.
본체의 Apache-2.0 라이선스는 `LICENSE`에 있습니다.
의존성에는 각각의 라이선스가 적용됩니다.

## 포함한 자료

- `THIRD-PARTY-NOTICES.txt`: 프런트엔드 실행 의존성 187개와 Go 모듈 그래프 155개의 고지 원문입니다. 개발 도구와 모든 이미지 구성요소를 포함한 완전한 배포 승인 문서는 아닙니다.
- `dependencies.json`: 검토한 의존성의 버전, 원본 URL, SHA-256입니다. 실제 바이너리에 모두 포함된다는 뜻은 아닙니다.
- `fonts.json`: Google Fonts 공식 웹폰트 배포본의 고정 URL, SHA-256과 라이선스 출처 커밋입니다. 폰트 바이너리를 변환하거나 수정하지 않았습니다.
- `notosans/OFL.txt`, `notosanskr/OFL.txt`: 각 폰트의 원래 저작권 고지와 OFL-1.1 전문입니다.
- `sources/golang-lru-v2.0.7.zip`: 이 프로그램이 사용하는 MPL-2.0 의존성의 수정하지 않은 전체 모듈 소스입니다. 압축을 풀면 라이선스와 소스 파일을 확인할 수 있습니다.
- `manifest.json`: 검토 입력과 동봉 파일의 해시, 아직 해결하지 못한 배포 조건입니다.
- `supplemental/`: npm 배포본에 있는 허가 선언·저자 정보, Go 1.26.5와 직접 포함한 자료의 보완 고지입니다.

`jszip`은 MIT, `dompurify`는 Apache-2.0을 선택합니다.
`pako`의 MIT와 Zlib 고지를 모두 유지합니다.
KaTeX 폰트의 저작권 메타데이터와 OFL 전문도 고지 묶음에 포함했습니다.

## 소스 입수

실행 파일 압축 배포물에서는 이 디렉터리를 `frontend/public/licenses/`로 제공합니다.
Docker 이미지에서는 `/licenses/`에 제공합니다.
`sources/golang-lru-v2.0.7.zip`을 함께 배포하므로 제삼자 서버에 접속하지 않아도 해당 소스를 얻을 수 있습니다.
다른 의존성의 원본 위치는 `dependencies.json`에서 확인할 수 있습니다.
Docker 이미지의 `/licenses/container/`에는 BusyBox·musl·tini 등의 소스와 실제 빌드 설정을 추가로 제공합니다.

## 검증

저장소 루트에서 `python3 scripts/verify-distribution.py`를 실행합니다.
의존성이나 폰트를 변경하면 해당 버전의 고지를 다시 검토해야 합니다.
고지 원문은 임의로 수정하거나 누락된 저작권 문구를 추정하여 추가하지 않습니다.
`--release` 검사에서 검토 버전과 다른 파일·툴체인 또는 미해결 항목이 있으면 배포를 중단합니다.
CI는 실제 압축 배포물과 이미지의 고지·소스 동봉 및 파일 관리 동작도 검사합니다.
