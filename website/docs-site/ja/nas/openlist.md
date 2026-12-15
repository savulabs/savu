# OpenList / AList の WebDAV 接続

1. OpenList または AList で対象のクラウドストレージをマウントします。Savu で使うアカウントに WebDAV 読み取り権限を与えます。保存する場合は WebDAV 管理権限と、アップロードやフォルダ作成に必要な権限も設定します。 [OpenList の権限](https://doc.oplist.org/guide/advanced/webdav) · [AList の WebDAV](https://alistgo.com/guide/webdav.html)
2. **Savu ダッシュボード → ストレージ・クラウド → WebDAV / Nextcloud** で `https://files.example.com/dav/` のような完全な URL とサービスの認証情報を入力します。
3. **参照** でマウント先の読み書き可能なフォルダを選びます。**接続テスト → 接続を保存** の順にクリックします。

![Savu の汎用フォームに入力した OpenList / AList の URL 例](/images/tutorial/ja/nas-alist.webp)

読み取りだけできる場合は、アカウントの権限とストレージのドライバーが書き込みを許可しているか確認します。
