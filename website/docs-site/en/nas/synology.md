# Synology DSM WebDAV Server

Install **WebDAV Server** on DSM before connecting Savu. The account needs access to both WebDAV Server and the destination shared folder.

## Local network {#local-access}

### Install and authorize WebDAV Server

1. Open **Package Center** in DSM and install **WebDAV Server**.
2. Open the package and enable HTTP or HTTPS. The usual defaults are `5005` and `5006` respectively.
3. In **Control Panel → Application Privileges**, grant your account access to WebDAV Server. Check **Shared Folder** permissions to give it access to the destination. [Synology illustrated WebDAV guide](https://kb.synology.com/en-us/DSM/tutorial/How_to_access_files_on_Synology_NAS_with_WebDAV)

### Connect in Savu

1. Open **Savu Dashboard → Storage & Cloud → Synology DSM**.
2. Enter the **WebDAV URL** and your DSM credentials. For HTTP on a trusted local network, the address can look like `http://192.168.1.40:5005/`. For HTTPS, use the hostname on your trusted certificate and the port shown in DSM. [DSM certificate guide](https://kb.synology.com/en-us/DSM/help/DSM/AdminCenter/connection_certificate?version=7)
3. Click **Browse** to choose a shared folder. Click **Test Connection**, confirm that the folder is writable, and click **Save Connection**.

![Savu Synology DSM form and WebDAV endpoint field](/images/tutorial/en/nas-synology.webp)

## Remote access {#remote-access}

Use a WebDAV address reachable [through a VPN](/en/nas/vpn) or a [public HTTPS](/en/nas/public-https) WebDAV Server address such as `https://dsm.example.com:5006/`. Synology's list of supported QuickConnect services excludes third-party WebDAV file access. [QuickConnect supported services](https://kb.synology.com/en-us/DSM/tutorial/Which_services_support_QuickConnect)

Create a connection under **Synology DSM** with the remote WebDAV URL and DSM credentials. Pick your shared folder, then test and save the connection from the remote network.
