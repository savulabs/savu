# Save a local batch as ZIP

Auto-ZIP is off by default. When enabled, saving a batch of regular items to **Local Computer** that reaches your configured threshold (default: 4) produces one ZIP with the files Savu could retrieve. Batches containing HLS or DASH tracks that require merging are saved individually.

1. Open **Dashboard → Preferences**, enable **Auto-ZIP Large Local Batches**, and adjust the trigger count (default: 4) if desired.
2. Select a local destination and [collect a batch](/en/guide/batch-capture) of four images. Click **Save Selected**.
3. Look for the ZIP in browser downloads or **History**, then open it to see the contents. Retry failed items individually if needed.

![Auto-ZIP setting with the batch threshold](/images/tutorial/en/settings-zip.webp)

When the destination is a NAS or cloud drive, each file is uploaded separately.
