# Edge に Savu をインストールする

## 方法 1：Microsoft Edge アドオンからインストール（推奨）

1. [Microsoft Edge アドオンの Savu](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) を開き、**インストール（入手）**をクリックします。
2. ツールバーの拡張機能メニューから **Savu** を表示設定にしておくとすぐに開けます。
3. 公式ストア版は自動更新に対応しています。

## 方法 2：GitHub ZIP パッケージを手動で読み込む

1. [savu.top から savu-latest.zip を直接ダウンロード](https://savu.top/downloads/savu-latest.zip)するか、[GitHub Releases](https://github.com/savulabs/savu/releases/latest) の **Assets** から `savu-v*.zip` を取得して展開します。
2. `edge://extensions` を開き、**開発者モード**を有効にします。
3. **開梱された読み込み**をクリックし、`manifest.json` が直下にあるフォルダを選択します。
4. Savu が有効になっていることを確認し、Web ページを開いてツールバーの拡張機能メニューから **Savu** を選びます。

![Microsoft Edge の拡張機能画面にある開発者モードのスイッチ](https://learn.microsoft.com/ja-jp/microsoft-edge/extensions/getting-started/extension-sideloading-images/developermode-toggle.png)

画像は Microsoft のガイドから引用しています。 [インストール手順](https://learn.microsoft.com/ja-jp/microsoft-edge/extensions/getting-started/extension-sideloading)

インストール後は[最初の画像を保存する](/ja/guide/first-save)手順で動作を確認します。
