<p align="center">
  <img src="../public/icon/logo.svg" width="92" height="92" alt="Savu Logo" />
</p>

<h1 align="center">Savu</h1>

<p align="center">
  <strong>Save + Use — 웹 파일 저장 및 재사용: 웹 이미지, 무손실 동영상, 오디오, 스크린샷 및 HTML을 개인 NAS, 클라우드 드라이브 또는 로컬로 바로 저장하고, 모든 웹 업로드 창에서 즉시 재사용하세요.</strong>
</p>

<p align="center">
  <a href="../README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a> · <a href="./README.zh-TW.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong> · <a href="./README.de.md">Deutsch</a>
</p>

<p align="center">
  <a href="https://savu.top/">공식 웹사이트</a> ·
  <a href="https://savu.top/docs/ko/">사용 문서</a> ·
  <a href="https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc">Chrome 웹 스토어</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh">Edge 추가 기능</a> ·
  <a href="https://github.com/savulabs/savu/releases/latest">GitHub Releases</a>
</p>

<p align="center">
  <a href="https://github.com/savulabs/savu/releases/latest"><img src="https://img.shields.io/github/v/release/savulabs/savu?color=176249&label=Release" alt="Release" /></a>
  <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-176249" alt="Chrome & Edge" />
  <img src="https://img.shields.io/badge/Privacy-로컬%20직접%20연결%20%7C%20중계%20서버%20없음-176249" alt="로컬 직접 연결" />
  <img src="https://img.shields.io/badge/Languages-다국어%20지원-176249" alt="다국어 지원" />
</p>

<p align="center">
  <img src="./readme-cover.webp" width="900" alt="Savu · 웹 파일 저장 및 재사용" />
</p>

---

## 소개

대부분의 다운로드 확장 프로그램은 파일을 로컬 `다운로드` 폴더에 쌓아두는 데 그칩니다. **Savu**는 브라우저와 개인 저장소를 직접 연결해, **중계 서버 없이** Chrome과 Edge에서 웹 미디어 수집·정리·재사용을 한 번에 처리할 수 있는 워크벤치입니다.

- **웹의 모든 콘텐츠 수집**: 원본 이미지, 무손실 DASH / M3U8 동영상 및 `.srt` 자막, 웹 오디오 / MP3, 3가지 스크린샷 모드, 오프라인 단일 HTML 스냅샷 지원.
- **다운로드 없이 웹페이지에 바로 업로드**: NAS나 클라우드 파일을 바탕화면으로 내려받지 않고 ChatGPT, Figma, CMS 및 각종 웹 폼에 직접 첨부할 수 있습니다.
- **개인 NAS 및 주요 클라우드 직접 연동**: 개인 NAS(WebDAV), OneDrive, Dropbox, Google Drive, 로컬 컴퓨터를 함께 연결하며 모든 인증 정보는 브라우저 내부에만 보관됩니다.
- **프라이버시 우선 & 다국어**: 100% 로컬 실행, 텔레메트리 없음, 6개 언어 UI 기본 제공.

---

## 핵심 기능

### 1. 웹 이미지, 동영상, 오디오 및 스크린샷 수집

갤러리 원본 이미지, 무손실 HD 동영상, 웹 오디오, 전체 페이지 스크롤 스크린샷과 오프라인 HTML 문서까지 원하는 폴더로 바로 저장합니다. WebP/AVIF 자동 변환(움직이는 GIF 보존)과 자동 하위 폴더 정리도 지원합니다.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/ko/capture-hover.webp" alt="호버 빠른 저장 및 수집" />
      <br />
      <sub><b>원클릭 호버 저장 &amp; 사이드 패널 수집</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../website/docs-site/public/images/tutorial/ko/capture-drag.webp" alt="드래그 저장 포털 및 사용자 지정 폴더" />
      <br />
      <sub><b>드래그 저장 포털 &amp; 사용자 지정 폴더</b></sub>
    </td>
  </tr>
</table>

---

### 2. 어떤 웹페이지에서도 원격 파일 즉시 재사용

NAS나 클라우드 파일을 로컬에 다시 내려받아 업로드할 필요가 없습니다. 웹페이지 업로드 영역에서 원격 폴더를 바로 탐색해 첨부하거나, 사이드 패널의 파일을 웹페이지로 직접 드래그해 업로드할 수 있습니다.

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/ko/capture-upload.webp" width="840" alt="웹페이지 업로드 창에서 NAS 및 클라우드 파일 직접 선택" />
</p>

---

### 3. 개인 NAS 및 주요 클라우드 드라이브 연결

전용 전체 화면 대시보드에서 로컬 컴퓨터, 여러 대의 개인 NAS, 주요 클라우드 계정을 한곳에서 관리하세요. 기본 저장소 전환, 폴더 트리 탐색, 저장소 웹 포털 원클릭 이동을 모두 지원합니다.

| 구분 | 지원 대상 | 연결 방식 |
| --- | --- | --- |
| **로컬** | 로컬 컴퓨터 (`다운로드` 하위 폴더 및 자동 ZIP) | 별도 설정 없이 즉시 사용 |
| **개인 NAS** | **UGreen UGOS Pro**, **fnOS**, **Synology DSM**, **ZSpace**, **Nextcloud**, **OpenList / AList** 등 RFC 4918 WebDAV | HTTP / HTTPS WebDAV 직접 연결 (OS 마운트 불필요) |
| **클라우드 드라이브** | **Microsoft OneDrive**, **Dropbox**, **Google Drive** *(최소 권한 `drive.file`)* | 공식 무백엔드 OAuth 2.0 + 대용량 분할 스트리밍 업로드 |

<p align="center">
  <img src="../website/docs-site/public/images/tutorial/ko/storage-overview.webp" width="840" alt="Savu 저장소 및 클라우드 대시보드" />
</p>

---

## 빠른 설치

- **Chrome 웹 스토어 (권장)**: [Chrome 웹 스토어에서 설치](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc)
- **Microsoft Edge 추가 기능 (권장)**: [Microsoft Edge 추가 기능에서 설치](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh)

### GitHub ZIP 수동 설치

1. [GitHub Releases](https://github.com/savulabs/savu/releases/latest)에서 최신 **`savu-v*.zip`** 파일을 다운로드합니다.
2. 컴퓨터의 고정 폴더에 압축을 풉니다.
3. `chrome://extensions`(또는 `edge://extensions`)를 열고 **개발자 모드**를 켠 뒤, **압축해제된 확장 프로그램을 로드합니다**를 눌러 폴더를 선택하세요.

---

## 문서

자세한 사용법, NAS WebDAV 설정, 클라우드 연동 및 전체 설정 안내는 공식 문서 사이트에서 확인할 수 있습니다:

- [빠른 시작 및 설치/업데이트](https://savu.top/docs/ko/)
- [수집 모드 및 양방향 드래그 앤 드롭](https://savu.top/docs/ko/guide/capture)
- [크로스 웹 업로드 재사용](https://savu.top/docs/ko/guide/upload-reuse)
- [개인 NAS(WebDAV) 설정 가이드](https://savu.top/docs/ko/nas/)
- [클라우드 드라이브 가이드 (OneDrive / Dropbox / Google Drive)](https://savu.top/docs/ko/cloud/)
- [대시보드 및 전체 설정 안내](https://savu.top/docs/ko/guide/settings)
- [자주 묻는 질문 FAQ](https://savu.top/docs/ko/guide/faq)
