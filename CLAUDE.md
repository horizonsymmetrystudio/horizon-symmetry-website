# Horizon Symmetry Main Website

The agency's own site. Venture: Horizon Symmetry. Permanent project, always updatable.
Repo `FilippB-52/horizon-symmetry-website`, deploys to Vercel on push to `main`.
Venture thread: `~/Obsidian/Sessions/Horizon Symmetry - Venture Handoff.md`
Folder thread: `~/Obsidian/Sessions/Horizon Symmetry Main Website Handoff.md`

Vanilla HTML/CSS/JS. No build step. Pages at root, `css/`, `js/`, `assets/`, sources in `_source/`.

## Traps specific to this repo

**Asset folder names must be lowercase.** macOS is case-insensitive so a wrong-case folder looks
fine locally, then Vercel serves it from Linux and every image 404s. Check case before pushing any
new asset folder. This has already shipped once (`assets/Komnata`).

**Never serve this with `python -m http.server`.** It answers a `Range:` request with 200 instead of
206, and Safari refuses to play video from a server that cannot do byte ranges. Chrome tolerates it,
so headless verification passes while Filipp sees a dead frame. Use a range-capable server.

**Cache-bust stamps are already in use.** Every CSS/JS URL carries `?v=<timestamp>`. Re-stamp after
editing those files or Filipp keeps seeing the old build. Live Vercel sends
`max-age=0, must-revalidate` plus an ETag, so stale copies on production come from his browser, not
the deploy.

**`js/work.js` has three switches at the top, lines 102-104.** They are off rather than deleted:
`SNAP = false` (deck rests only on whole cards), `BLOCKS = false` (coarse pixel reveal),
`GLIDE = 0.16` (share of distance closed per frame). GLIDE is the one number to tune if the scroll
feel is wrong, lower is heavier. Turning BLOCKS on re-gates `.card__motion` behind `.is-sharp`, which
is what once hid a working video for two turns.

**`work.js` and `handoff.js` must keep agreeing.** `work.js` samples the card's `<img>`, `handoff.js`
clones that same image as the ghost that flies into the case page. So a moving card layers a
`<video>` over the still rather than replacing it, and the still is recut from the clip's first frame.
Change one, check the other.

**ffmpeg is available here.** `npm i ffmpeg-static ffprobe-static` into the scratchpad gives real
arm64 binaries in about ten seconds. No Homebrew, no sudo. An older handoff claimed video work was
blocked; it was wrong.

**Smooth wheel scrolling (29 Dec 2026) is Lenis on every public page EXCEPT the homepage:** `assets/vendor/lenis.min.js`
(v1.1.13, the Blacktower build) plus `js/smooth.js`, loaded last so GSAP pages hand it their ticker. On the homepage it
read to Filipp in Safari as "very laggy... like low FPS", worst on the Projects deck (headless engines showed no frame
drop, so his Safari is the measure), and it was taken off there the same day; do not put it back on index.html without
him trying it. Duration 1.15 s is the feel knob
(heavier 1.4, snappier 0.9); the deck's own `GLIDE` in `work.js` smooths on top of it. Touch stays native, inner
scroll boxes keep their own scrolling, a click stops the glide (so handoff.js and case.js start from a still page),
the open menu freezes the page. A new page needs both script tags, after its own scripts.

**Vercel serves every file in the repo.** `CLAUDE.md` and `SEO/` were publicly readable until
2026-09-25. `.vercelignore` now keeps them off the deploy; any new internal file or folder goes in
there in the same commit, then check it 404s on the live URL.

**Newsletter sign-ups (since 27 Dec 2026)** post from `js/event-horizon.js` and `js/newsletter.js` to
`https://apply.horizonsymmetry.com/api/subscribe` (repo `hosy-onboarding`, file `api/subscribe.js`), which saves one
row per address in the Notion table "Event Horizon Subscribers" on the HORIZON SYMMETRY page, next to L E A D S.
It sends no email. Unsubscribing = deleting the row (the privacy page promises it). Sending the Sunday issue to the
list is not built yet; when it is, it first emails each new address a confirm link (anyone can type anyone's
address into the form) and sends only to confirmed rows, and every issue carries an unsubscribe link (LSSI, and the
privacy page says so). The endpoint answers the same for new and existing addresses, so nobody can check who subscribes.

## Client space (post-purchase portal, replaces the Notion client page)

Built 2026-09-26, login added 2026-09-28, private files and account emails 2026-09-29.
**Connected to Supabase on 2026-10-03** (project `hs-client-space`, West EU / Paris, free plan,
owned by the studio Gmail) and open on the live site. **Until Resend SMTP is set up, Supabase only
emails the studio**, so a client can't confirm a signup or reset a password themselves: create
their account in Authentication > Users > Add user, with auto confirm on. The branded email
templates also wait for SMTP (Supabase won't let you edit them before it). Call it "the client space", never "the Crude workspace": Crude is only the example
client. Connection steps, SQL and everyday tasks: `portal-setup/README.md`.

- **Entry:** `/portal/login` (also `signup`, `forgot`, `reset`, `confirm`), then `/portal/space`.
  `/portal` and the old `/portal/crude` redirect to the space. `js/portal-gate.js` decides whose
  space opens (one project: straight in; team: the list; none linked: "Your account is ready"),
  then starts `js/portal.js` with `window.HS_CLIENT` (the record) and `window.HS_VIEWER` (who).
- **`js/portal-auth.js` is the only file that knows about Supabase.** Three modes: `live` (config
  filled in), `test` (not connected AND on localhost: pretend accounts `client@test.hs` /
  `team@test.hs`, password `test1234`, records from `portal/data/*.js`), `off` (not connected on the
  real site: nobody gets in). supabase-js is pinned with an SRI hash; re-hash if the version changes.
- **Access is the database's job** (`portal-setup/supabase.sql`): a client reads the row whose
  `emails` holds their CONFIRMED email and may write only `state`. Team reads all, writes none, and
  `?preview` only works for the team. **Files** sit in the private bucket `client-files/<id>/`;
  in live mode `signFiles()` in `portal-auth.js` swaps every `files/<id>/...` in the record for a
  12-hour signed link, and a file not in the bucket comes back empty, never the public path.
- **Checks live in `portal-setup/tests/`** (`npm test`, needs the 5173 server): 28 database
  checks + 3 sabotage runs, 19 browser checks + 4 sabotage runs, live mode against a fake
  Supabase answered by the test. Run both after touching `supabase.sql` or `portal-auth.js`.
- **The GitHub repo is PUBLIC.** `portal/data/`, `portal/files/` and `portal-setup/example-client-*.sql`
  hold a real client's payments and files, so they are in `.gitignore` as well as `.vercelignore`
  and exist only on this Mac and in Supabase. Tracked files like this one are public on GitHub
  even though `.vercelignore` keeps them off the site.
- It is an app, not a page: the sidebar is the navigation and the main area shows ONE view at a
  time (`#home`, `#timeline`, `#questionnaire`, `#directions`, `#files`, `#payments`, `#calls`,
  `#messages`). Filipp rejected the first version (one long scroll, 26 Sep) as messy: keep it to
  one view, and hide what is not relevant yet (Directions only appears once it opens).
- No client logo anywhere: the client may have ordered the logo. Their name is set in type.
- `?preview` adds a stage switcher to the bottom of the sidebar that moves "today" through the
  project (Just paid, Direction review, Mid-production, Delivered, Complete). Status, progress and
  what is ready are all derived from dates in the record, which is how the real thing will behave.
- Messages and bookings still go by mailto / Cal.com: those spots are commented `BACKEND:` in
  `js/portal.js`. Questionnaire answers and the direction pick now save to the client's row.
- **Two kinds of client since 17 Nov 2026.** A branding job (`portal/data/crude.js`: logo
  directions, kickoff call, bank transfer) and a website build (the made-up `demo.js`, and
  any real client copied from it: no `review`, no kickoff, `payments.how` instead of `bank`, "Invoice sent" from
  `invoicedOn`). `portal.js` reads which from the record: every `C.review` use is guarded.
  `web.test.mjs` walks the website kind; run it after touching `portal.js`.
- **The team lets people in from the client list** (17 Nov 2026): "Waiting to be connected" in
  `portal-gate.js`, backed by `waiting_accounts`, `connect_account`, `create_space`,
  `confirm_account` and `remove_account` in `supabase.sql` (team only; `remove_account` refuses
  anyone connected to a space; checks and sabotage runs in `db.test.mjs`). New spaces are built
  in the browser by `js/portal-templates.js`. `studio.test.mjs` walks it.
- **The team shares files and links from a client's Files view, and both sides comment**
  (27 Nov 2026). `client_items` and `client_comments` in `supabase.sql`, storage uploads under
  `client-files/<id>/shared/` (team only); `HSAuth.shared/share/unshare/comment/uncomment/activity`
  in `portal-auth.js` (live, test and off); `renderShareForm`, `renderShared`, `renderItem` in
  `portal.js`; the "New comment" line in the client list in `portal-gate.js`. Missing tables
  answer `{ missing: true }`, never an error. Since 27 Nov evening comments are one thread per
  heading (`client_comments.section`, `renderTalk`), not per item; `supabase.sql` moves old ones.
  `shared.test.mjs` walks it both sides.
- **A new client is never left on a dead screen** (18 Nov 2026). "Check your email" keeps trying
  to log in with the password just typed (in memory only) every 15 s and when the tab regains
  focus, and has a Log in button; a refresh keeps that screen (sessionStorage `hs:signup:sent`,
  cleared on any other login page). "Your account is ready" re-checks every 15 s and opens the
  project by itself. `flow.test.mjs` walks it.
- **The free database PAUSED for a month (about 13 Oct to 17 Nov 2026) and nobody noticed.**
  Before telling anyone the client space works, `curl` `rpc/ping`. The keep-awake job now runs
  four times a day and `ping()` reads a real table.
- Account emails (confirm, reset, invite) are in `portal-setup/email-templates/`, generated by
  `build.mjs` in the auto-reply's design. The mark is linked from `assets/logo-mark.png` on the
  live site: moving or renaming that file breaks it in every email already sent.
- `vercel.json` sends `noindex` + `no-store` for `/portal/*`. Deliberately NOT in robots.txt,
  which would advertise the path.

## Known open items
- **Testimonials (29 Dec 2026) wait on real client words.** The section (`#testimonials`, between the projects and the
  team) and the hero's star line are built: `css/words.css`, `js/words.js`, five `<figure class="word" data-sample>`
  placeholders in `index.html`. A `data-sample` figure renders only on 127.0.0.1/localhost and is removed everywhere
  else; with no real figure left, the section and the hero line stay hidden (checked under a non-local hostname). To add
  one: replace the text, name and role, set `data-rating` to what the client gave, delete `data-sample`. The hero
  score (bottom right, level with the button, hidden on phones) is the average of the real ratings, never typed by
  hand, and no count is ever shown (his call: five reads as few). **Layout (29 Dec 2026, from his reference of a sofa
  product shot):** title "What our clients say" and the score on the margin, one full-width picture, the cards running
  right to left over its foot (`words.js` copies the cards once, centres one, and moves the track one transform a frame
  at 42 px/s; it leaves the row still when the real quotes do not fill it). Not a CSS animation: Safari snapped a paused
  one back, so the hovered card jumped (his report, 29 Dec 2026). Hover eases the row to a stop (about 2 px of drift)
  and brings the card forward (1.03), brighter; a finger holds it on a phone; Reduce motion makes it a row scrolled by
  hand. The cards are clear glass like the projects lens (backdrop blur, a hairline rim bright at the top left), and
  every star is a gold to violet gradient (a masked shape, so copies carry no SVG ids). No "sample" label shows on
  the page: he knows. The picture is the HS star as four
  obsidian pieces with violet light through the gap (his Gemini image, upscaled 4x with Real-ESRGAN:
  `assets/words/object-{1600,3000}.jpg`, sources in `_source/Testimonials picture (29 Dec 2026)/`). Impeccable flags the auto-scroll; it stays because he asked for it. No reviews exist on Contra,
  Fiverr or anywhere on file.
- **The team page is held back (28 Dec 2026)** until its portraits stop reading as AI. `team.html`, `css/team.css`,
  `js/team.js` and `assets/team/` are deliberately left uncommitted, so they never deploy. To ship it: commit those,
  add `<a href="team.html">Team</a>` back to the top nav and `<li><a href="team.html"><span>Team</span></a></li>` to
  the menu on every page (`../team.html` under `newsletter/` and `event-horizon/`), the footer link in `index.html`,
  the about section button in `index.html` ("Meet the team", now "Get in touch" to #contact), and the `/team` sitemap entry.
- `alley.html` and `neirion.html` exist in the repo, unlinked from the deck. Restoring them is markup.
- KOMNATA slots 08 and 13 need real assets, slot 01 is marked "video" and none exists.

## Working here
Push each finished change to `main` immediately, then verify the live URL. Not done until it is live.
