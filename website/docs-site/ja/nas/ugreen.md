# UGREEN UGOS Pro の WebDAV

[ローカルネットワーク](#local-access) · [リモート接続](#remote-access)

## ローカルネットワーク {#local-access}

1. UGOS Pro の **コントロールパネル → ファイルサービス → WebDAV** で WebDAV を有効にします。通常は HTTP `5005`、HTTPS `5006` です。接続に使う NAS アカウントに保存先の共有フォルダの読み書きを許可します。 [UGREEN の設定画面](https://www.ugnas.com/tutorial-detail/id-223.html)
2. **Savu ダッシュボード → ストレージ・クラウド → UGreen UGOS Pro** を開き、WebDAV URL と NAS のユーザー名、パスワードを入力します。信頼できる LAN 上の HTTP の例は `http://192.168.1.20:5005/` です。HTTPS を使う場合は証明書に合うホスト名を使います。
3. **参照** で書き込み可能な共有フォルダを選び、**接続テスト** で読み書きを確認して **接続を保存** をクリックします。

![UGREEN UGOS Pro の WebDAV 設定フォーム（Savu の簡体字中国語表示）](/images/tutorial/ja/nas-ugreen.webp)

小さな画像を保存し、サイドパネルの **リモートファイル** で選んだフォルダを確認できます。

## リモート接続 {#remote-access}

ローカル接続で保存先の読み書きを確認したら、[VPN 内のアドレス](/ja/nas/vpn) や [公開 HTTPS と DDNS](/ja/nas/public-https) を使えます。Savu には `https://nas.example.com:5006/` のような WebDAV サービスの URL を入力します。 [UGREEN の WebDAV ガイド](https://ai.ugreen.com/blogs/how-to/access-ugreen-nas-files-via-webdav) · [UGREEN の DDNS ガイド](https://www.ugnas.com/tutorial-detail/id-186.html)

![Savu で UGREEN 向けに公開 HTTPS の URL を入力した例](/images/tutorial/ja/nas-https.webp)

### 上級者向け：UGREENlink と Nginx {#ugreenlink-nginx}

NAS の Nginx で UGREENlink ドメインの `/dav/` をローカル WebDAV サービスへ転送し、固定 IP や独自証明書なしで UGREENlink の HTTPS 入口をそのまま利用できます。[UGREENlink ガイド](https://www.ugnas.com/tutorial-detail/id-187.html)

1. **コントロールパネル → ファイルサービス → WebDAV** で HTTPS（既定ポート `5006`）が有効になっていることを確認します。
2. SSH で NAS に管理者としてログインし、Nginx 設定ファイルを作成または編集します。

```bash
sudo vi /etc/nginx/conf.d/webdav.conf
```

以下の内容を貼り付けて保存します。

<<< @/nas/ugreenlink-webdav.conf{nginx}

3. 設定を検証し、Nginx を再読み込みします。

```bash
sudo nginx -t && sudo systemctl reload nginx
```

4. 外出先から `https://ug.link/<UGREEN ID>` を開き、リダイレクト先のドメインに `/dav/` を付けます。例は `https://xxx.cn91.ug.link/dav/` です。
5. **Savu ダッシュボード → ストレージ・クラウド → UGreen UGOS Pro** にリモート接続を追加します。URL、NAS の認証情報、保存先を入力して **接続テスト → 接続を保存** を実行します。外出先から画像を保存し、**リモートファイル** で開きます。

::: tip トラブルシューティング
`404` や接続エラーが出る場合は、WebDAV HTTPS（`5006`）が稼働していることと Nginx の再読み込みが完了していることを確認してください。ファームウェア更新後に動作しない場合は `/etc/nginx/conf.d/webdav.conf` を再確認します。
:::
