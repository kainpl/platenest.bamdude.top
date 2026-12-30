# Serving the site

`npm run build` leaves the whole site in `dist/`: static files, nothing runs on the server. nginx serves them, Cloudflare stands in front of it.

## How a release gets there

Every push to `main` runs `.github/workflows/deploy.yml`:

1. GitHub's own computers run the same checks as for `dev` (`ci.yml`), the three browsers too, and hand over the `dist/` they have checked.
2. The runner on the web server copies it into the web root (`publish.sh`). It runs no npm and builds nothing.
3. It clears Cloudflare's cache for this address only. The zone holds other sites too.
4. It asks nginx for the pages, a worker and the WebAssembly file, and compares them and their headers with what was published (`check.sh`). A vhost that is behind `nginx.conf` fails here.

The runner takes jobs from `main` only. To go back to an older release, revert on `main`.

## What the server has to do

- **Headers.** `headers.json` is where they are written, `nginx.conf` repeats them, and a test compares the two. They go on **every** response, not only on the pages: a worker takes its policy from its own response. `vite preview` sends the same ones, and `npm run e2e` checks the built site with them. After a change of `nginx.conf` the vhost on the server has to be renewed by hand, **before** the change is on `main`.
- **Caching.** Files in `assets/` have a hash in their name and are kept for a year. Everything else, the pages and `printers/` above all, is asked for again each time: `printers/` changes with every update of the slicers' profiles.
- **A new release** leaves the files of the last one in `assets/` for two weeks. A page that is still open asks for its workers by their old names.
- **Addresses.** `/` is `index.html`, `/uk/` is `uk/index.html`, and `/uk` leads to `/uk/`. An unknown address is a 404, not the first page.
- **Types.** `.wasm` has to be `application/wasm`, `.txt` and `.json` are UTF-8.

## Setting it up, once

The server is an Ubuntu with nginx 1.25.1 or newer from nginx.org, which reads `/etc/nginx/conf.d/*.conf`, rsync, and certbot with its nginx plugin (`python3-certbot-nginx`).

**1. Cloudflare.** An `A` record `platenest` with the address of the server, proxied. SSL/TLS mode *Full (strict)*. Its automatic Web Analytics may stay on: the policy lets that script in, and a page through Cloudflare is therefore not byte for byte the published one. Rocket Loader stays off: the policy has no place for it.

**2. The folder and its user.** The runner gets a user of its own, who owns this site and nothing else. The repository is public, and a runner should reach as little as possible.

```bash
sudo useradd --system --create-home --shell /bin/bash platenest-runner
sudo install -d -m 755 -o platenest-runner -g platenest-runner /var/www/platenest.bamdude.top /var/www/platenest.bamdude.top/html
```

**3. The certificate.** For the first one the DNS record has to be *DNS only* (grey): Cloudflare leads every visitor to https, and there is no certificate yet to answer with. After step 4 it is proxied again. Renewals go through Cloudflare, certbot does them on its own.

```bash
sudo certbot certonly --nginx --deploy-hook "systemctl reload nginx" -d platenest.bamdude.top
```

**4. nginx.** Again after every change of `nginx.conf`:

```bash
sudo curl -fsSL -o /etc/nginx/conf.d/platenest.bamdude.top.conf \
  https://raw.githubusercontent.com/kainpl/platenest.bamdude.top/dev/deploy/nginx.conf
sudo nginx -t && sudo systemctl reload nginx
```

The first time, set the DNS record to proxied now and try a renewal: `sudo certbot renew --cert-name platenest.bamdude.top --dry-run`.

**5. The runner.** *Settings → Actions → Runners → New self-hosted runner* shows the current version, its checksum and a token that is good for an hour. Label: `platenest-deploy`.

```bash
sudo -iu platenest-runner
mkdir runner && cd runner
# download, check and unpack as the page says, then:
./config.sh --url https://github.com/kainpl/platenest.bamdude.top --token TOKEN \
  --name platenest-deploy --labels platenest-deploy --unattended
exit
sudo bash -c 'cd /home/platenest-runner/runner && ./svc.sh install platenest-runner && ./svc.sh start'
```

The user has no sudo and needs none. *Settings → Actions → General* has to say **Require approval for all external contributors**: a pull request may bring a workflow that asks for this runner, and it must not start by itself. Read `.github/` of such a pull request before approving its run.

**6. The cache.** Two repository secrets, `CLOUDFLARE_ZONE_ID` and `CLOUDFLARE_API_TOKEN`, a token with *Zone → Cache Purge → Purge* for this zone only. Without them the step says so and is passed over.

**7. Statistics.** A repository variable `GA_ID` with the measurement ID of a web data stream for this address (*Google Analytics → Admin → Data streams*). It is no secret, every visitor sees it. Without it the site is built without Google Analytics. It takes effect with the next release.

**8. Search.** The domain property `bamdude.top` in Google Search Console, confirmed by a DNS record, holds this address too. There, *Sitemaps* gets `https://platenest.bamdude.top/sitemap.xml`.
