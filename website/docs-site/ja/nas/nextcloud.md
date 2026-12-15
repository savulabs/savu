# Nextcloud の WebDAV とアプリパスワード

1. Nextcloud の **ファイル → ファイル設定** から自分の WebDAV URL をコピーします。`https://cloud.example.com/remote.php/dav/files/savu-demo/` のように、パスを含むアドレスです。 [Nextcloud WebDAV ガイド](https://docs.nextcloud.com/server/latest/user_manual/en/files/access_webdav.html)
2. **個人設定 → セキュリティ → デバイスとセッション** で Savu 用のアプリパスワードを作ります。二要素認証を利用している場合はアプリパスワードを使います。 [Nextcloud のアプリパスワード](https://docs.nextcloud.com/server/latest/user_manual/en/session_management.html#managing-devices)
3. **Savu ダッシュボード → ストレージ・クラウド → WebDAV / Nextcloud** で URL、ユーザー名、アプリパスワードを入力します。
4. **参照** で `/Savu` など WebDAV URL からの相対フォルダを選び、**接続テスト → 接続を保存** を実行します。

![Nextcloud の個人 WebDAV URL と保存先の入力例](/images/tutorial/ja/nas-nextcloud.webp)
