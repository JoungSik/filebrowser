# 보완 고지의 근거

## 별도 LICENSE 파일이 없는 npm 패키지

다음 디렉터리에는 잠금 파일과 일치하는 npm 배포본의 package.json과 README를 그대로 보존했습니다.

| 패키지 | 해당 버전의 허가 선언 | 원본 저자 표기 |
| --- | --- | --- |
| combine-errors 3.0.3 | Readme.md의 MIT | package.json의 Matthew Mueller |
| custom-error-instance 2.1.1 | package.json의 ISC | package.json의 James Speirs |
| marks-pane 1.0.9 | package.json의 MIT | package.json의 Fred Chasen |
| path-webpack 0.0.3 | package.json의 MIT | package.json의 fchasen@gmail.com |

원본 배포본에는 별도 저작권 연도·LICENSE 파일이 없습니다.
없는 저작권 문구를 만들어 넣거나, 나중에 추가된 다른 라이선스를 과거 버전에 소급 적용하지 않습니다.
원본의 허가 선언·저자·출처와 SPDX가 제공하는 MIT·ISC 표준 전문을 함께 제공합니다.
표준 전문의 자리표시자는 원본 저작권 고지가 아니라 라이선스 양식입니다.
path-webpack이 파생한 Node.js v7.0.0의 기존 저작권·전문도 별도로 보존합니다.

이전 검토에서는 별도 LICENSE 파일 부재를 일괄 미해결로 분류했습니다.
이번에는 해당 배포본 자체의 명시적 허가 선언을 근거로 고지를 보완했습니다.
패키지의 동작 코드와 의존성 버전은 변경하지 않았습니다.

원본 tarball URL과 SHA-256은 상위 `dependencies.json`에 있습니다.
라이선스 양식 출처는 https://github.com/spdx/license-list-data/tree/v3.27.0/text 입니다.

## Go와 직접 포함한 자료

- `go1.26.5/`: 공식 Go 1.26.5 소스의 LICENSE·PATENTS·제삼자 고지입니다.
- `go1.26.5-source-notices.txt`: 개별 소스 파일에 있는 추가 고지의 원문 발췌입니다.
- Go 소스: https://go.dev/dl/go1.26.5.src.tar.gz
- Go 소스 SHA-256: `495be4bc87176ac567392e5b4116abd98466d33d7b49d41e764ccc6976b2dc42`
- `SecLists-LICENSE`: users/assets.go에 출처가 명시된 SecLists 자료의 MIT 고지입니다. https://github.com/danielmiessler/SecLists
- `Contributor-Covenant-1.4-LICENSE`: 행동 강령의 원본 1.4 버전 MIT 고지입니다. https://github.com/EthicalSource/contributor_covenant/tree/1.4
- `frontend/src/utils/url.ts`의 RFC 5987 인코딩 예제는 현재 MDN에도 제공되는 Mozilla Contributors의 코드 예제입니다. 현재 MDN 코드 예제의 CC0 정책과 출처를 보존합니다.
- MDN 출처: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent
- MDN 허가 정책: https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Attrib_copyright_license#code_samples

기존 배너의 내장 Ubuntu 폰트는 배너 파일과 함께 제거했습니다.
README는 폰트가 들어 있지 않은 기존 아이콘을 사용합니다.
현재 이름과 아이콘은 유지하며, README에서 공식 배포판이 아닌 공개 포크임을 명시합니다.
