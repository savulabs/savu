# Edge에 Savu 설치

## 방법 1: Microsoft Edge 추가 기능에서 설치 (권장)

1. [Microsoft Edge 추가 기능의 Savu](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)를 열고 **다운로드(가져오기)**를 클릭합니다.
2. 툴바 확장 프로그램 메뉴에서 **Savu**를 도구 모음에 표시해 빠르게 열 수 있습니다.
3. 공식 스토어 버전은 자동으로 최신 상태로 유지됩니다.

## 방법 2: GitHub ZIP 패키지 수동 로드

1. [savu.top에서 savu-latest.zip을 직접 다운로드](https://savu.top/downloads/savu-latest.zip)하거나 [GitHub Releases](https://github.com/savulabs/savu/releases/latest)의 **Assets**에서 `savu-v*.zip`을 내려받고 계속 사용할 폴더에 압축을 풉니다.
2. `edge://extensions`에서 **개발자 모드**를 켠 다음 **압축을 푼 확장 로드**를 클릭합니다.
3. manifest.json 파일이 바로 들어 있는 폴더를 선택합니다. 설치 목록에서 Savu가 켜져 있는지 확인합니다.
4. 일반 웹페이지를 열고 툴바의 확장 프로그램 메뉴에서 Savu를 클릭합니다. 필요하면 툴바에 고정합니다.

![Microsoft Edge 확장 관리 화면의 개발자 모드 스위치](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading-images/developermode-toggle.png)

영어 화면의 **Developer mode**는 **개발자 모드**입니다. 이 스위치를 켜면 **Load unpacked**에 해당하는 **압축을 푼 확장 로드** 버튼이 활성화됩니다. [Microsoft Learn(영어)](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)

설치 전에 열어 둔 페이지를 새로고침하고 [첫 이미지 저장](/ko/guide/first-save)를 진행합니다.
