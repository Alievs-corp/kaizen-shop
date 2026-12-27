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
| `BREVO_API_KEY`, `BREVO_SMS_SENDER` | you, optional | Key and sender name for sign-in codes and SMS broadcasts. Without both nobody can sign in and SMS broadcasts cannot be sent; in-app ones still work |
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

`db-backup` writes a `pg_dump` into the `db-backups` volume when the stack starts and every day at 22:00 UTC, and keeps 14 days. The volume sits on the same server, so also add a Coolify storage backup that copies it to S3.

Restore with `pg_restore --clean --if-exists -d kaizenshop /backups/<file>.dump`.

## What does not work on a fresh deployment yet

- **Signing in.** Until the Brevo key and sender name are set (#3), the API answers 503 to every code request, so nobody, including the administrator, can sign in
- **The catalogue is empty.** Demo data is created only by the `local` profile
- **Uploading images.** Until the bucket variables are set (#3), the API answers 503 to uploads. Everything else in the catalogue works without them
- **Online payments.** Until the Payriff key is set (#3), the API answers 503 when a shopper wants to pay. The callback address must be public, see `docs/payments.md`

## Try the stack before deploying

```bash
bash scripts/smoke-stack.sh
```

It builds the images, waits for every health check, confirms that the web app reads the API and that a backup was written, then stops the containers. CI runs the same script on every pull request that can affect the stack. It keeps the data of the run: delete the `kaizen-shop-smoke` containers and volumes in Docker Desktop before running it again.
