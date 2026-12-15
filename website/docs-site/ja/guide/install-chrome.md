# Chrome に Savu をインストールする

## 方法 1：Chrome ウェブストアからインストール（推奨）

1. [Chrome ウェブストアの Savu](https://chromewebstore.google.com/detail/lmopjnllmnefkenbajoelhjjaflbkodc) を開き、**Chrome に追加**をクリックします。
2. ツールバーの拡張機能メニューから **Savu** をピン留めし、Web ページ上でアイコンをクリックしてサイドパネルを開きます。
3. 公式ストア版は自動更新に対応しています。

## 方法 2：GitHub ZIP パッケージを手動で読み込む

1. [savu.top から savu-latest.zip を直接ダウンロード](https://savu.top/downloads/savu-latest.zip)するか、[GitHub Releases](https://github.com/savulabs/savu/releases/latest) の **Assets** から `savu-v*.zip` をダウンロードし、保持するフォルダに展開します。
2. `chrome://extensions` を開き、**デベロッパー モード**と**パッケージ化されていない拡張機能を読み込む**を選びます。
3. `manifest.json` が直下にあるフォルダを選択します。拡張機能一覧に Savu が表示され、オンになっていることを確認します。
4. ツールバーの拡張機能メニューから **Savu** をクリックします。頻繁に使う場合はピン留めできます。

![Chrome のデベロッパーモードと読み込みボタン](/images/tutorial/ja/install-chrome.webp)

先に開いていた Web ページは再読み込みしてから、[最初の画像を保存](/ja/guide/first-save)してください。
