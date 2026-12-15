# VPN으로 NAS WebDAV에 접속

1. 외부 컴퓨터를 NAS나 라우터에 미리 구성해 둔 VPN에 연결합니다. VPN을 통해 NAS 주소와 WebDAV 포트에 접근할 수 있는지 확인합니다. [Tailscale 서브넷 라우팅 예시](https://tailscale.com/docs/features/subnet-routers)
2. **Savu 대시보드 → 저장소 및 클라우드**에서 NAS를 선택한 뒤 VPN 내부에서 접근 가능한 WebDAV 주소와 NAS 계정 정보를 입력합니다. HTTPS를 쓰면 신뢰할 수 있는 인증서의 호스트 이름을 사용합니다.
3. 폴더를 고른 다음 **연결 테스트 → 연결 저장**을 클릭합니다. VPN을 연결한 상태에서 작은 이미지를 저장하고 **원격 파일**에서 열어 봅니다.

![Savu WebDAV 양식에 입력한 사설 주소 예시](/images/tutorial/ko/nas-http.webp)
