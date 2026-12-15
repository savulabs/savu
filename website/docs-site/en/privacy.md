# Privacy Policy

**Last Updated:** December 10, 2026  
**Applies to:** Savu Browser Extension (Chrome / Edge) and the Savu Official Website & Documentation (`https://savu.top`)

Savu is a **100% local-first, zero-relay** browser productivity extension for saving user-selected web assets directly to user-owned storage (Local Computer, Private NAS via WebDAV, Microsoft OneDrive, Dropbox, or Google Drive) and reusing those saved files in webpage upload boxes. Savu does **not** include any AI content or image generation features, does **not** host or redistribute user media, and operates **zero backend servers**.

---

## 1. Data We Collect and Access

Savu operates **no developer-owned backend servers** and never transmits your data to us or to third-party analytics/ad networks. All data access happens strictly on your device in response to actions you explicitly initiate:

### A. Google User Data Accessed via Google Drive API

When you choose to connect Google Drive, Savu requests only the least-privilege, non-sensitive scope `https://www.googleapis.com/auth/drive.file`:

- **File & Folder Content / Metadata**: Savu creates folders, uploads files that you explicitly choose to save, lists folders and files created or opened by Savu, and downloads a Savu-created file when you explicitly select it to attach to a webpage upload input. Savu **cannot** view, read, list, or modify any other files in your Google Drive.
- **Basic Account Display Info (`drive/v3/about`)**: Savu reads your Google account display name and email address solely to label your connected Google Drive storage card inside your local Savu Dashboard.

### B. Other User-Configured Storage & Local Preferences

Stored exclusively inside your browser's isolated local extension storage (`chrome.storage.local`):

- **Storage Profiles**: NAS WebDAV URLs and credentials you enter, plus OneDrive, Dropbox, and Google Drive OAuth tokens and account display metadata;
- **Preferences & Site Rules**: Language preference, default storage target, favorite folders, auto-subfolder rules, upload-interception allowlist, and capture blocklist;
- **Local Save History**: Filename, source page URL, destination path, and transfer status of recent saves so you can inspect, locate, or retry transfers.

### C. Data We Never Collect

Savu never collects, logs, sells, or transmits:

- Browsing history or passive web activity;
- Saved images, videos, audio, screenshots, or HTML snapshots to any Savu server;
- Telemetry, analytics, crash beacons, or advertising identifiers.

---

## 2. How We Use Your Data

Savu uses locally stored data and Google Drive API data strictly to provide user-facing extension functionality:

- Saving user-selected media, screenshots, and HTML snapshots directly to the storage destination you choose;
- Browsing, creating folders in, and selecting files from your connected storage for cross-web file upload reuse;
- Displaying which account is currently connected in the local Dashboard and Side Panel.

Savu **never** uses any user data or Google user data for targeted advertising, user profiling, credit/lending decisions, third-party data brokerage, or training/improving AI or machine learning models.

---

## 3. Data Sharing, Disclosure & Transfer

Savu does **not** share, sell, rent, or transfer your personal data or Google user data to any third parties, advertisers, or Savu-operated servers.

Network requests are initiated directly from your browser over encrypted **HTTPS/TLS** exclusively to the storage service you configure and trigger:

- **Private NAS (WebDAV)**: Direct connection to your configured NAS endpoint;
- **Microsoft OneDrive**: Direct connection to official Microsoft Graph API via OAuth 2.0 (PKCE);
- **Dropbox**: Direct connection to official Dropbox API via OAuth 2.0 (PKCE);
- **Google Drive**: Direct connection to official Google Drive API (`https://www.googleapis.com/drive/v3` and `https://www.googleapis.com/upload/drive/v3`) via OAuth 2.0.

---

## 4. Data Storage, Security, Retention & Deletion

- **Storage & Security**: All credentials, OAuth tokens, preferences, and history remain strictly in your browser's sandboxed `chrome.storage.local`. All cloud API calls use HTTPS/TLS encryption and official OAuth 2.0 flows.
- **Data Retention**: Savu retains your local storage profiles, tokens, and save history on your device only for as long as you keep the connection configured or keep the extension installed. Because Savu has no backend database, no copies are retained remotely by Savu.
- **Deletion & Access Revocation**:
  - **In Savu**: Click **Remove** on any storage card in **Savu Dashboard → Storage & Cloud** to immediately delete its local OAuth token and profile; click **Clear** in **History** to clear local save records; or uninstall Savu to erase all local extension storage.
  - **In Google Account**: You can revoke Savu's Google Drive access at any time via [Google Account Third-Party Connections (`https://myaccount.google.com/permissions`)](https://myaccount.google.com/permissions).

---

## 5. Google API Services User Data Policy (Limited Use Disclosure)

Savu's use and transfer to any other app of information received from Google APIs will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the **Limited Use** requirements.

In addition:

- Savu requests only `https://www.googleapis.com/auth/drive.file` and never requests broad read/write access to your entire Google Drive;
- Savu does **not** provide any AI image/video generation features and strictly prohibits any use of Google APIs for non-consensual intimate imagery (NCII) or unlawful content;
- Savu does **not** transfer Google user data to any external server or use it to develop, improve, or train generalized AI/ML models.

---

## 6. Browser Permissions Explained

- **`storage`**: Persist storage profiles, preferences, and local save history on your device;
- **`downloads`**: Save files to your Local Computer Downloads folder and reveal saved files in your OS file manager;
- **`sidePanel` / `contextMenus` / `activeTab` / `tabs` / `scripting`**: Provide the Side Panel workbench, right-click actions, hover/drag capture, screenshots, and cross-web file reuse;
- **`webRequest` / `declarativeNetRequestWithHostAccess` / `<all_urls>`**: Detect active video/audio streams on the current tab and attach valid Referer headers strictly for extension-initiated media downloads;
- **`offscreen`**: Perform lossless in-browser video remuxing, image format conversion, full-page screenshot stitching, and OPFS disk streaming;
- **`clipboardWrite`**: Copy cropped screenshots or links to your clipboard only when you click copy;
- **`identity`**: Complete official OAuth 2.0 sign-in flows for OneDrive, Dropbox, and Google Drive.

---

## 7. Policy Updates & Contact

We may update this Privacy Policy as Savu adds features or reflects regulatory updates; the latest version is always published at this URL with an updated effective date.

If you have questions, security reports, or data deletion inquiries, please contact the developer:

- **Email**: `theoworks2@gmail.com`
- **GitHub Issues**: [https://github.com/savulabs/savu/issues](https://github.com/savulabs/savu/issues)
- **Official Website**: [https://savu.top/](https://savu.top/)
