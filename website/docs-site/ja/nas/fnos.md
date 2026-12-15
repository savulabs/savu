# fnOS の WebDAV

[ローカルネットワーク](#local-access) · [FN Connect でリモート接続](#remote-access)

## ローカルネットワーク {#local-access}

1. fnOS の **システム設定（系统设置）→ ファイル共有プロトコル（文件共享协议）→ WebDAV** からサービスを有効にします。**表示できるフォルダを設定（设置可见文件夹范围）** で共有フォルダを選び、保存に使うアカウントに読み書きを許可します。
2. 設定画面に表示されるポートを確認します。一般的には HTTP `5005`、HTTPS `5006` です。 [fnOS ファイル共有ヘルプ](https://help.fnnas.com/articles/v1/file-service)
3. **Savu ダッシュボード → ストレージ・クラウド → fnOS** を開き、WebDAV URL と fnOS の認証情報を入力します。信頼できる LAN で HTTP が有効なら `http://192.168.1.30:5005/` のように入力します。
4. **参照** で書き込み可能なフォルダを選び、**接続テスト → 接続を保存** の順にクリックします。

![Savu の fnOS 接続フォーム](/images/tutorial/ja/nas-fnos.webp)

## FN Connect でリモート接続 {#remote-access}

fnOS に遠隔 WebDAV 用の設定と専用 URL が表示される場合に使えます。先にローカル WebDAV を有効にし、公開する共有フォルダを選びます。

1. **システム設定（系统设置）→ リモートアクセス（远程访问）→ FN Connect** を開き、サービスを有効にして **詳細設定（高级设置）** を開きます。

   ![fnOS の FN Connect と詳細設定](/images/fnos-1-remote.jpg)

2. **FN Connect 経由の WebDAV を許可（允许通过 FN Connect 远程访问 WebDAV 服务）** をオンにします。

   ![FN Connect からの WebDAV アクセスを許可する設定](/images/fnos-2-webdav-toggle.jpg)

3. **ファイル共有プロトコル（文件共享协议）→ WebDAV** の下部にある **その他の接続方法（其他连接方式）→ FN Connect** で専用 URL をコピーします。

   ![FN Connect 専用 URL のコピー位置](/images/fnos-3-webdav-url.png)

4. **Savu ダッシュボード → ストレージ・クラウド → fnOS** に接続を追加します。コピーした URL と NAS の認証情報を入力し、書き込み可能なフォルダを選んで **接続テスト → 接続を保存** を実行します。外出先から画像を保存し、**リモートファイル** で開きます。

専用 URL が表示されない場合は、[VPN](/ja/nas/vpn) や [公開 HTTPS](/ja/nas/public-https) で接続できます。 [fnOS のリモートアクセスガイド](https://help.fnnas.com/articles/v1/access/how-access)
