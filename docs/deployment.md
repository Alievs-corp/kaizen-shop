# Deployment

Deployment is the last stage: it happens once the site is complete (#3). The production stack is `docker-compose.prod.yml`: PostgreSQL, Redis, the API, the web app and a database backup service. It is written for Coolify's Docker Compose build pack. Only `web` is reachable from outside. It forwards browser requests to the API over the private network, so the database, Redis and the API are never published.

`compose.yaml` is the local development stack. Do not deploy it.

## Server

Coolify builds both images on the server, so give it at least 4 GB of RAM with 4 GB of swap. 8 GB is comfortable.

## Set up in Coolify

1. New resource, private repository through the GitHub App, this repository, branch `main`.
2. Build pack **Docker Compose**, compose location `/docker-compose.prod.yml`.
3. Set a domain on the `web` service only: `https://<domain>:3000`. Give no other service a domain.
4. Set the environment variables below.
5. Deploy.

| Variable | Set by | Notes |
|---|---|---|
| `SITE_URL` | you | `https://<domain>` with no trailing slash. It is built into the web image, so redeploy after changing it |
| `ADMIN_PHONE` | you | Phone of the first administrator, `+994XXXXXXXXX`. Used at startup only while there is no active administrator |
| `ADMIN_NAME` | you, optional | Defaults to `Administrator` |
| `S3_ENDPOINT`, `S3_REGION` | you | Address and region of the S3-compatible bucket. Leave the endpoint empty for AWS |
| `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | you | The key needs only `PutObject` on this bucket |
| `MEDIA_PUBLIC_URL` | you | Public address of the bucket or its CDN, no trailing slash. Objects under `images/` must be publicly readable |
| `BREVO_API_KEY`, `BREVO_SMS_SENDER` | you, optional | Key and sender name for sign-in codes and SMS broadcasts. Without both staff cannot sign in to the panel and SMS broadcasts cannot be sent; in-app ones still work |
| `PAYRIFF_SECRET_KEY` | you, optional | Without it orders can be placed but not paid |
| `SERVICE_PASSWORD_POSTGRES` | Coolify | Do not change it after the first start: the database keeps the password it was created with |
| `SERVICE_PASSWORD_REDIS` | Coolify | |
| `SERVICE_BASE64_64_JWT` | Coolify | Changing it signs everyone out |
| `SERVICE_BASE64_64_CERTIFICATE` | Coolify | Encrypts the codes of gift certificates bought online. Back it up: after a change or a loss the certificates still work, but their buyers cannot open the codes again. Without it none are sold online |

## What a deployment does

- The API applies pending Liquibase changesets when it starts
- Health checks: `/api/v1/actuator/health` on the API, `/api/health` on the web app. Each service starts only after the one it depends on is healthy
- With the GitHub App, a push to `main` deploys on its own. Coolify does not wait for CI, which is why nothing is merged while CI is red

## Backups

`db-backup` writes a `pg_dump` into the `db-backups` volume when the stack starts and every day at 22:00 UTC. After each successful dump it deletes the ones older than 14 days, so a run of failures never removes the last good dump. The volume sits on the same server, so also add a Coolify storage backup of `db-backups` with an S3 destination, scheduled after 22:00 UTC. Use a private bucket or a private prefix: the dumps hold customer data, while `images/` is public.

### Restore

Everything written after the dump is lost, and the shop is down meanwhile. Run this in a terminal on the server. `docker ps` shows the real names of the `api` and `db-backup` containers.

```bash
docker stop <api container>
docker exec <db-backup container> pg_dump --format=custom --file=/backups/before-restore.dump
docker exec <db-backup container> ls -l /backups
docker exec <db-backup container> sh -c 'f=/backups/<file>.dump; pg_restore --list "$f" > /dev/null && dropdb --force kaizenshop && createdb kaizenshop && pg_restore --exit-on-error -d kaizenshop "$f"'
docker start <api container>
```

- The second command keeps the current state. Skip it if the database no longer answers. That file is not deleted automatically: remove it when it is no longer needed
- The dump is checked before the database is dropped, so a wrong file name changes nothing
- The database is recreated on purpose. `pg_restore --clean` fails when a table was added after the dump, and leaves that table behind
- When the API starts it applies the changesets that are newer than the dump
- On a new server, deploy first. Then take the dump out of the Coolify archive, copy it in with `docker cp <file>.dump <db-backup container>:/backups/` and restore as above

## Monitoring

Coolify and the existing health endpoints are enough. Nothing is added to the stack.

1. **From outside.** Coolify cannot report the loss of the server it runs on, so point any uptime monitor hosted elsewhere at `https://<domain>/api/backend/actuator/health`. The web app passes the request to the API, so one address covers both. It answers 200 with `{"status":"UP"}`, 503 when the API reports itself down, for example without its database or Redis, and 502 when the API does not answer. The monitor must send `GET`: `HEAD` gets 403. `/api/health` says only that the web app is running
2. **Coolify notifications.** Connect a channel and switch on deployment failure, resource status changes, restart limit, backup failure, scheduled task failure, disk usage and server unreachable. Coolify's documentation lists no notification for a container that runs but is unhealthy, which is why the outside check is needed
3. **Backups.** `db-backup` keeps running when a dump fails, so add a daily Coolify scheduled task in the `db-backup` container. It fails, and notifies, when there is no dump from the last 26 hours. Run it once by hand after adding it:

```bash
find /backups -name 'kaizenshop-*.dump' -mmin -1560 | grep .
```

Container logs are rotated by Docker. The Coolify installer sets this up, but skips it when containers were already running: check that `/etc/docker/daemon.json` on the server has `max-size` and `max-file`.

## What does not work on a fresh deployment yet

- **Signing in.** Until the Brevo key and sender name are set (#3), the API answers 503 to every code request, so nobody, including the administrator, can sign in
- **Administration**, if `ADMIN_PHONE` is empty: no administrator is created. While there is no active administrator, a number that is not in international format stops the API from starting
- **The catalogue is empty.** Demo data is created only by the `local` profile
- **Uploading images.** Until the bucket variables are set (#3), the API answers 503 to uploads. Everything else in the catalogue works without them
- **Online payments.** Until the Payriff key is set (#3), the API answers 503 when a shopper wants to pay. The callback address must be public, see `docs/payments.md`

## Launch checklist

In this order. The names in brackets propose who supplies the value: the lead confirms them before launch. Values go into Coolify only, never into the repository or an issue.

1. **Server** (lead): sized as above, with Coolify installed. *Check:* Coolify shows the server as reachable and `/etc/docker/daemon.json` limits log size
2. **Domain and DNS** (client: the domain; lead: the record): point the domain at the server. *Check:* `nslookup <domain>` answers the server's address
3. **Bucket** (lead or client, whoever holds the storage account): endpoint, region, bucket name, access key, secret key and public address. *Check:* an object under `images/` opens in a private browser window, and one outside it does not
4. **Brevo** (client: the account, sender name and SMS credits; lead: enters the key). *Check:* Brevo confirms that the sender name can be used for Azerbaijani numbers, and the account has credits
5. **Payriff** (client: the live merchant secret key). *Check:* it is the live key, not the emulator's
6. **First administrator** (client: phone and name)
7. **Deploy** (lead): follow "Set up in Coolify" with all the values. *Check:* every service is healthy, `https://<domain>` opens with a valid certificate, and `https://<domain>/api/backend/actuator/health` answers `{"status":"UP"}`
8. **Sign-in SMS**: request a code at `https://<domain>/admin/login` with the administrator's phone. *Check:* the SMS arrives and the code opens the panel. Repeat with a number from each Azerbaijani operator. Then register on the storefront with an email and a password. If nothing arrives, look for `Brevo answered` in the API log. One number can ask for three codes in ten minutes
9. **Image upload**: create a category and a product with an image in the admin panel. *Check:* it is shown after saving, and its address starts with `MEDIA_PUBLIC_URL`
10. **Content** (client): store contacts, branches, delivery zones, categories and products with stock. A fresh database has none of them. *Check:* a published product is on the storefront and checkout offers a branch or a delivery zone
11. **Real payment**: order a cheap product with your own card and pay. *Check:* the browser returns to the result page, the order is paid in the admin panel, and the amount matches the Payriff cabinet
12. **Refund** of that order from its admin page, in full. *Check:* the order becomes refunded, the Payriff cabinet shows the refund, and later the money is back on the card. Payriff keeps its commission
13. **Backups** (lead): add the storage backup and run it once. Practise the restore now, while there are no real orders. *Check:* the archive is in the bucket, and after the restore sign-in works and the products are still there
14. **Monitoring** (lead): set up the three parts above. *Check:* stop the `api` container for a few minutes. The outside monitor reports it, and reports the recovery after `docker start`

## Try the stack before deploying

```bash
bash scripts/smoke-stack.sh
```

It builds the images, waits for every health check, confirms that the web app reads the API and that a backup was written, then stops the containers. CI runs the same script on every pull request that can affect the stack. It keeps the data of the run: delete the `kaizen-shop-smoke` containers and volumes in Docker Desktop before running it again.
