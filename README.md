# KTX 창가 여행

[창가에 앉아 출발하기](https://gisbi-kim.github.io/ktx-window/)

브라우저에서 국내 고속열차의 차창 풍경을 감상하는 비공식 시뮬레이션입니다. 처음 접속하거나 새로고침하면 서울 한강에서 출발합니다. 아산 들녘, 소백산 자락, 낙동강을 지나 부산 앞바다에 도착하면 서울 한강부터 다시 재생합니다. 아래쪽 진행 막대에서 원하는 구간으로 바로 이동할 수 있습니다.

## 조작법

| 기능 | 마우스와 터치 | 키보드 |
| --- | --- | --- |
| 시선 이동 | 화면 드래그 | Esc로 시선 초기화 |
| 조작부 숨기기와 표시 | 풍경 누르기 | H |
| 재생과 일시 정지 | 가운데 재생 버튼 | 스페이스바 |
| 이전 또는 다음 풍경 | 하단 양옆 이동 버튼 | ← 또는 → |
| 시점 변경 | 카메라 버튼 | C |
| 주행음 켜기와 끄기 | 스피커 버튼 | M |
| 전체 화면 | 오른쪽 위 전체 화면 버튼 | F |

처음에는 소리가 꺼져 있습니다. 외부 시점에서는 마우스 휠로 열차를 확대하거나 축소할 수 있습니다. WebGL 2를 지원하지 않는 환경에서는 창가 좌석과 창밖 풍경 두 시점을 Canvas 2D로 표시합니다.

## 구현과 한계

객실과 풍경은 이 프로젝트를 위해 생성한 이미지로 구성했습니다. 창밖의 지형과 나무, 전차선 기둥은 거리에 따라 서로 다른 속도로 지나갑니다. 주행음도 이 체험을 위해 생성했습니다. 풍경의 위치와 순서, 속도는 연출한 값이며 실제 운행 정보와 다를 수 있습니다. 외부 모델은 KTX-I를 참고해 동력차 한 대와 객차 여섯 량으로 단축했습니다.

이 프로젝트는 한국철도공사와 무관합니다. 페이지는 정적 파일만 사용하며 별도의 로그인이나 방문자 분석 코드를 포함하지 않습니다.

## 로컬 실행

저장소 루트에서 다음 명령을 실행하고 [로컬 페이지](http://127.0.0.1:8080/)를 엽니다. 배포용 파일이 포함되어 있어 바로 실행할 수 있습니다.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

## 개발과 배포

- [src/ride.js](src/ride.js)에서 주행 구간, 소리와 조작을 관리합니다.
- [src/scenery.js](src/scenery.js)와 [src/light.js](src/light.js)는 각각 WebGL과 Canvas 2D 화면을 그립니다.
- [src/outside.js](src/outside.js), [src/ktx.js](src/ktx.js), [src/track.js](src/track.js)는 외부 카메라와 열차, 선로를 구현합니다.
- [docs](docs)에는 HTML과 CSS, 번들, 이미지, 주행음, 글꼴이 있습니다. 한국어 글꼴에는 화면에 사용하는 글자만 포함됩니다.

소스 코드를 변경하면 Node.js 22 이상에서 다음 명령으로 번들을 갱신하고 검증합니다.

```sh
npm ci
npm run build
npm test
```

테스트는 번들이 소스와 일치하는지, 페이지에서 참조하는 파일과 다섯 구간의 이미지가 모두 있는지 확인합니다. GitHub Pages는 `main` 브랜치의 `/docs`를 게시하므로 갱신된 번들도 함께 커밋합니다.

## 사용한 라이브러리와 글꼴

- [Three.js](docs/assets/Three-LICENSE.txt) · MIT
- [Manrope](docs/assets/Manrope-LICENSE.txt) · SIL Open Font License 1.1 · Copyright 2019 The Manrope Project Authors
- [Noto Sans KR](docs/assets/Noto-LICENSE.txt) · SIL Open Font License 1.1
