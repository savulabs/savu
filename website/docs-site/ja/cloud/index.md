# クラウドストレージに接続

Savu のサイドパネルの歯車から **ストレージ・クラウド** を開きます。サービスの公式ログインページで許可し、Savu に戻って保存先を選択します。

- [Microsoft OneDrive](/ja/cloud/onedrive)
- [Dropbox](/ja/cloud/dropbox)
- [Google Drive](/ja/cloud/google-drive)
- [Baidu Netdisk](/ja/cloud/baidu)（ゼロ中継公式 OAuth 2.0・`/apps/Savu` 専用フォルダ分離）

![Savu のクラウドストレージ一覧](/images/tutorial/ja/storage-overview.webp)

115 Drive のカードは対応予定の表示です（フロントエンド PKCE によるゼロ中継連携を予定）。その他のクラウドストレージについては、利用中の OpenList や AList でマウント済みのフォルダをサーバーの権限に応じて WebDAV から接続できます。 [WebDAV 接続手順](/ja/nas/openlist)
