# Pin the Supabase library on the old pages (14 December 2026)

**What:** the old pages (repo root and `archive/`) loaded `@supabase/supabase-js@2`, meaning "the latest 2.x", from jsDelivr, with esm.sh as a fallback. A new Supabase release reached the live site the moment it was published, without a release of ours. They now load exactly `2.117.3`, the version the new app in `web/` is built and tested on.

**Check:** `scripts/smoke_test.py` now fails if any built page or script loads the library without an exact version.

**Locked asset:** `admin-frame.js` is in the rendering lock. Its only change is the import address on line 1 (no layout or behaviour change), so its lock hash is updated to `db369ca3`.

**Not changed:** the new app (already pinned in `web/package.json`); Edge Functions `admin-create-staff-with-level` and `class-calendar` still import `@2` (that only takes effect when a function is deployed, so pin them at their next deploy).

**Gym:** all gyms. No database change.
