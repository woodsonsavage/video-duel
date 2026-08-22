# 📼 Video Duel

A tiny family game: pick your favorite of two music videos, over and over,
and an Elo rating system (the same math chess uses) quietly builds an
all-time ranked list of everyone's favorites. It also tracks where your
rankings *disagree* the most — that's usually where the best conversations
happen.

Currently set up for three players — **W**, **R**, and **M** — but the
whole app is built to support any number of people; see "Adding or
renaming players" below.

- **Duel screen**: two random videos, pick a winner, add an optional note. Takes 30 seconds, or keep going for an hour.
- **Leaderboard**: a combined ranking, plus each person's own individual ranking, side by side.
- **"Videos You See Totally Differently"**: the biggest ranking gaps between any two of you.
- **Recent Activity feed**: a running log of who picked what, and why.
- **Library**: every video in the pool, sorted by artist with a search box — check here before adding something, so the same song doesn't get added twice.
- **＋ Add a video**: paste any YouTube link, anytime, from anyone.

It's a static site (plain HTML/CSS/JS) meant for GitHub Pages, with a free
Firebase database so your votes sync between your phones/laptops instantly.

---

## Setup (about 10 minutes, one time)

### 1. Create a free Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and sign in with any Google account.
2. Click **Add project**, give it any name (e.g. "video-duel"), and finish the wizard. You can disable Google Analytics — not needed.
3. Once the project opens, click the **`</>`** (web) icon to register a new web app. Name it anything, and you don't need Firebase Hosting.
4. Firebase will show you a `firebaseConfig` object that looks like this:

   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "video-duel-xxxxx.firebaseapp.com",
     projectId: "video-duel-xxxxx",
     storageBucket: "video-duel-xxxxx.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef",
   };
   ```

   Copy those values into `js/firebase-config.js` in this project (replace the `PASTE-YOUR-...` placeholders).

### 2. Turn on Firestore (the database)

1. In the left sidebar of the Firebase console, click **Build → Firestore Database**.
2. Click **Create database**. Choose **Start in production mode**. Pick any region close to you.
3. Once it's created, click the **Rules** tab and replace the contents with what's in `firestore.rules` in this project. Click **Publish**.

That's it for Firebase — no billing info required, and at just-the-two-of-you usage you'll never come close to the free tier limits.

### 3. Personalize (optional)

- The three of you show up in the app as **W**, **R**, and **M**. To change those labels or emoji, open `js/firebase-config.js` and edit the `PEOPLE` object.
- Open `js/seed-videos.js` to add, remove, or swap out any of the starter videos before your first launch (74 of them as of the last update — the original 24 plus a batch of grunge/Weezer/Green Day/Cake/Radiohead/alt-radio classics). Once you've launched, use the **＋ Add a video** button in the app instead — editing this file after launch won't do anything, since seeding only happens once, the first time the database is empty.

#### Adding or renaming players

`js/firebase-config.js` has a `PEOPLE` object — each entry is one player:

```js
const PEOPLE = {
  dad: { key: "dad", label: "W", emoji: "🎸" },
  daughter: { key: "daughter", label: "R", emoji: "🎤" },
  mom: { key: "mom", label: "M", emoji: "🎧" },
};
```

To rename someone, just change their `label` (and `emoji` if you want). To
add another player, add another entry the same shape — pick any short
internal key (the part before the colon), it never shows on screen. Every
new video automatically gets an Elo track for everyone currently in
`PEOPLE`; older videos pick up a new person's track the first time that
person duels (nothing to migrate by hand).

### 4. Put it on GitHub Pages

1. Create a new **public** repo on GitHub (private repos can't use free GitHub Pages on personal accounts).
2. Push this whole folder to it:

   ```bash
   cd music-video-duel
   git init
   git add .
   git commit -m "Video Duel v1"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```

3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main / (root)**. Save.
4. After a minute, your site is live at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

Send that link to your daughter's phone and you're both good to go. Nothing here is sensitive — the Firebase API key is meant to be public (Firestore's security comes from the rules file, not from hiding the key) — so it's fine that this repo is public.

---

## How to actually use it

- First visit on any device: pick **W**, **R**, or **M**. That choice is remembered on that device (localStorage), so you won't be asked again unless you tap your name badge in the header to switch.
- Duel a few, or duel a lot — there's no session limit or "daily cap." Small doses and long binges both work.
- The **note field** on the duel screen is optional but is the whole point of the "conversations" goal — a one-line "this one's the weirdest video ever made" shows up for the other person to read on the Leaderboard's Activity feed.
- Check the **"Videos You See Totally Differently"** section after you've both done a decent number of duels (it needs at least 2 duels per video per person before it'll surface a gap) — that's designed to be your argument-starter list.

## Ideas for later (not built yet, but easy to add if you want them)

- **Tier List mode** — drag-and-drop S/A/B/C/D/F tiers as a second way to sort, alongside the duels.
- **Superlative tags** — "Best Dance," "Weirdest Outfit," "Most Iconic Intro" as a lightweight awards-show layer.
- **Weekly "pack"** — surface 3 unranked videos every Monday to nudge a check-in.
- **Simple PIN gate** — if you ever want to keep the link from being guessable by randoms, add a shared password check before the app loads.

Just ask if you'd like help building any of these in — the data model already has room for all of them.
