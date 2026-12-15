# VPN 経由で NAS WebDAV に接続

1. 自宅の NAS、ルーター、またはゲートウェイに設定済みの VPN に外出先の端末を接続します。VPN 経由で NAS のアドレスと WebDAV ポートに到達できることを確認します。 [Tailscale のサブネットルート例](https://tailscale.com/docs/features/subnet-routers)
2. **Savu ダッシュボード → ストレージ・クラウド** で NAS を選び、VPN 経由で届く WebDAV URL と NAS の認証情報を入力します。HTTPS の場合は信頼できる証明書に合うホスト名を使います。
3. 保存先を選択して **接続テスト → 接続を保存** を実行します。VPN をつないだ状態でテスト用の画像を保存し、**リモートファイル** で開きます。

![Savu の WebDAV 設定画面でのプライベートアドレス入力例](/images/tutorial/ja/nas-http.webp)
