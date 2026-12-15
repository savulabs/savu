# 공용 HTTPS로 NAS WebDAV에 접속

1. [NAS의 WebDAV](/ko/nas/)를 활성화하고 로컬 네트워크에서 읽기 및 쓰기를 확인합니다. 외부에서 접근할 수 있는 URL을 준비합니다. 예시는 `https://nas.example.com:5006/` 또는 `https://nas.example.com/dav/`입니다.
2. 브라우저가 신뢰하며 호스트 이름이 일치하는 인증서를 사용합니다. 역방향 프록시를 사용하면 목록, 읽기 및 업로드 요청이 실제 WebDAV 서비스로 전달되는지 확인합니다.
3. **Savu 대시보드 → 저장소 및 클라우드**에서 NAS를 선택하고 공용 HTTPS 주소와 계정 정보를 입력합니다. 폴더를 선택한 다음 **연결 테스트 → 연결 저장**을 클릭합니다.
4. 외부 네트워크에서 작은 파일을 저장한 후 **원격 파일**에서 열어 봅니다.

공인 IP 주소가 바뀌는 경우 NAS 또는 공유기에서 DDNS를 설정하고, 그 호스트 이름을 Savu의 WebDAV URL에 사용합니다. 다른 네트워크에서 HTTPS 포트에 접속할 수 있는지 확인합니다. [UGREEN DDNS 설정](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu WebDAV 양식에 공용 HTTPS 주소를 입력한 화면](/images/tutorial/ko/nas-https.webp)

[WebDAV 연결 문제 해결](/ko/nas/webdav#troubleshooting)
