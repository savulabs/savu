# ZSpace の WebDAV

## ローカルネットワーク {#local-access}

1. ZSpace の **システム設定 → ファイルおよび共有サービス → WebDAV** でサービスを有効にします。設定に表示されたプロトコルとポートを使い、対象フォルダの読み書きをアカウントに許可します。 [ZSpace の設定画面](https://www.zspace.cn/help/?articleId=100070)
2. **Savu ダッシュボード → ストレージ・クラウド → ZSpace** を開き、WebDAV URL と ZSpace の認証情報を入力します。実際に HTTP `5005` を有効にした信頼できる LAN では `http://192.168.1.50:5005/` が一例です。
3. **参照** で保存先を選び、**接続テスト** で読み書きを確認して **接続を保存** します。

![Savu の ZSpace 接続フォーム](/images/tutorial/ja/nas-zspace.webp)

## リモート接続 {#remote-access}

[VPN](/ja/nas/vpn) または [公開 HTTPS](/ja/nas/public-https) 経由で ZSpace の WebDAV サービスに届く URL を使います。DDNS の場合は、外出先からアクセスできるアドレスが名前解決されることを確認します。 [ZSpace の DDNS ガイド](https://www.zspace.cn/help/?articleId=100261)

**ZSpace** に接続を追加し、URL と認証情報を入力します。書き込み可能なフォルダを選び、外出先の回線で **接続テスト** をして保存します。
