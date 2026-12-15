# Google Drive に接続

::: info 最小権限アクセス（`drive.file`）
Savu は `drive.file` 権限のみを使用するため、フォルダ選択画面には Savu が作成したフォルダや許可済みファイルのみが表示されます。[Google Drive の権限範囲](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
:::

1. **Savu ダッシュボード → ストレージ・クラウド → Google Drive** を開き、**Google Drive でサインイン** をクリックします。Chrome はブラウザーの認証を優先し、一部のブラウザーでは Google のウェブ認証を使います。

   ![Savu の Google Drive 認証ダイアログ](/images/tutorial/ja/cloud-google-drive.webp)

2. Google アカウントを選択し、アプリで使用する特定の Google Drive ファイルへのアクセスを許可します。
3. Savu に戻って **新規フォルダ** で `Savu` などの保存先を作り、**このフォルダを使用** をクリックします。
4. 画像を 1 枚保存し、Google Drive と **リモートファイル** で確認します。必要に応じて Google Drive カードの **再認証** を使います。
