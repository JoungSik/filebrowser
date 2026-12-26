<!-- 수정: 공개 포크의 배포 주소와 기본 이미지 설치 절차로 변경했습니다. -->
# 설치

이 문서는 JoungSik/filebrowser 공개 포크를 설치하는 방법입니다.
원본 프로젝트의 설치 스크립트나 Homebrew 탭은 다른 배포판을 설치하므로 사용하지 않습니다.

## 실행 파일

[이 포크의 Releases](https://github.com/JoungSik/filebrowser/releases)에서 운영체제와 CPU에 맞는 압축 파일을 받습니다.
`checksums.txt`와 SHA-256을 대조한 뒤 압축을 풉니다.
라이선스 자료도 압축 파일에 함께 들어 있습니다.

```sh
filebrowser -r /path/to/files
```

## Docker Compose

저장소의 `compose.yaml`을 사용합니다.
`<배포한 버전>`과 `/path/to/files`는 실제 값으로 바꿉니다.
관리할 폴더는 미리 존재해야 하며 UID/GID 1000:1000에 읽기·쓰기 권한이 있어야 합니다.

```sh
export FILEBROWSER_VERSION=<배포한 버전>
export FILEBROWSER_ROOT=/path/to/files
docker compose up -d
```

기본 접속 주소는 `http://127.0.0.1:8080`입니다.
파일은 지정한 호스트 폴더에 저장합니다.
설정과 데이터베이스는 각각 별도 Docker 볼륨에 보존합니다.
리버스 프록시를 통한 운영은 [운영 문서](deployment.md)를 참고합니다.

## 기존 시스템에 연결

- 이미지: `ghcr.io/joungsik/filebrowser:<배포한 버전>`
- 컨테이너 포트: `80`
- 관리할 파일: `/srv`
- 설정 디렉터리: `/config`
- 데이터베이스 디렉터리: `/database`
- 기본 사용자: `1000:1000`

기존 설정과 데이터베이스를 보존하면 기존 계정도 유지합니다.
새 데이터베이스로 처음 시작하면 `admin` 계정과 임의 비밀번호를 생성합니다.
처음 표시되는 비밀번호는 컨테이너 로그에서 확인하고 로그인 후 변경합니다.
이 포크는 s6 이미지와 PUID·PGID 방식의 사용자 변경을 제공하지 않습니다.
필요하면 Docker의 `user` 설정을 지정하고 마운트한 폴더의 권한을 맞춥니다.

소스·라이선스 자료와 배포 검증 절차는 [배포 문서](distribution.md)에 있습니다.
