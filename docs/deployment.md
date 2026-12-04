# Deploy the portfolio

`Portfolio/main` is the source. The hosting repo,
`Jaguar000212/jaguar000212.github.io`, continues to publish from `main` at
its root. This workflow does not change Pages settings or the public URL.

## Run a deployment

In **Portfolio → Actions → Deploy Portfolio → Run workflow**, select
`main` and choose a mode:

- **Plan only (default):** Build and validate the static export, then show the
  proposed changes in the run Summary. No commit or push to the hosting repo.
- **Plan & publish:** Build once, record the diff, and push that exact
  export if all checks pass. Selecting this mode authorizes publishing
  before you see the diff. No plan run ID is required.

You can run **Plan only** first for a preview. **Plan & publish** then creates and
validates a new export from the current `main`; it does not reuse the export
from that earlier dry run. Both modes are manual-only.

After publishing, check the hosting repo's **Pages build and deployment**
run and the live site. The publish log includes the hosting commit. A
successful push is not the same as a successful Pages deployment.

Publish checks that the source has not moved before pushing and verifies that
the hosting baseline and export match the plan created in the same run.
If either branch moves before those checks, start a new run. An already
deployed source revision is a no-op. Deploys are serialized and never
force-push. The sync copies validated site files only and does not delete
old files or overwrite unrelated hosting-only paths such as `.gitignore`,
`.gitattributes`, or `LICENSE`.

## Credentials and statistics

The existing `PAGES_REPO_TOKEN` secret in Portfolio must authenticate to
`Jaguar000212/jaguar000212.github.io` and be permitted to write its contents
for publish. Verify its scope in GitHub without sharing the token value.
The build job never receives that token, and the plan checkout does not
persist it. If existing branch protections reject the push, do not bypass
them; resolve the restriction before authorizing a publish.

**Update GitHub Stats** can still refresh the committed source JSON on its
schedule or by hand, but it no longer writes to the hosting repo. Updates
become public only on the next manual deployment. The static build uses
the stats committed to the planned source revision.

## Rollback

Revert the specific deploy commit in the hosting repo and verify the Pages
deployment for that revert. Do not reset or force-push the branch. If a
later deployment already exists, check the resulting diff before pushing a
revert; do not overwrite the later deployment accidentally.
