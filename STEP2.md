# Step 2: APIs

## What's new
| Section | How it gets its data | API lesson |
|---|---|---|
| **Latest AI headlines** | A GitHub "robot" (Action) calls 3 news feeds every morning and saves the results to `data/news.json` | Calling APIs from a **server, on a schedule** |
| **Community buzz** | Your page calls the Hacker News API **live** every time someone opens it | Calling an API **from the browser** |
| **Editor's picks** | Still hand-written in `content.js` | Not everything needs automating |

New files:
- `scripts/fetch-news.js`: the code the robot runs to call the feeds
- `.github/workflows/deploy.yml`: the robot's instructions: when to run and what to do
- `data/news.json`: where the headlines get saved (empty until the first run)

---

## Set it up (about 15 minutes)

### 1. Upload the new files
1. Open your `ai-hub` repository on GitHub, then **Add file → Upload files**.
2. Unzip `ai-hub-step2.zip`. Open the `ai-hub-step2` folder, select **everything inside it** (including the `.github`, `data` and `scripts` folders) and drag it onto the upload page.
3. Click **Commit changes**. Files with the same name get replaced.
4. Check that the repo now shows `.github`, `data` and `scripts` folders.

**If `.github` didn't upload** (it sometimes gets skipped):
- Click **Add file → Create new file** and type the name exactly as `.github/workflows/deploy.yml`. The slashes create the folders.
- Open `deploy.yml` from the zip in Notepad, copy everything, paste it in, then **Commit changes**.

### 2. Change how the site is published
In step 1, GitHub published your files exactly as they were. Now the robot builds the site first (fetching the news), then publishes it.

**Settings → Pages → Build and deployment → Source:** change it to **GitHub Actions**.

### 3. Run it for the first time
1. Go to the **Actions** tab. If asked, click to enable workflows.
2. Click **Build and deploy AI Hub** on the left, then **Run workflow → Run workflow**.
3. Wait 1–2 minutes for a green tick, then open your site. The headlines should be there.

Click into the run and expand **"Fetch latest AI news"** to see the robot's log. It shows each feed as ✓ or ✗ with a count. **This log is your best debugging tool.**

From now on it runs by itself every morning, and also every time you change a file.

---

## The concepts (read once, then answer the questions below)

**API.** A way for one program to ask another for data, using an agreed format. Your browser asks *"give me AI stories from this week"*, and Hacker News replies with data.

**Request and response.** Every API call is a request (a web address, often with options added, like `?query=AI&hitsPerPage=20`) and a response. The response has two parts:
- a **status code**: `200` means OK, `404` means not found, `429` means you're calling too often, `500` means their server broke
- the **data**: usually **JSON**, a text format of labels and values. Open `data/news.json` to see one.

**Why two different approaches?** Most news sites don't let *browsers on other websites* read their data. This browser rule is called **CORS**. Hacker News's API allows it; the Guardian and BBC feeds don't. A server (the robot) isn't bound by that rule. That's why headlines are fetched on GitHub's servers and the buzz section is fetched in the browser.

**Live versus scheduled.**
- Live: always fresh, but slower, and it breaks if the other API is down at that moment.
- Scheduled: fast and reliable, but up to a day old.

Real systems pick per use case. For daily news, scheduled is plenty.

**Rate limits.** APIs cap how often you can call them. With live calls, *every visitor* is a call. With scheduled calls, it's one call a day however many people visit. That's another reason to schedule.

**API keys and secrets.** None of these APIs need a key. Many do (most paid ones, and AI models). A key is a password, so it must **never** go in `content.js` or `app.js` (step 1, question 3). It would go in **Settings → Secrets and variables → Actions**, and only the robot could read it.

**Untrusted data.** Anything from an API could be wrong or malicious. The site *escapes* text, so code hidden in a headline displays as plain text. It also blocks any link that isn't a normal `https://` web address. I tested it with a fake headline containing a script, and it showed up harmlessly.

**Failure handling.** One feed failing doesn't stop the others. If every feed fails, the robot keeps yesterday's headlines instead of wiping them. The page shows "Unavailable" rather than breaking.

**Least privilege.** Look at the `permissions:` section in `deploy.yml`. The robot can read your code and publish the site, *nothing else*. It can't delete the repo or change settings.

---

## Questions for your security note
1. Which outside services does your site now depend on? What happens to the site if each one goes down?
2. When someone opens your page, what does the Hacker News API learn about them? (Hint: what does every web request reveal?)
3. If a feed started sending fake or offensive headlines, how would you notice, and how would you stop it quickly?
4. Where would you put an API key if you added one, and who could see it?

## Things to try (that's how you learn this)
- Add a feed: find the RSS feed address of an AI news site you like (search the site name plus "RSS"). Copy a line in `FEEDS` in `scripts/fetch-news.js` and swap in the new name and address. Commit, then check the robot's log.
- Break one on purpose: change a feed address to nonsense, run the workflow, and read the ✗ in the log. Then fix it.
- Paste the Hacker News API address into your browser to see raw JSON:
  `https://hn.algolia.com/api/v1/search?query=AI&tags=story`
- Change `MAX_ITEMS` from 12 to 6 and see the difference.

## Opening it on your computer
When you double-click `index.html` on your computer, the headlines show "Unavailable". Browsers block pages opened as files from reading other files, which is another security rule. Everything works once the site is online.
