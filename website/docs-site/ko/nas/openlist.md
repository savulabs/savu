# OpenList / AList를 통한 WebDAV 연결

1. OpenList 또는 AList에 원하는 저장소를 마운트한 뒤 계정에 **WebDAV 읽기** 권한을 부여합니다. 저장하려면 **WebDAV 관리**와 업로드, 폴더 생성 등 서버 버전에서 요구하는 세부 권한도 부여합니다. [OpenList 권한 안내](https://doc.oplist.org/guide/advanced/webdav) · [AList WebDAV 안내](https://alistgo.com/guide/webdav.html)
2. **Savu 대시보드 → 저장소 및 클라우드 → WebDAV / Nextcloud**에 `https://files.example.com/dav/` 같은 서비스 URL 전체와 OpenList 또는 AList 계정 정보를 입력합니다.
3. **찾아보기**에서 마운트한 저장소의 쓰기 가능한 폴더를 선택합니다. **연결 테스트 → 연결 저장**을 클릭합니다.

![Savu 양식에 입력한 OpenList 또는 AList 서버 주소 예시](/images/tutorial/ko/nas-alist.webp)

폴더를 읽을 수 있지만 파일을 저장할 수 없다면 서버에서 계정 권한 및 스토리지 드라이버가 쓰기를 지원하는지 확인합니다.
