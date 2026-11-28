# FreetownPOS on your PC with XAMPP

XAMPP does not run this app by itself. The app runs on **Bun** and listens on port **4200**. XAMPP's Apache sits in front of it and serves the friendly name `http://freetownpos.local`. Bun is still required.

## Once

1. Install Bun (PowerShell):
   `powershell -c "irm bun.sh/install.ps1 | iex"`
   Open a new PowerShell window and check `bun --version`.
2. Extract this ZIP to a writable folder, for example `C:\FreetownPOS`. Do not run it from inside the ZIP.
3. Double-click **SETUP-WINDOWS.cmd**. It installs packages and creates the local database in `local-data`.
4. Edit `C:\xampp\apache\conf\httpd.conf`. Remove the `#` from these two lines if present:
   ```apache
   LoadModule proxy_module modules/mod_proxy.so
   LoadModule proxy_http_module modules/mod_proxy_http.so
   ```
5. Append this to `C:\xampp\apache\conf\extra\httpd-vhosts.conf`:
   ```apache
   <VirtualHost *:80>
       ServerName freetownpos.local
       ProxyPreserveHost On
       ProxyPass / http://127.0.0.1:4200/
       ProxyPassReverse / http://127.0.0.1:4200/
   </VirtualHost>
   ```
6. Add this line to `C:\Windows\System32\drivers\etc\hosts` (open Notepad as Administrator):
   ```
   127.0.0.1 freetownpos.local
   ```

## Every day

1. Start Apache in the XAMPP Control Panel.
2. Double-click **START-WINDOWS.cmd** and leave its window open. It is the app. Closing it stops FreetownPOS.
3. Open `http://freetownpos.local` in your browser.

If the page says "Service Unavailable" or "Proxy error", START-WINDOWS.cmd is not running. Start it and refresh.

## First login

Create the owner account on first visit. Then open **Products → Load demo catalog** to add the 48 sample items.

## Notes

- The app only listens on your own PC (127.0.0.1). It is not visible to other devices on your Wi-Fi.
- Your data is in `local-data\freetownpos.db`. Back it up while FreetownPOS is stopped.
