# 公開 HTTPS で NAS WebDAV に接続

1. [NAS の WebDAV](/ja/nas/) が LAN で読み書きできることを確認し、外部から到達できる HTTPS の URL を用意します。`https://nas.example.com:5006/` や `https://nas.example.com/dav/` のようにドメイン、ポート、パスを指定します。
2. ブラウザーが信頼する証明書を用意し、URL のホスト名と一致することを確認します。リバースプロキシを使用する場合は、フォルダ一覧、読み取り、アップロードの WebDAV リクエストが転送されるか確認します。
3. **Savu ダッシュボード → ストレージ・クラウド** で NAS のプリセットを選び、公開 HTTPS URL と認証情報を入力します。保存先を選び、**接続テスト → 接続を保存** を実行します。
4. 外出先の回線を使って、小さなファイルを保存し **リモートファイル** で開けることを確認します。

公開 IP アドレスが変わる場合は、NAS またはルーターで DDNS を設定し、Savu の WebDAV URL にそのホスト名を使います。別のネットワークから HTTPS ポートに接続できることを確認します。 [UGREEN の DDNS 設定](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu の WebDAV フォームの公開 HTTPS アドレス例](/images/tutorial/ja/nas-https.webp)

[接続エラーの確認方法](/ja/nas/webdav#troubleshooting)
