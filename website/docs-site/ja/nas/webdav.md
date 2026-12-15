# 汎用 WebDAV に接続

既存の HTTP または HTTPS WebDAV サービスに接続できます。QNAP や TrueNAS では、利用中のバージョンで有効にした WebDAV サービスの URL を使います。 [QNAP](https://www.qnap.com/en/how-to/faq/article/how-to-enable-webdav-on-qnap-nas) · [TrueNAS WebDAV アプリ](https://apps.truenas.com/catalog/webdav/)

1. **Savu ダッシュボード → ストレージ・クラウド → WebDAV / Nextcloud** を開きます。
2. WebDAV URL と認証情報を入力します。URL が `https://files.example.com/dav/` の場合は `/dav/` まで含めて入力します。
3. **参照** で保存先を選び、**このフォルダを使用** をクリックします。フォルダ `/Savu` は、上の URL の `/dav/Savu/` に対応します。
4. **接続テスト** が読み書き可能と表示されたら **接続を保存** をクリックします。

![Savu の汎用 WebDAV の設定画面](/images/tutorial/ja/nas-webdav.webp)

![ローカルのデモ用 WebDAV で保存先を選んだ画面](/images/tutorial/ja/nas-directory-picker.webp)

録画ではローカルのデモ用 WebDAV に接続します。

_動画の画面は簡体字中国語です。_

<DocVideo file="webdav-setup" />

## 接続できないとき {#troubleshooting}

- **401 / 403** が表示されたら認証情報とフォルダの権限を確認します。
- **404** の場合は URL のポートとパスを確認し、**参照** でサービスに実在するフォルダを選びます。
- **HTTPS エラー** の場合はブラウザーが証明書を信頼し、ホスト名が証明書と一致することを確認します。

![読み書き可能なフォルダの接続テスト結果](/images/tutorial/ja/nas-connection-test.webp)
