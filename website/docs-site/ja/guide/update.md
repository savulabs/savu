# 設定を保持したまま Savu を更新する

[Chrome ウェブストア](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) または [Microsoft Edge アドオン](https://microsoftedge.microsoft.com/addons/detail/geddlehnemmmhpbkncdkphfhlljpfkkh) から導入した場合は、ブラウザによって**自動更新**されます。

## GitHub 手動インストール版（ZIP）の更新

GitHub の公開版は固定の拡張機能 ID を使います。同じブラウザプロファイルとインストールフォルダを使用すると、以前の設定と履歴を引き続き利用できます。

1. [savu.top から最新の savu-latest.zip を直接ダウンロード](https://savu.top/downloads/savu-latest.zip)するか、[GitHub Releases](https://github.com/savulabs/savu/releases/latest) から新しい `savu-v*.zip` を取得して展開します。
2. 元の Savu フォルダに新しいファイルを上書きします。`manifest.json` が直下にあることを確認します。
3. `chrome://extensions` または `edge://extensions` の既存の Savu カードで **再読み込み** をクリックします。
4. バージョン番号を確認し、Web ページを再読み込みしてから **ダッシュボード** や **履歴**を確認します。

![Chrome の Savu カードにある再読み込み操作](/images/tutorial/ja/update-chrome.webp)

::: warning 拡張機能の削除に注意
拡張機能を削除するとローカルの設定も消去されます。更新は既存のカードの再読み込みから行ってください。
:::
