# 범용 WebDAV 연결

사용 중인 HTTP 또는 HTTPS WebDAV 서비스에 연결할 수 있습니다. QNAP과 TrueNAS에서는 해당 버전에서 활성화하거나 별도로 설치한 WebDAV 서버의 주소를 사용합니다. [QNAP WebDAV](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS WebDAV 앱](https://apps.truenas.com/catalog/webdav/)

1. **Savu 대시보드 → 저장소 및 클라우드 → WebDAV / Nextcloud**를 엽니다.
2. WebDAV URL과 사용자 이름, 비밀번호를 입력합니다. `https://files.example.com/dav/`와 같이 서비스 주소에 경로가 포함되어 있다면 그대로 입력합니다.
3. **찾아보기**에서 저장할 폴더를 고르고 **이 폴더 사용**을 클릭합니다. 예시 주소에 기본 폴더 `/Savu`를 지정하면 `/dav/Savu/`를 사용합니다.
4. **연결 테스트**에서 읽기 및 쓰기가 가능하다는 결과를 확인한 후 **연결 저장**을 클릭합니다.

![Savu의 범용 WebDAV 연결 양식과 기본 폴더 설정](/images/tutorial/ko/nas-webdav.webp)

![로컬 데모용 WebDAV에서 저장 폴더를 선택한 화면](/images/tutorial/ko/nas-directory-picker.webp)

동영상은 로컬 데모용 WebDAV 서비스에 연결하는 과정을 보여 줍니다.

_영상은 중국어 간체 인터페이스를 사용합니다._

<DocVideo file="webdav-setup" />

## 연결 문제 해결 {#troubleshooting}

- **401 / 403**이 나타나면 로그인 정보와 폴더 권한을 확인합니다.
- **404**가 나타나면 포트와 경로를 확인하고 **찾아보기**로 실제 폴더를 선택합니다.
- **HTTPS 오류**가 나타나면 인증서를 브라우저가 신뢰하는지, 호스트 이름이 인증서와 일치하는지 확인합니다.

![읽기 및 쓰기 권한을 확인한 Savu 테스트 결과](/images/tutorial/ko/nas-connection-test.webp)
