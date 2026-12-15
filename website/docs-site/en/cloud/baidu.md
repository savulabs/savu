# Connect Baidu Netdisk

Start in Savu and complete sign-in on Baidu Netdisk's official OAuth 2.0 page. Authorization runs 100% locally in your browser with zero relay servers, and your access token never leaves your device.

## Sign in and choose a folder

1. Open **Savu Dashboard → Storage & Cloud → Cloud Drives → Baidu Netdisk**.
2. Set **Set as global default storage after sign-in** as desired, then click **Sign in with Baidu Netdisk**.

   ![Savu Baidu Netdisk authorization dialog, with the default storage option and sign-in button](/images/tutorial/en/cloud-baidu.webp)

3. Sign in and approve Savu on Baidu's official authorization page. You will return to the Savu dashboard automatically.
4. Choose a subfolder or click **New Folder**, then click **Use This Folder**. You can change it anytime by clicking **Default Folder** on the Baidu Netdisk card.

## App sandbox & direct folder link

- **Isolated app folder**: Per Baidu Netdisk Open Platform policy, Savu only reads and writes inside `/apps/Savu` (shown as **My App Data → Savu** in Baidu Netdisk), keeping all other files in your drive private.
- **Direct homepage jump**: Paths in Savu (`/` or `/Design`) map automatically under `/apps/Savu`. Clicking **Open Home** on the Baidu card jumps straight to your configured folder in Baidu Netdisk.

## Test and renew access

Save a test image to Baidu Netdisk and reopen or reuse it from **Remote Files**. Implicit OAuth tokens remain valid for **30 days**; when a token expires or the card shows **Expired**, click **Re-auth** to renew in one click.
