# UGREEN UGOS Pro WebDAV

[로컬 네트워크](#local-access) · [원격 접속](#remote-access)

## 로컬 네트워크 {#local-access}

1. UGOS Pro의 **제어판 → 파일 서비스 → WebDAV**에서 서비스를 활성화합니다. 기본 포트는 HTTP `5005`, HTTPS `5006`입니다. 접속에 사용할 계정에 대상 공유 폴더의 읽기 및 쓰기 권한을 부여합니다. [UGREEN 설정 화면](https://www.ugnas.com/tutorial-detail/id-223.html)
2. **Savu 대시보드 → 저장소 및 클라우드 → UGreen UGOS Pro**에서 WebDAV URL과 NAS 계정 및 비밀번호를 입력합니다. 신뢰하는 로컬 네트워크에서 HTTP를 쓰는 경우 `http://192.168.1.20:5005/`와 같은 주소를 사용합니다. HTTPS는 브라우저가 신뢰하는 인증서의 호스트 이름을 사용합니다.
3. **찾아보기**에서 쓰기 가능한 폴더를 선택한 뒤 **연결 테스트 → 연결 저장**을 클릭합니다.

![Savu의 UGREEN WebDAV 설정 양식과 로컬 주소 예시](/images/tutorial/ko/nas-ugreen.webp)

테스트 이미지를 저장하고 사이드 패널의 **원격 파일**에서 확인합니다.

## 원격 접속 {#remote-access}

로컬 네트워크에서 대상 폴더의 읽기와 쓰기를 확인합니다. 원격 접속에는 [VPN 내부의 주소](/ko/nas/vpn)나 [공용 HTTPS 및 DDNS](/ko/nas/public-https)로 준비한 WebDAV 주소를 사용합니다. Savu에는 `https://nas.example.com:5006/`과 같이 실제 WebDAV 서비스 주소를 입력합니다. [UGREEN WebDAV 안내](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [UGREEN DDNS 안내](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu의 UGREEN 연결 양식에 공용 HTTPS 주소를 입력한 예시](/images/tutorial/ko/nas-https.webp)

### 고급 방법: UGREENlink와 Nginx {#ugreenlink-nginx}

NAS의 Nginx로 UGREENlink 도메인의 `/dav/` 경로를 로컬 WebDAV 서비스에 연결하면 공인 IP나 별도 인증서 없이 UGREENlink의 HTTPS 입구를 그대로 활용할 수 있습니다. [UGREENlink 안내](https://www.ugnas.com/tutorial-detail/id-187.html)

1. **제어판 → 파일 서비스 → WebDAV**에서 HTTPS(기본 포트 `5006`)가 활성화되어 있는지 확인합니다.
2. SSH로 NAS에 관리자 로그인한 뒤 Nginx 설정 파일을 생성하거나 편집합니다.

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

아래 내용을 붙여넣고 저장합니다.

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. Nginx 설정을 검사하고 다시 로드합니다.

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. 외부 네트워크에서 `https://ug.link/<UGREEN ID>`를 엽니다. 이동한 실제 도메인에 `/dav/`를 붙입니다. 예를 들면 `https://xxx.cn91.ug.link/dav/`입니다.
5. **Savu 대시보드 → 저장소 및 클라우드 → UGreen UGOS Pro**에서 원격 연결을 추가합니다. 주소와 NAS 계정 정보를 입력하고 저장 폴더를 선택한 뒤 **연결 테스트 → 연결 저장**을 클릭합니다. 외부에서 이미지를 저장하고 **원격 파일**에서 열어 봅니다.

::: tip 문제 해결
`404` 또는 연결 오류가 발생하면 WebDAV HTTPS(`5006`) 실행 여부와 Nginx 리로드 상태를 확인하세요. 펌웨어 업데이트 후 동작하지 않으면 `/etc/nginx/conf.d/webdav.conf`를 다시 확인하면 됩니다.
:::
