# ZSpace WebDAV

## 로컬 네트워크 {#local-access}

1. ZSpace의 **시스템 설정 → 파일 및 공유 서비스 → WebDAV**에서 서비스를 활성화합니다. 장치의 프로토콜과 포트를 확인하고 로그인할 계정으로 대상 폴더의 읽기와 쓰기가 가능한지 확인합니다. [ZSpace 설정 안내](https://www.zspace.cn/help/?articleId=100070)
2. **Savu 대시보드 → 저장소 및 클라우드 → ZSpace**에서 WebDAV URL과 계정 정보를 입력합니다. 신뢰하는 내부 네트워크에서 HTTP `5005`를 활성화했다면 `http://192.168.1.50:5005/`와 같은 주소를 사용합니다.
3. **찾아보기**에서 폴더를 선택하고 **연결 테스트 → 연결 저장**을 클릭합니다.

![Savu의 ZSpace WebDAV 설정 양식](/images/tutorial/ko/nas-zspace.webp)

## 원격 접속 {#remote-access}

[VPN](/ko/nas/vpn) 또는 [공용 HTTPS](/ko/nas/public-https)에서 접근 가능한 ZSpace WebDAV 주소와 포트를 사용합니다. DDNS를 쓴다면 외부 네트워크에서 접근할 수 있는 주소로 도메인이 해석되는지 확인합니다. [ZSpace DDNS 안내](https://www.zspace.cn/help/?articleId=100261)

**ZSpace** 카드에 연결을 추가하고 주소와 계정 정보를 입력합니다. 쓰기 가능한 폴더를 선택하고 외부 네트워크에서 **연결 테스트**를 실행한 뒤 저장합니다.
