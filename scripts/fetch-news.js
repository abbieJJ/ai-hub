// ============================================================
// fetch-news.js: runs on GitHub's servers every morning (see
// .github/workflows/deploy.yml). It calls several news feeds,
// keeps the AI stories, and saves them to data/news.json, which
// the website then loads.
//
// Why here and not in the browser? Most news sites don't allow
// browsers on OTHER websites to read their feeds (a browser rule
// called CORS). Servers aren't bound by that rule.
// ============================================================

const fs = require("fs");
const path = require("path");

// The "APIs" we call. RSS feeds are a simple, very common kind of API.
const FEEDS = [
  { name: "The Guardian", url: "https://www.theguardian.com/technology/artificialintelligenceai/rss", filter: false },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", filter: false },
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", filter: true }, // general tech, so filter for AI
];

const AI_WORDS = /\b(AI|A\.I\.|artificial intelligence|chatbots?|ChatGPT|OpenAI|Anthropic|Claude|Gemini|Copilot|machine learning|LLMs?|deepfakes?|generative)\b/i;
const MAX_ITEMS = 12;
const MAX_AGE_DAYS = 14;
const OUT_FILE = path.join(__dirname, "..", "data", "news.json");

// ---- tiny helpers to read RSS/Atom XML without extra libraries ----
function decode(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "") // strip any HTML tags
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/<\/?[a-z][^>]*>/gi, "") // strip tags that were hidden as &lt;b&gt;
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
}

function parseFeed(xml, sourceName) {
  const items = [];
  // RSS uses <item>, Atom uses <entry>
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    const title = tag(b, "title");
    let link = tag(b, "link");
    if (!link) {
      const href = b.match(/<link[^>]*href="([^"]+)"/i); // Atom style
      link = href ? href[1] : "";
    }
    const dateText = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
    const date = new Date(dateText);
    if (!title || !/^https?:\/\//i.test(link) || isNaN(date)) continue;
    items.push({ title, link, source: sourceName, date: date.toISOString() });
  }
  return items;
}

async function getFeed(feed) {
  const res = await fetch(feed.url, {
    headers: { "User-Agent": "AI-Hub-learning-project (GitHub Actions)" },
    signal: AbortSignal.timeout(15000), // don't wait forever
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`); // e.g. 404 not found, 429 too many requests
  const items = parseFeed(await res.text(), feed.name);
  return feed.filter ? items.filter((i) => AI_WORDS.test(i.title)) : items;
}

async function main() {
  const sources = [];
  let all = [];
  for (const feed of FEEDS) {
    try {
      const items = await getFeed(feed);
      sources.push({ name: feed.name, ok: true, count: items.length });
      all = all.concat(items);
      console.log(`✓ ${feed.name}: ${items.length} items`);
    } catch (err) {
      // One broken feed shouldn't break the whole site
      sources.push({ name: feed.name, ok: false, error: String(err.message || err) });
      console.log(`✗ ${feed.name}: ${err.message || err}`);
    }
  }

  if (all.length === 0) {
    console.log("No feeds worked. Keeping the previous news.json.");
    process.exitCode = 1;
    return;
  }

  const cutoff = Date.now() - MAX_AGE_DAYS * 86400000;
  const seen = new Set();
  const items = all
    .filter((i) => Date.parse(i.date) >= cutoff)
    .filter((i) => (seen.has(i.link) ? false : seen.add(i.link)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_ITEMS);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), sources, items }, null, 2));
  console.log(`Saved ${items.length} items to data/news.json`);
}

// Exported so it can be tested; runs when called directly
module.exports = { parseFeed };
if (require.main === module) main();
