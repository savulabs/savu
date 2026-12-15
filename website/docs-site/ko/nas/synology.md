# Synology DSM WebDAV Server

## 로컬 네트워크 {#local-access}

1. DSM의 **패키지 센터**에서 **WebDAV Server**를 설치하고 엽니다. HTTP 또는 HTTPS를 활성화한 뒤 설정된 포트를 확인합니다. 기본 포트는 각각 `5005`와 `5006`입니다. [Synology 설정 화면](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)
2. 계정에 WebDAV Server를 사용할 권한과 대상 공유 폴더에 대한 읽기 및 쓰기 권한을 부여합니다.
3. **Savu 대시보드 → 저장소 및 클라우드 → Synology DSM**에서 WebDAV URL과 DSM 계정 정보를 입력합니다. HTTPS 주소는 브라우저가 신뢰하는 인증서의 호스트 이름을 사용합니다.
4. **찾아보기**에서 폴더를 고르고 **연결 테스트**에서 쓰기가 가능하다는 결과를 확인한 다음 **연결 저장**을 클릭합니다.

![Savu의 Synology DSM 연결 양식](/images/tutorial/ko/nas-synology.webp)

## 원격 접속 {#remote-access}

[VPN](/ko/nas/vpn) 또는 [공용 HTTPS](/ko/nas/public-https)에서 접근 가능한 WebDAV Server 주소를 사용합니다. QuickConnect의 공식 지원 서비스 목록에는 타사 WebDAV 파일 접근이 포함되어 있지 않습니다. [QuickConnect 지원 서비스](https://kb.synology.com/en-us/DSM/tutorial/Which_services_support_QuickConnect)

**Synology DSM** 카드에 연결을 추가하고 원격 주소, DSM 계정, 공유 폴더를 지정합니다. 외부 네트워크에서 **연결 테스트**를 실행한 뒤 저장합니다.
