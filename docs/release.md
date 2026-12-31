# Release, rollback and recovery

## Release
1. Work on a branch and open a pull request. The **Check** workflow must pass. It has read access only.
2. Read the change. For lessons, use the review list in `docs/weekly-editor.md`.
3. Merge to `main`. **Deploy** runs every check again, builds the site and publishes `dist/` only. Only its last job can write to Pages.
4. Open the site in a private window. Check the start page, one lesson with film, the icons and a direct refresh.

Players see "A new version is ready" on their next visit and choose when to update. A lesson in progress is kept.

## Go back to an earlier version
1. On GitHub, open **Actions → Deploy**, find the last good run and copy its full commit ID.
2. Press **Run workflow**, leave the branch as `main`, paste the ID and run it. The workflow accepts only commits that are on `main`.
3. Check the site. Then revert the bad change on `main` with a pull request, or the next merge will publish it again.

## First setup
1. In the repository, open **Settings → Pages → Build and deployment** and choose **GitHub Actions**.
2. The Supabase address and publishable key are in `.github/workflows/deploy.yml`. Both are visible in the public site by design. To use another project, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables → Actions → Variables**, which take priority. Never add the service-role key.
3. Run **Deploy** again after changing either one. To turn sign-in and groups off, delete both lines from `deploy.yml` and push.

## Turn on sync and private groups
Follow `docs/database.md` to create the tables. In Supabase, open **Authentication → URL Configuration**. Set the Site URL to the exact site address, ending in `/diamond-iq/`, and add the same address and `http://localhost:5173/diamond-iq/` as redirect URLs. Turn on Google under **Authentication → Providers** and type its client ID and secret there, never in this repository.
Before inviting anyone, test on the real project with two made-up players and one outsider: join, sharing on and off, a used invite, removal, and deletion.

## When something breaks
| Problem | What to do |
| --- | --- |
| The deploy failed | The last good site stays up. Open the failed run, fix the cause and merge again |
| A phone shows an old version | Close every Diamond IQ window and open it again. Progress is not affected |
| Supabase paused the free project | Open its dashboard and press Restore. Players keep studying on their device, and changes sync later |
| Sign-in ends or expires | Sign in again. Progress stays on the device |
| A library video disappears | The lesson shows a written description, and assessments swap the question. Replace the clip in a normal change |
| A browser cleared its data | Import a backup from Settings, or sign in if sync was on |
