# Connect to NAS WebDAV through a VPN

If your home router, NAS, or gateway already runs a VPN, connect your remote computer to it and use the WebDAV address reachable from that network.

## Find your private WebDAV address

1. Enable WebDAV on your NAS and check that you can list the destination folder while at home. [NAS setup guides](/en/nas/)
2. Connect your remote computer to the VPN. If a separate device runs the VPN, make sure it routes traffic to the NAS subnet and lets your computer access the WebDAV port. [Tailscale subnet routing example](https://tailscale.com/docs/features/subnet-routers)
3. Find the WebDAV address reachable over the VPN. For HTTPS, use the hostname and certificate trusted by your browser. For HTTP within a trusted private network, use the port configured on the NAS.

## Connect in Savu

Open **Savu Dashboard → Storage & Cloud** and select the preset for your NAS. Enter the private WebDAV address and NAS credentials, select a folder, then click **Test Connection → Save Connection**. While connected to the VPN on a remote network, save and reopen a test file through **Remote Files**.

![Savu's NAS form with an example private HTTP address](/images/tutorial/en/nas-http.webp)

_Replace the example with the WebDAV address reachable through your VPN._
