# Nextcloud WebDAV와 앱 비밀번호

1. Nextcloud의 **파일 → 파일 설정**에 표시된 WebDAV URL 전체를 복사합니다. `https://cloud.example.com/remote.php/dav/files/savu-demo/`와 같이 경로가 포함됩니다. [Nextcloud WebDAV 안내](https://docs.nextcloud.com/server/latest/user_manual/en/files/access_webdav.html)
2. **개인 설정 → 보안 → 기기 및 세션**에서 Savu용 앱 비밀번호를 만듭니다. 2단계 인증이 켜진 계정은 앱 비밀번호를 사용합니다. [Nextcloud 앱 비밀번호](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)
3. **Savu 대시보드 → 저장소 및 클라우드 → WebDAV / Nextcloud**에서 복사한 주소, Nextcloud 사용자 이름, 앱 비밀번호를 입력합니다.
4. **찾아보기**에서 `/Savu`와 같이 WebDAV URL을 기준으로 한 폴더를 선택한 다음 **연결 테스트 → 연결 저장**을 클릭합니다.

![Savu에서 Nextcloud URL과 기본 폴더를 입력한 예시](/images/tutorial/ko/nas-nextcloud.webp)
