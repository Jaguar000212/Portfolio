# Deploy the portfolio

`Portfolio/main` is the source. The hosting repo,
`Jaguar000212/jaguar000212.github.io`, continues to publish from `main` at
its root. This workflow does not change Pages settings or the public URL.

## First run and normal use

1. In **Portfolio → Actions → Deploy Portfolio → Run workflow**, select
   `main` and **plan**. This builds with the Bun lockfile, validates the
   static export, and compares it with the hosting checkout. A plan never
   commits or pushes to the hosting repo.
2. Open the successful plan's Summary and review the proposed file changes.
   Copy the numeric run ID at the end of the run URL.
3. When you are ready to publish, run **Deploy Portfolio** again on `main`,
   select **publish**, and enter the plan run ID. Publish reuses the exact
   reviewed export; it does not rebuild. Plans expire after three days.
4. Check the hosting repo's **Pages build and deployment** run and the live
   site. The publish log includes the hosting commit. A successful push
   is not the same as a successful Pages deployment.

If `Portfolio/main` or the hosting branch moved after the plan, create a new
plan. An already deployed source revision is a no-op. Deploys are serialized
and never force-push. The sync copies validated site files only and does not
delete old files or overwrite unrelated hosting-only paths such as
`.gitignore`, `.gitattributes`, or `LICENSE`. Stale output is intentionally
left in place for this first version.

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
