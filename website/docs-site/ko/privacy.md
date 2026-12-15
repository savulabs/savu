# 개인정보처리방침

**최종 업데이트**: 2026년 12월 10일  
**적용 대상**: Savu 브라우저 확장 프로그램(Chrome / Edge) 및 공식 웹사이트·문서(`https://savu.top`)

Savu는 사용자가 직접 선택한 웹 미디어를 본인 소유의 스토리지(로컬 PC, 개인 WebDAV NAS, Microsoft OneDrive, Dropbox, Google Drive)로 직접 저장하고 웹 업로드 창에서 재사용할 수 있도록 돕는 **100% 로컬 우선·중계 서버 제로** 생산성 확장 프로그램입니다. Savu는 AI 이미지·콘텐츠 생성 기능을 포함하지 않으며, 자체 백엔드 서버나 미디어 호스팅을 운영하지 않습니다.

---

## 1. 접근 및 저장하는 데이터

Savu는 개발자 소유의 백엔드 서버를 운영하지 않으며, 어떤 사용자 데이터도 개발자나 제3자 분석·광고 플랫폼으로 전송하지 않습니다.

### A. Google Drive API를 통해 접근하는 Google 사용자 데이터

Google Drive 연결 시 Savu는 최소 권한이자 비민감 범위인 `https://www.googleapis.com/auth/drive.file`만 요청합니다:

- **파일·폴더 내용 및 메타데이터**: 사용자가 명시적으로 저장하는 파일 업로드, 폴더 생성, Savu가 생성하거나 연 파일·폴더 목록 조회, 사용자가 웹 업로드용으로 선택한 파일 다운로드에만 사용됩니다. Savu는 Google Drive의 다른 개인 파일에 접근하거나 읽을 수 없습니다.
- **기본 계정 표시 정보(`drive/v3/about`)**: 로컬 Savu 대시보드 카드에 연결된 계정을 표시하기 위해 표시 이름과 이메일 주소만 읽습니다.

### B. 기타 스토리지 설정 및 로컬 환경설정

브라우저의 격리된 로컬 저장소(`chrome.storage.local`)에만 저장됩니다:

- **스토리지 프로필**: 사용자가 입력한 NAS WebDAV 연결 정보 및 OneDrive / Dropbox / Google Drive OAuth 토큰과 계정 표시 정보;
- **환경설정 및 사이트 규칙**: 언어, 기본 저장소, 즐겨찾기 폴더, 자동 하위 폴더 규칙, 허용/차단 목록;
- **로컬 저장 기록**: 최근 저장된 파일명, 원본 URL, 저장 경로 및 전송 상태.

### C. 수집하지 않는 데이터

방문 기록, 저장된 미디어 파일, 원격 분석·텔레메트리, 광고 식별자는 일절 수집하거나 전송하지 않습니다.

---

## 2. 데이터 이용 목적

로컬 데이터와 Google Drive API 데이터는 사용자가 직접 실행한 파일 저장, 폴더 탐색·생성, 크로스 웹 파일 재사용 및 연결 계정 표시 목적에만 사용됩니다. 광고, 프로파일링, 제3자 판매 또는 AI/ML 모델 학습에는 절대 사용하지 않습니다.

---

## 3. 데이터 공유, 공개 및 전송

Savu는 사용자 데이터나 Google 사용자 데이터를 제3자나 Savu 서버에 공유·판매·전송하지 않습니다. 모든 네트워크 요청은 사용자 작업 시 브라우저에서 선택한 스토리지(WebDAV NAS, Microsoft Graph API, Dropbox API, Google Drive API)로 **HTTPS/TLS 암호화 직연결**을 통해 직접 전송됩니다.

---

## 4. 데이터 보관, 보안, 보유 기간 및 삭제

- **보안**: 모든 인증 토큰과 설정은 기기 내 `chrome.storage.local`에만 저장되며, 모든 클라우드 API 통신은 HTTPS/TLS 및 공식 OAuth 2.0을 사용합니다.
- **보유 기간**: 연결을 유지하거나 확장 프로그램이 설치되어 있는 동안에만 로컬 기기에 보관됩니다(원격 보관 없음).
- **삭제 및 권한 철회**:
  - **Savu 내부**: **Savu 대시보드 → 스토리지 및 클라우드**에서 연결을 제거하면 로컬 OAuth 토큰과 설정이 즉시 삭제되며, 확장 프로그램을 제거하면 모든 로컬 데이터가 삭제됩니다.
  - **Google 계정**: 언제든 [Google 계정 서드파티 연결(`https://myaccount.google.com/permissions`)](https://myaccount.google.com/permissions)에서 Savu의 접근 권한을 철회할 수 있습니다.

---

## 5. Google API Services User Data Policy(Limited Use) 준수 선언

Savu가 Google API로부터 수신한 정보를 사용하거나 다른 앱으로 전송하는 경우 **Limited Use(제한적 사용)** 요건을 포함한 [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)를 엄격히 준수합니다.

- `https://www.googleapis.com/auth/drive.file`만 요청하며 전체 Google Drive 접근 권한을 요구하지 않습니다;
- AI 이미지 생성 기능을 제공하지 않으며, 비동의 성적 이미지(NCII)나 불법 용도로의 Google API 사용을 엄격히 금지합니다;
- Google 사용자 데이터를 외부 서버로 전송하거나 범용 AI/ML 모델 개발·학습에 사용하지 않습니다.

---

## 6. 브라우저 권한 안내

- **`storage`**: 로컬 기기에 설정, 스토리지 프로필 및 저장 기록 보관;
- **`downloads`**: 로컬 PC 다운로드 폴더에 파일 저장 및 폴더 열기;
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**: 사이드 패널, 우클릭 메뉴, 호버/드래그 수집, 스크린샷 및 파일 재사용;
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**: 현재 탭의 미디어 스트림 감지 및 다운로드용 정상 Referer 헤더 보완;
- **`offscreen`**: 브라우저 내 무손실 동영상 병합, 이미지 변환, 전체 스크롤 스크린샷 병합 및 OPFS 스트리밍;
- **`clipboardWrite`**: 복사 버튼 클릭 시 클립보드 복사;
- **`identity`**: OneDrive, Dropbox, Google Drive 공식 OAuth 2.0 로그인.

---

## 7. 문의처

- **이메일**: `theoworks2@gmail.com`
- **GitHub Issues**: [https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **공식 웹사이트**: [https://savu.top/](https://savu.top/)
