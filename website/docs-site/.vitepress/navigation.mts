import type { DefaultTheme } from 'vitepress';

type Locale = 'root' | 'zh-tw' | 'en' | 'ja' | 'ko' | 'de';
type Labels = readonly [string, string, string, string, string, string];
type Page = readonly [path: string, labels: Labels];

const localeIndex: Record<Locale, number> = { root: 0, 'zh-tw': 1, en: 2, ja: 3, ko: 4, de: 5 };

const start: Page[] = [
  ['/', ['快速开始', '快速開始', 'Quick Start', 'クイックスタート', '빠른 시작', 'Schnellstart']],
  ['/guide/install-chrome', ['在 Chrome 安装', '在 Chrome 安裝', 'Install in Chrome', 'Chrome にインストール', 'Chrome에 설치', 'In Chrome installieren']],
  ['/guide/install-edge', ['在 Edge 安装', '在 Edge 安裝', 'Install in Edge', 'Edge にインストール', 'Edge에 설치', 'In Edge installieren']],
  ['/guide/update', ['更新扩展', '更新擴充功能', 'Update Savu', '拡張機能を更新', '확장 프로그램 업데이트', 'Savu aktualisieren']],
  ['/guide/first-save', ['保存第一个文件', '儲存第一個檔案', 'Save your first file', '最初のファイルを保存', '첫 파일 저장', 'Erste Datei speichern']],
  ['/guide/faq', ['常见问题', '常見問題', 'Troubleshooting', 'よくある質問', '문제 해결', 'Fehlerbehebung']],
  ['/privacy', ['隐私政策', '隱私權政策', 'Privacy Policy', 'プライバシーポリシー', '개인정보처리방침', 'Datenschutz']],
];

const nas: Page[] = [
  ['/nas/', ['选择接入方式', '選擇連線方式', 'Choose a connection', '接続方法を選ぶ', '연결 방식 선택', 'Verbindung wählen']],
  ['/nas/ugreen', ['绿联 UGOS Pro', '綠聯 UGOS Pro', 'UGREEN UGOS Pro', 'UGREEN UGOS Pro', 'UGREEN UGOS Pro', 'UGREEN UGOS Pro']],
  ['/nas/fnos', ['飞牛 fnOS', '飛牛 fnOS', 'fnOS', 'fnOS', 'fnOS', 'fnOS']],
  ['/nas/synology', ['群晖 DSM', '群暉 DSM', 'Synology DSM', 'Synology DSM', 'Synology DSM', 'Synology DSM']],
  ['/nas/zspace', ['极空间 ZSpace', '極空間 ZSpace', 'ZSpace', 'ZSpace', 'ZSpace', 'ZSpace']],
  ['/nas/webdav', ['通用 WebDAV', '通用 WebDAV', 'Generic WebDAV', '汎用 WebDAV', '범용 WebDAV', 'Allgemeines WebDAV']],
  ['/nas/nextcloud', ['Nextcloud', 'Nextcloud', 'Nextcloud', 'Nextcloud', 'Nextcloud', 'Nextcloud']],
  ['/nas/openlist', ['OpenList / AList', 'OpenList / AList', 'OpenList / AList', 'OpenList / AList', 'OpenList / AList', 'OpenList / AList']],
];

const remote: Page[] = [
  ['/nas/vpn', ['通过 VPN 访问', '透過 VPN 存取', 'Access over a VPN', 'VPN で接続', 'VPN으로 접속', 'Zugriff über VPN']],
  ['/nas/public-https', ['公网 HTTPS 与 DDNS', '公網 HTTPS 與 DDNS', 'Public HTTPS and DDNS', '公開 HTTPS と DDNS', '공용 HTTPS와 DDNS', 'Öffentliches HTTPS und DDNS']],
];

const cloud: Page[] = [
  ['/cloud/', ['选择网盘', '選擇雲端硬碟', 'Choose a cloud drive', 'クラウドを選ぶ', '클라우드 드라이브 선택', 'Cloud-Speicher wählen']],
  ['/cloud/onedrive', ['OneDrive', 'OneDrive', 'OneDrive', 'OneDrive', 'OneDrive', 'OneDrive']],
  ['/cloud/dropbox', ['Dropbox', 'Dropbox', 'Dropbox', 'Dropbox', 'Dropbox', 'Dropbox']],
  ['/cloud/google-drive', ['Google Drive', 'Google Drive', 'Google Drive', 'Google Drive', 'Google Drive', 'Google Drive']],
  ['/cloud/baidu', ['百度网盘', '百度網盤', 'Baidu Netdisk', 'Baidu Netdisk', 'Baidu Netdisk', 'Baidu Netdisk']],
];

const capture: Page[] = [
  ['/guide/capture', ['选择采集方式', '選擇擷取方式', 'Choose a capture method', '保存方法を選ぶ', '수집 방식 선택', 'Erfassungsmethode wählen']],
  ['/guide/hover-save', ['悬停保存', '游標停留儲存', 'Save on hover', 'ホバーで保存', '마우스를 올려 저장', 'Beim Überfahren speichern']],
  ['/guide/drag-save', ['拖拽保存', '拖曳儲存', 'Drag to save', 'ドラッグして保存', '끌어서 저장', 'Ziehen und speichern']],
  ['/guide/batch-capture', ['批量采集', '批次擷取', 'Batch capture', '一括保存', '일괄 수집', 'Stapel-Erfassung']],
  ['/guide/media-video', ['保存网页视频', '儲存網頁影片', 'Save web video', 'ウェブ動画を保存', '웹 동영상 저장', 'Webvideos speichern']],
  ['/guide/media-audio', ['保存网页音频', '儲存網頁音訊', 'Save web audio', 'ウェブ音声を保存', '웹 오디오 저장', 'Webaudio speichern']],
];

const pageCapture: Page[] = [
  ['/guide/screen-region', ['区域截图', '區域截圖', 'Capture a region', '範囲を撮影', '영역 캡처', 'Bereich aufnehmen']],
  ['/guide/screen-visible', ['可视区域截图', '可見區域截圖', 'Capture the visible area', '表示範囲を撮影', '보이는 영역 캡처', 'Sichtbaren Bereich aufnehmen']],
  ['/guide/screen-fullpage', ['整页长截图', '整頁長截圖', 'Capture the full page', 'ページ全体を撮影', '전체 페이지 캡처', 'Ganze Seite aufnehmen']],
  ['/guide/save-html', ['保存网页 HTML', '儲存網頁 HTML', 'Save a page as HTML', 'ページを HTML で保存', '페이지를 HTML로 저장', 'Seite als HTML speichern']],
];

const reuse: Page[] = [
  ['/guide/upload-reuse', ['从 Savu 选文件上传', '從 Savu 選檔上傳', 'Upload files from Savu', 'Savu のファイルをアップロード', 'Savu에서 파일 업로드', 'Dateien aus Savu hochladen']],
  ['/guide/remote-drag', ['网页与 NAS／网盘双向拖拽', '網頁與 NAS／雲端硬碟雙向拖曳', 'Drag between a webpage and your NAS or cloud drive', 'Web ページと NAS・クラウド間でドラッグ', '웹페이지와 NAS·클라우드 사이에서 끌기', 'Zwischen Webseite und NAS oder Cloud ziehen']],
  ['/guide/records', ['查看保存记录', '查看儲存記錄', 'View save history', '保存履歴を表示', '저장 기록 보기', 'Speicherverlauf anzeigen']],
];

const storageSettings: Page[] = [
  ['/settings/local-storage', ['本地保存目录', '本機儲存資料夾', 'Local save folder', 'ローカルの保存先', '로컬 저장 폴더', 'Lokaler Speicherordner']],
  ['/settings/default-storage', ['默认保存位置', '預設儲存位置', 'Default destination', '既定の保存先', '기본 저장 위치', 'Standardspeicherziel']],
  ['/settings/favorite-folders', ['常用项目目录', '常用專案資料夾', 'Favorite folders', 'よく使うフォルダー', '즐겨찾는 폴더', 'Bevorzugte Ordner']],
  ['/settings/auto-folders', ['自动创建子目录', '自動建立子資料夾', 'Automatic subfolders', 'サブフォルダーを自動作成', '하위 폴더 자동 생성', 'Automatische Unterordner']],
  ['/settings/zip', ['本地批量 ZIP', '本機批次 ZIP', 'Local batch ZIP', 'ローカルの一括 ZIP', '로컬 일괄 ZIP', 'Lokale Stapel-ZIP-Dateien']],
];

const preferences: Page[] = [
  ['/settings/language', ['界面语言', '介面語言', 'Interface language', '表示言語', '표시 언어', 'Anzeigesprache']],
  ['/settings/hover', ['悬停保存按钮', '游標停留儲存按鈕', 'Hover save button', 'ホバー保存ボタン', '마우스오버 저장 버튼', 'Speicherschaltfläche beim Überfahren']],
  ['/settings/drag', ['拖拽吸附区', '拖曳儲存區', 'Drop zone', 'ドロップ領域', '드롭 영역', 'Ablagebereich']],
  ['/settings/screenshot-float', ['截图浮动按钮', '截圖浮動按鈕', 'Floating screenshot button', 'スクリーンショットボタン', '플로팅 캡처 버튼', 'Schwebende Screenshot-Schaltfläche']],
  ['/settings/video-confirm', ['视频保存前确认', '影片儲存前確認', 'Confirm video saves', '動画の保存を確認', '동영상 저장 확인', 'Videospeicherung bestätigen']],
  ['/settings/hls-subtitles', ['HLS 字幕', 'HLS 字幕', 'HLS subtitles', 'HLS 字幕', 'HLS 자막', 'HLS-Untertitel']],
  ['/settings/image-conversion', ['图片格式转换', '圖片格式轉換', 'Image conversion', '画像形式の変換', '이미지 형식 변환', 'Bildformate konvertieren']],
  ['/settings/shortcuts', ['快捷键', '快速鍵', 'Keyboard shortcuts', 'キーボードショートカット', '키보드 단축키', 'Tastenkürzel']],
];

const sites: Page[] = [
  ['/settings/upload-hover', ['上传框悬浮入口', '上傳欄浮動入口', 'Upload-field hover button', 'アップロード欄のホバーボタン', '업로드 필드 웹 버튼', 'Schaltfläche am Uploadfeld']],
  ['/settings/upload-intercept', ['上传拦截白名单', '上傳攔截允許清單', 'Upload interception allowlist', 'アップロードの許可リスト', '업로드 가로채기 허용 목록', 'Zulassungsliste für Uploads']],
  ['/settings/blacklist', ['采集黑名单', '擷取封鎖清單', 'Capture blocklist', '保存のブロックリスト', '수집 차단 목록', 'Sperrliste für die Erfassung']],
];

const headings = {
  start: ['安装与上手', '安裝與入門', 'Getting started', 'インストールと入門', '설치 및 시작', 'Erste Schritte'],
  nas: ['NAS 与 WebDAV', 'NAS 與 WebDAV', 'NAS and WebDAV', 'NAS と WebDAV', 'NAS와 WebDAV', 'NAS und WebDAV'],
  remote: ['通用外网配置', '通用外網設定', 'Network setup for remote access', '外部接続の共通設定', '외부 접속 설정', 'Netzwerk für den Fernzugriff'],
  cloud: ['网盘授权', '雲端硬碟授權', 'Cloud authorization', 'クラウドの認証', '클라우드 연동', 'Cloud-Autorisierung'],
  capture: ['采集与复用', '擷取與再利用', 'Capture and reuse', '保存と再利用', '수집 및 재사용', 'Erfassen und wiederverwenden'],
  pageCapture: ['网页截图与归档', '網頁截圖與封存', 'Screenshots and page archives', '撮影とページの保存', '스크린샷 및 페이지 보관', 'Screenshots und Seitenarchive'],
  reuse: ['上传文件与保存记录', '上傳檔案與儲存記錄', 'Uploads and save history', 'アップロードと保存履歴', '업로드 및 저장 기록', 'Uploads und Speicherverlauf'],
  settings: ['管理中心设置', '管理中心設定', 'Dashboard settings', '管理画面の設定', '대시보드 설정', 'Dashboard-Einstellungen'],
  storageSettings: ['存储与归档', '儲存與封存', 'Storage and archiving', 'ストレージと整理', '저장소 및 보관', 'Speichern und archivieren'],
  preferences: ['采集与偏好', '擷取與偏好', 'Capture preferences', '保存の基本設定', '수집 환경 설정', 'Erfassungseinstellungen'],
  sites: ['网站与上传', '網站與上傳', 'Sites and uploads', 'サイトとアップロード', '사이트 및 업로드', 'Websites und Uploads'],
  overview: ['设置入口总览', '設定入口總覽', 'Settings overview', '設定の概要', '설정 개요', 'Einstellungsübersicht'],
} satisfies Record<string, Labels>;

export function docsSidebar(locale: Locale): DefaultTheme.SidebarItem[] {
  const index = localeIndex[locale];
  const prefix = locale === 'root' ? '' : `/${locale}`;
  const page = ([path, labels]: Page) => ({ text: labels[index], link: `${prefix}${path}` });
  const group = (labels: Labels, items: DefaultTheme.SidebarItem[], collapsed: boolean) => ({
    text: labels[index],
    collapsed,
    items,
  });

  return [
    group(headings.start, start.map(page), false),
    group(headings.nas, [...nas.map(page), group(headings.remote, remote.map(page), true)], false),
    group(headings.cloud, cloud.map(page), false),
    group(headings.capture, [
      ...capture.map(page),
      group(headings.pageCapture, pageCapture.map(page), true),
      group(headings.reuse, reuse.map(page), true),
    ], false),
    group(headings.settings, [
      page(['/guide/settings', headings.overview]),
      group(headings.storageSettings, storageSettings.map(page), true),
      group(headings.preferences, preferences.map(page), true),
      group(headings.sites, sites.map(page), true),
    ], true),
  ];
}
