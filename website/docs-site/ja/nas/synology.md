# Synology DSM の WebDAV Server

## ローカルネットワーク {#local-access}

1. DSM の **パッケージセンター** で **WebDAV Server** をインストールして開きます。HTTP または HTTPS を有効にし、ポートを確認します。通常は `5005` または `5006` です。 [Synology の設定画面](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)
2. アカウントに **WebDAV Server** を使う権限と共有フォルダへの読み書き権限を付けます。
3. **Savu ダッシュボード → ストレージ・クラウド → Synology DSM** で URL と DSM の認証情報を入力します。HTTPS の場合は DSM に設定した信頼できる証明書のホスト名とポートを使います。
4. **参照** で共有フォルダを選び、**接続テスト** で書き込み可能と表示されたら **接続を保存** します。

![Savu の Synology DSM 接続フォーム](/images/tutorial/ja/nas-synology.webp)

## リモート接続 {#remote-access}

[VPN](/ja/nas/vpn) または [公開 HTTPS](/ja/nas/public-https) 経由で到達できる WebDAV Server の URL を使います。QuickConnect の対応サービス一覧では、サードパーティー WebDAV は対象外です。 [QuickConnect 対応サービス](https://kb.synology.com/en-us/DSM/tutorial/Which_services_support_QuickConnect)

**Synology DSM** に接続を追加し、WebDAV URL、DSM の認証情報、共有フォルダを指定します。外出先の回線で **接続テスト** を行い、接続を保存します。
