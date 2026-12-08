# AI Hub

> **Now on step 2 (APIs). See `STEP2.md` for setup.** Below is the step 1 guide.

## Step 1: static site and free hosting

## What's in the folder
| File | What it does |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Look and feel |
| `content.js` | **All the content.** Edit this to add trends, quiz questions, events, reads |
| `app.js` | Turns the content into the page, picks the 3 daily quiz questions, hides past events |

## Try it locally
Unzip and double-click `index.html`. It opens in your browser with no server needed.

## Host it for free on GitHub Pages (this is the hosting lesson)
1. Create a free account at github.com (use a personal email, not a club one, as this is a sandbox).
2. Click **New repository** and name it `ai-hub`. Set it to **Public** (free Pages needs public repos on a free plan).
3. Click **uploading an existing file**, drag in the four files, then **Commit changes**.
4. Go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
5. After a minute or two your site is live at `https://<your-username>.github.io/ai-hub/`.

**What you just learned:** a static host serves your files to anyone on the internet over HTTPS. There's no server code and no database, so nothing secret should ever go in these files. Because the repo is public, anyone can read every file.

## Questions to answer for yourself (write the answers down; they become your security note)
- Where are these files physically stored? (Hint: GitHub's servers. Look up which country.)
- Who can see them?
- What would happen if you accidentally put a password in `content.js`?
- How would you take the site down?

## Coming next
- **Step 2, APIs:** replace hand-written trends and events with data fetched live from feeds.
- **Step 3, database:** save quiz scores and add a leaderboard.
- **Step 4, login, MFA and roles:** admin, editor and viewer.
- **Step 5, security review.**
