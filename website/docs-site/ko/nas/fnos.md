# fnOS WebDAV

[로컬 네트워크](#local-access) · [FN Connect로 원격 접속](#remote-access)

## 로컬 네트워크 {#local-access}

1. fnOS의 **시스템 설정(系统设置) → 파일 공유 프로토콜(文件共享协议) → WebDAV**에서 서비스를 활성화합니다. **표시할 폴더 설정(设置可见文件夹范围)**에서 사용할 공유 폴더를 선택하고 계정의 쓰기 권한을 확인합니다.
2. 설정 화면에서 포트를 확인합니다. 기본 포트는 일반적으로 HTTP `5005`, HTTPS `5006`입니다. [fnOS 파일 공유 도움말](https://help.fnnas.com/articles/v1/file-service)
3. **Savu 대시보드 → 저장소 및 클라우드 → fnOS**에서 WebDAV URL과 fnOS 계정 정보를 입력합니다. 신뢰하는 내부 네트워크에서 HTTP를 활성화했다면 `http://192.168.1.30:5005/`와 같은 주소를 사용합니다.
4. **찾아보기**에서 공유 폴더를 선택한 후 **연결 테스트 → 연결 저장**을 클릭합니다.

![Savu의 fnOS 연결 양식](/images/tutorial/ko/nas-fnos.webp)

## FN Connect로 원격 접속 {#remote-access}

fnOS에서 원격 WebDAV 옵션과 전용 주소를 표시하는 경우에 사용할 수 있습니다. 먼저 WebDAV를 활성화하고 표시할 공유 폴더를 지정합니다.

1. **시스템 설정(系统设置) → 원격 접속(远程访问) → FN Connect**에서 서비스를 활성화하고 **고급 설정(高级设置)**을 엽니다.

   ![fnOS의 FN Connect 고급 설정 버튼](/images/fnos-1-remote.jpg)

2. **FN Connect를 통한 원격 WebDAV 허용(允许通过 FN Connect 远程访问 WebDAV 服务)**을 켭니다.

   ![FN Connect를 통한 WebDAV 원격 접속 허용 옵션](/images/fnos-2-webdav-toggle.jpg)

3. **파일 공유 프로토콜(文件共享协议) → WebDAV** 아래쪽의 **기타 연결 방법(其他连接方式) → FN Connect**에서 전용 WebDAV 주소를 복사합니다.

   ![FN Connect 전용 WebDAV 주소를 복사하는 위치](/images/fnos-3-webdav-url.png)

4. **Savu 대시보드 → 저장소 및 클라우드 → fnOS**에서 복사한 주소 전체와 NAS 계정 정보를 입력합니다. 쓰기 가능한 폴더를 고르고 **연결 테스트 → 연결 저장**을 클릭합니다. 외부 네트워크에서 이미지를 저장하고 **원격 파일**에서 열어 봅니다.

전용 주소가 없다면 [VPN](/ko/nas/vpn) 또는 [공용 HTTPS](/ko/nas/public-https)를 사용할 수 있습니다. [fnOS 원격 접속 안내](https://help.fnnas.com/articles/v1/access/how-access)
