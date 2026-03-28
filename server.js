const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const root = __dirname;
const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || "0.0.0.0";

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const NEWS_FEEDS = {
  week: [
    "https://news.google.com/rss/search?q=fashion+trends+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=bollywood+fashion+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=hollywood+red+carpet+fashion+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=kollywood+fashion+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=tollywood+fashion+when:7d&hl=en-IN&gl=IN&ceid=IN:en"
  ],
  month: [
    "https://news.google.com/rss/search?q=fashion+trends+when:30d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=bollywood+style+when:30d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=hollywood+fashion+when:30d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=kollywood+style+when:30d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=tollywood+style+when:30d&hl=en-IN&gl=IN&ceid=IN:en"
  ],
  trends: [
    "https://news.google.com/rss/search?q=2026+fashion+trends&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=2026+bollywood+fashion+trends&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=2026+hollywood+fashion+trends&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=2026+kollywood+fashion+trends&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=2026+tollywood+fashion+trends&hl=en-IN&gl=IN&ceid=IN:en"
  ]
};

const NEWS_FALLBACK_IMAGES = {
  week: [
    "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=1200&q=80"
  ],
  month: [
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80"
  ],
  trends: [
    "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80"
  ]
};

const PRODUCT_CACHE_TTL = 10 * 60 * 1000;
const productResultCache = new Map();

const LIVE_PRODUCT_PROVIDERS = [
  {
    site: "Myntra",
    buildUrl: (query) => `https://www.myntra.com/search?q=${encodeURIComponent(query)}`
  },
  {
    site: "Ajio",
    buildUrl: (query) => `https://www.ajio.com/search/?text=${encodeURIComponent(query)}`
  },
  {
    site: "Amazon",
    buildUrl: (query) => `https://www.amazon.in/s?k=${encodeURIComponent(query)}`
  },
  {
    site: "Nykaa Fashion",
    buildUrl: (query) => `https://www.nykaafashion.com/search/result/?q=${encodeURIComponent(query)}`
  }
];

const productPool = [
  { name: "Cobalt One-Shoulder Party Dress", site: "Myntra", gender: "women", type: "Dresses", priceValue: 2899, emoji: "👗", tags: ["Party", "Bold", "Night"], styles: ["bold", "glam"], occasions: ["party", "fest", "date"], why: "Sharp asymmetry and saturated color make it ideal for high-energy evening events.", url: "https://www.myntra.com/search?q=cobalt%20one%20shoulder%20party%20dress" },
  { name: "Emerald Satin Slip Dress", site: "Ajio", gender: "women", type: "Dresses", priceValue: 3199, emoji: "👗", tags: ["Elegant", "Satin", "Dinner"], styles: ["classic", "glam"], occasions: ["party", "date", "dinner"], why: "Satin keeps the look polished while still feeling youthful and event-ready.", url: "https://www.ajio.com/search/?text=emerald%20satin%20slip%20dress" },
  { name: "Crystal Embellished Evening Gown", site: "Nykaa Fashion", gender: "women", type: "Dresses", priceValue: 11999, emoji: "👗", tags: ["Luxury", "Evening", "Glam"], styles: ["glam", "bold"], occasions: ["party", "wedding"], why: "A premium evening pick for users searching in the 10k-plus range.", url: "https://www.nykaafashion.com/search/result/?q=embellished%20evening%20gown" },
  { name: "Designer Sequin Reception Dress", site: "Myntra", gender: "women", type: "Dresses", priceValue: 8499, emoji: "👗", tags: ["Reception", "Sequin", "Statement"], styles: ["bold", "glam"], occasions: ["party", "wedding"], why: "Adds a true mid-luxury option so higher budgets return stronger special-occasion results.", url: "https://www.myntra.com/search?q=designer%20sequin%20dress%20women" },
  { name: "Rose Embroidered Anarkali", site: "Nykaa Fashion", gender: "women", type: "Sarees & Ethnic", priceValue: 4599, emoji: "🥻", tags: ["Wedding", "Festive", "Elegant"], styles: ["romantic", "classic"], occasions: ["wedding", "festive"], why: "Elegant embellishment works beautifully for receptions and family celebrations.", url: "https://www.nykaafashion.com/search/result/?q=embroidered%20anarkali" },
  { name: "Handworked Wedding Saree", site: "Myntra", gender: "women", type: "Sarees & Ethnic", priceValue: 13499, emoji: "🥻", tags: ["Wedding", "Premium", "Festive"], styles: ["classic", "glam"], occasions: ["wedding", "festive"], why: "A higher-end ethnic option so premium wedding budgets have meaningful matches.", url: "https://www.myntra.com/search?q=handworked%20wedding%20saree" },
  { name: "Ivory Printed Kurta Set", site: "Amazon", gender: "women", type: "Kurtas & Suits", priceValue: 2299, emoji: "👘", tags: ["Ethnic", "Comfort", "Polished"], styles: ["classic", "minimal"], occasions: ["casual", "office", "festive"], why: "It balances comfort and polish, which makes it flexible for long wear.", url: "https://www.amazon.in/s?k=ivory+printed+kurta+set+women" },
  { name: "Premium Festive Sharara Set", site: "Nykaa Fashion", gender: "women", type: "Kurtas & Suits", priceValue: 6999, emoji: "👘", tags: ["Festive", "Premium", "Set"], styles: ["classic", "romantic"], occasions: ["wedding", "festive"], why: "Creates a genuine upper-midrange option for festive suit searches.", url: "https://www.nykaafashion.com/search/result/?q=festive%20sharara%20set" },
  { name: "Black Mesh Overlay Bodycon", site: "Myntra", gender: "women", type: "Dresses", priceValue: 3499, emoji: "👗", tags: ["Party", "Edgy", "Mesh"], styles: ["bold", "glam"], occasions: ["party", "fest"], why: "The layered mesh detail gives the outfit a trend-led party attitude.", url: "https://www.myntra.com/search?q=black%20mesh%20overlay%20bodycon%20dress" },
  { name: "Fuchsia Cape Midi Dress", site: "Ajio", gender: "women", type: "Dresses", priceValue: 3999, emoji: "👗", tags: ["Statement", "Cape", "Party"], styles: ["bold", "glam"], occasions: ["party", "wedding"], why: "The cape shape adds instant drama without needing much styling.", url: "https://www.ajio.com/search/?text=fuchsia%20cape%20midi%20dress" },
  { name: "Corporate Pleated Shirt Dress", site: "Marks & Spencer", gender: "women", type: "Dresses", priceValue: 5499, emoji: "👗", tags: ["Office", "Polished", "Interview"], styles: ["classic", "minimal"], occasions: ["office", "interview"], why: "Structured lines and clean fabric make it a strong professional option.", url: "https://www.marksandspencer.in/search?q=pleated%20shirt%20dress" },
  { name: "Tropical Resort Maxi Dress", site: "Nykaa Fashion", gender: "women", type: "Dresses", priceValue: 3799, emoji: "👗", tags: ["Vacation", "Relaxed", "Resort"], styles: ["boho", "romantic"], occasions: ["vacation", "beach"], why: "Flowy fabric and bright print suit warm destinations and outdoor plans.", url: "https://www.nykaafashion.com/search/result/?q=resort%20maxi%20dress" },
  { name: "Metallic Strappy Heels", site: "Myntra", gender: "women", type: "Footwear", priceValue: 1999, emoji: "🥿", tags: ["Footwear", "Party", "Metallic"], styles: ["glam", "classic"], occasions: ["party", "wedding", "date"], why: "A simple metallic heel lifts most night outfits without overpowering them.", url: "https://www.myntra.com/search?q=metallic%20strappy%20heels" },
  { name: "Premium Crystal Stiletto Heels", site: "Nykaa Fashion", gender: "women", type: "Footwear", priceValue: 10499, emoji: "👠", tags: ["Luxury", "Heels", "Occasion"], styles: ["glam"], occasions: ["party", "wedding"], why: "Makes high-budget footwear searches actually return premium options.", url: "https://www.nykaafashion.com/search/result/?q=crystal%20stiletto%20heels" },
  { name: "Tailored Wide-Leg Trousers", site: "H&M", gender: "women", type: "Trousers & Jeans", priceValue: 2499, emoji: "👖", tags: ["Office", "Minimal", "Smart"], styles: ["minimal", "classic"], occasions: ["office", "casual"], why: "A polished trouser that works for office outfits and clean everyday styling.", url: "https://www2.hm.com/en_in/search-results.html?q=wide%20leg%20trousers%20women" },
  { name: "Satin Wrap Evening Saree", site: "Myntra", gender: "women", type: "Sarees & Ethnic", priceValue: 3899, emoji: "🥻", tags: ["Evening", "Festive", "Wedding"], styles: ["glam", "classic"], occasions: ["wedding", "party"], why: "A lighter festive saree option when the user wants tradition with a modern evening finish.", url: "https://www.myntra.com/search?q=satin%20wrap%20saree%20women" },
  { name: "Slim Fit Formal Shirt", site: "Ajio", gender: "men", type: "Formal Shirts", priceValue: 1799, emoji: "👔", tags: ["Office", "Formal", "Interview"], styles: ["classic", "minimal"], occasions: ["office", "interview"], why: "Clean tailoring makes it reliable for interviews and office meetings.", url: "https://www.ajio.com/search/?text=slim%20fit%20formal%20shirt%20men" },
  { name: "Italian Tailored Formal Blazer", site: "Marks & Spencer", gender: "men", type: "Jackets", priceValue: 12999, emoji: "🧥", tags: ["Premium", "Formal", "Blazer"], styles: ["classic"], occasions: ["office", "wedding"], why: "Adds a genuine premium menswear option for higher-budget jacket searches.", url: "https://www.marksandspencer.in/search?q=formal%20blazer%20men" },
  { name: "Textured Casual Tee", site: "Myntra", gender: "men", type: "Casual T-Shirts", priceValue: 999, emoji: "👕", tags: ["Casual", "Easy", "Daily"], styles: ["minimal"], occasions: ["casual", "vacation"], why: "A low-effort staple for day-to-day dressing.", url: "https://www.myntra.com/search?q=textured%20casual%20tee%20men" },
  { name: "Festive Embroidered Kurta", site: "Amazon", gender: "men", type: "Kurtas", priceValue: 2599, emoji: "🥷", tags: ["Festive", "Ethnic", "Wedding"], styles: ["classic"], occasions: ["wedding", "festive"], why: "The rich tone works well for wedding-season dressing.", url: "https://www.amazon.in/s?k=embroidered+kurta+men" },
  { name: "Premium Wedding Sherwani", site: "Manyavar", gender: "men", type: "Kurtas", priceValue: 15999, emoji: "🥷", tags: ["Wedding", "Premium", "Sherwani"], styles: ["classic"], occasions: ["wedding", "festive"], why: "Provides a real 10k-plus weddingwear option for men.", url: "https://www.manyavar.com/en-in/search?q=sherwani" },
  { name: "Charcoal Pleated Trousers", site: "Myntra", gender: "men", type: "Trousers", priceValue: 2199, emoji: "👖", tags: ["Formal", "Office", "Work"], styles: ["classic", "minimal"], occasions: ["office", "interview"], why: "A reliable bottomwear option that completes shirt-based office recommendations.", url: "https://www.myntra.com/search?q=charcoal%20pleated%20trousers%20men" },
  { name: "Lightweight Bomber Jacket", site: "Ajio", gender: "men", type: "Jackets", priceValue: 2999, emoji: "🧥", tags: ["Layer", "Casual", "Street"], styles: ["minimal", "bold"], occasions: ["casual", "vacation"], why: "Adds useful outerwear coverage for men instead of leaving the jackets category empty.", url: "https://www.ajio.com/search/?text=lightweight%20bomber%20jacket%20men" },
  { name: "Leather Derby Shoes", site: "Amazon", gender: "men", type: "Footwear", priceValue: 2799, emoji: "👞", tags: ["Formal", "Office", "Shoes"], styles: ["classic"], occasions: ["office", "wedding", "interview"], why: "A polished shoe option for formal men’s recommendations.", url: "https://www.amazon.in/s?k=leather+derby+shoes+men" },
  { name: "Luxury Leather Oxford Shoes", site: "Myntra", gender: "men", type: "Footwear", priceValue: 8999, emoji: "👞", tags: ["Luxury", "Formal", "Shoes"], styles: ["classic"], occasions: ["office", "wedding"], why: "Adds an upper-range formal footwear option for users with larger budgets.", url: "https://www.myntra.com/search?q=luxury%20oxford%20shoes%20men" },
  { name: "Minimal Sneakers", site: "Myntra", gender: "unisex", type: "Footwear", priceValue: 2199, emoji: "👟", tags: ["Casual", "Clean", "Daily"], styles: ["minimal"], occasions: ["casual", "college", "vacation"], why: "A neutral sneaker pairs easily across casual wardrobes.", url: "https://www.myntra.com/search?q=minimal%20sneakers" },
  { name: "Premium Running Sneakers", site: "Nike", gender: "unisex", type: "Footwear", priceValue: 10995, emoji: "👟", tags: ["Premium", "Sneakers", "Sport"], styles: ["minimal"], occasions: ["casual", "vacation"], why: "Gives unisex searches a real premium footwear result above 10k.", url: "https://www.nike.com/in/w?q=running%20shoes" },
  { name: "Performance Training Tee", site: "Decathlon", gender: "unisex", type: "Activewear", priceValue: 899, emoji: "🏃", tags: ["Gym", "Active", "Light"], styles: ["minimal"], occasions: ["casual", "vacation"], why: "Adds real activewear coverage for unisex searches instead of relying only on footwear.", url: "https://www.decathlon.in/search?query=training%20tee" },
  { name: "Premium Gym Co-ord Set", site: "Adidas", gender: "unisex", type: "Activewear", priceValue: 6499, emoji: "🏃", tags: ["Premium", "Gym", "Set"], styles: ["minimal"], occasions: ["casual", "vacation"], why: "Adds a mid-premium activewear option for higher budgets.", url: "https://www.adidas.co.in/search?q=training%20set" },
  { name: "Canvas Utility Tote", site: "Amazon", gender: "unisex", type: "Bags", priceValue: 1199, emoji: "👜", tags: ["Carry", "Daily", "Utility"], styles: ["minimal"], occasions: ["casual", "college"], why: "Makes the unisex bags category usable with a practical everyday option.", url: "https://www.amazon.in/s?k=canvas+utility+tote" },
  { name: "Designer Leather Weekender Bag", site: "Myntra", gender: "unisex", type: "Bags", priceValue: 12499, emoji: "👜", tags: ["Premium", "Travel", "Bag"], styles: ["classic"], occasions: ["vacation", "casual"], why: "Creates an actual premium bag result above 10k for unisex users.", url: "https://www.myntra.com/search?q=designer%20weekender%20bag" },
  { name: "Girls Floral Party Dress", site: "Ajio", gender: "kids", type: "Girls Dresses", priceValue: 1499, emoji: "👧", tags: ["Kids", "Party", "Dress"], styles: ["romantic"], occasions: ["party", "birthday"], why: "Playful floral styling makes it a strong pick for parties and family events.", url: "https://www.ajio.com/search/?text=girls%20floral%20party%20dress" }
  ,{ name: "Boys Casual Jogger Set", site: "Myntra", gender: "kids", type: "Boys Casuals", priceValue: 1299, emoji: "🧒", tags: ["Kids", "Casual", "Comfy"], styles: ["minimal"], occasions: ["casual", "vacation"], why: "Adds proper boys casual coverage so kids results are not only dresses.", url: "https://www.myntra.com/search?q=boys%20casual%20jogger%20set" }
  ,{ name: "Kids Party Waistcoat Set", site: "Amazon", gender: "kids", type: "Party Wear", priceValue: 1899, emoji: "🎉", tags: ["Kids", "Party", "Festive"], styles: ["classic"], occasions: ["party", "birthday", "wedding"], why: "Gives the kids partywear category an event-ready option beyond girls dresses.", url: "https://www.amazon.in/s?k=kids+party+waistcoat+set" }
  ,{ name: "Soft Cotton Night Suit", site: "Ajio", gender: "kids", type: "Nightwear", priceValue: 999, emoji: "🌙", tags: ["Kids", "Sleep", "Soft"], styles: ["minimal"], occasions: ["casual"], why: "Provides actual nightwear coverage for kids instead of leaving the category sparse.", url: "https://www.ajio.com/search/?text=kids%20night%20suit" }
  ,{ name: "Kids School Uniform Set", site: "Amazon", gender: "kids", type: "Schoolwear", priceValue: 1599, emoji: "🎒", tags: ["Kids", "School", "Uniform"], styles: ["classic"], occasions: ["casual"], why: "Makes schoolwear searches return meaningful kids-specific results.", url: "https://www.amazon.in/s?k=kids+school+uniform+set" }
  ,{ name: "Premium Girls Occasion Gown", site: "Nykaa Fashion", gender: "kids", type: "Girls Dresses", priceValue: 6799, emoji: "👧", tags: ["Kids", "Premium", "Occasion"], styles: ["romantic"], occasions: ["party", "wedding"], why: "Adds an upper-tier kids occasionwear option for larger budgets.", url: "https://www.nykaafashion.com/search/result/?q=girls%20occasion%20gown" }
];

const imageCache = new Map();
const newsCache = new Map();

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(body) });
  res.end(body);
}

function serveFile(req, res) {
  const requested = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const filePath = path.join(root, decodeURIComponent(requested));
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (error, buffer) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const isDevAsset = [".html", ".js", ".css"].includes(ext);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "text/plain; charset=utf-8",
      "Cache-Control": isDevAsset ? "no-store, no-cache, must-revalidate, max-age=0" : "public, max-age=3600"
    });
    res.end(buffer);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1000000) reject(new Error("Body too large"));
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/gi, "/")
    .replace(/&#47;/g, "/")
    .replace(/&#x27;/gi, "'");
}

function stripTags(text) {
  return decodeEntities(String(text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

function normalizeWhitespace(text) {
  return stripTags(text).replace(/\s+/g, " ").trim();
}

function slugWords(text) {
  return normalizeWhitespace(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function parseIntent(text) {
  const normalized = String(text || "").toLowerCase();
  const styles = [];
  const occasions = [];
  if (/(party|fest|birthday|night|date|cocktail|dinner)/.test(normalized)) occasions.push("party");
  if (/(wedding|reception|guest|sangeet|festive)/.test(normalized)) occasions.push("wedding");
  if (/(interview|office|corporate|meeting|professional|job)/.test(normalized)) occasions.push("office");
  if (/(beach|vacation|holiday|trip|resort|tropical)/.test(normalized)) occasions.push("vacation");
  if (/(casual|college|brunch|day out|relaxed)/.test(normalized)) occasions.push("casual");
  if (/(bold|statement|dramatic|glam|metallic|sequin)/.test(normalized)) styles.push("bold", "glam");
  if (/(elegant|polished|timeless|classic)/.test(normalized)) styles.push("classic");
  if (/(romantic|soft|floral|feminine)/.test(normalized)) styles.push("romantic");
  if (/(boho|flowy|beachy|relaxed)/.test(normalized)) styles.push("boho");
  if (/(minimal|simple|clean)/.test(normalized)) styles.push("minimal");
  return { normalized, styles: [...new Set(styles)], occasions: [...new Set(occasions)] };
}

function budgetAlignmentScore(priceValue, budget) {
  if (!budget || priceValue > budget) {
    return -26;
  }

  const ratio = priceValue / budget;
  let score = 8;

  if (ratio >= 0.9) score += 20;
  else if (ratio >= 0.75) score += 16;
  else if (ratio >= 0.6) score += 12;
  else if (ratio >= 0.45) score += 8;
  else if (ratio >= 0.3) score += 4;

  if (budget >= 10000) {
    if (priceValue >= 10000) score += 14;
    else if (priceValue >= 7000) score += 8;
    else if (priceValue < 4000) score -= 10;
  } else if (budget >= 5000) {
    if (priceValue >= 5000) score += 10;
    else if (priceValue < 2500) score -= 6;
  }

  return score;
}

function scoreProduct(product, criteria) {
  let score = 24;
  score += budgetAlignmentScore(product.priceValue, criteria.budget);
  if (criteria.gender && (product.gender === criteria.gender || product.gender === "unisex")) score += 18;
  if (criteria.category && product.type === criteria.category) score += 24;
  criteria.intent.occasions.forEach((occasion) => { if (product.occasions.includes(occasion)) score += 15; });
  criteria.intent.styles.forEach((style) => { if (product.styles.includes(style)) score += 10; });
  if (/dress|gown/.test(criteria.intent.normalized) && product.type === "Dresses") score += 10;
  if (/heel|shoe|sandal|sneaker/.test(criteria.intent.normalized) && product.type === "Footwear") score += 8;
  if (/elegant|polished/.test(criteria.intent.normalized) && product.tags.some((tag) => ["Elegant", "Polished", "Formal"].includes(tag))) score += 8;
  if (/bold|glam/.test(criteria.intent.normalized) && product.tags.some((tag) => ["Bold", "Statement", "Metallic"].includes(tag))) score += 8;

  if (criteria.intent.occasions.includes("office")) {
    if (["Formal Shirts", "Trousers", "Trousers & Jeans", "Kurtas & Suits", "Footwear"].includes(product.type)) score += 14;
    if (product.type === "Dresses" && product.tags.some((tag) => ["Party", "Bold", "Statement"].includes(tag))) score -= 18;
  }

  if (criteria.intent.occasions.includes("vacation")) {
    if (product.type === "Dresses" && product.tags.some((tag) => ["Vacation", "Relaxed", "Resort"].includes(tag))) score += 16;
    if (product.type === "Bags") score += 8;
    if (product.type === "Activewear" && !/gym|training|running|sport/.test(criteria.intent.normalized)) score -= 12;
  }

  if (criteria.intent.occasions.includes("wedding")) {
    if (["Sarees & Ethnic", "Kurtas & Suits", "Kurtas", "Footwear"].includes(product.type)) score += 12;
  }

  if (criteria.intent.occasions.includes("party")) {
    if (product.tags.some((tag) => ["Party", "Statement", "Metallic", "Bold"].includes(tag))) score += 12;
  }

  return score;
}

function diversifyAndSort(products) {
  const siteCounts = new Map();
  return products
    .map((product) => {
      const seen = siteCounts.get(product.site) || 0;
      siteCounts.set(product.site, seen + 1);
      const diversityPenalty = seen * 7;
      return { ...product, finalScore: product.score - diversityPenalty };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}

function pickProducts(criteria) {
  const ranked = diversifyAndSort(
    productPool.map((product) => ({ ...product, score: scoreProduct(product, criteria) }))
  );

  const strictMatches = ranked.filter((product) => product.priceValue <= criteria.budget);
  if (strictMatches.length) {
    return strictMatches.slice(0, 6);
  }

  const nearMatches = ranked.filter((product) => product.priceValue <= criteria.budget + 250);
  return nearMatches.slice(0, 6);
}

function rankNormalizedProducts(products, criteria) {
  return diversifyAndSort(
    products.map((product) => ({
      ...product,
      score: scoreProduct(product, criteria)
    }))
  );
}

function normalizeLiveProduct(product, criteria) {
  const inferredType = product.type || inferCategoryFromIntent(criteria);
  const inferredGender = product.gender || criteria.gender;
  return {
    ...product,
    gender: inferredGender,
    type: inferredType,
    emoji: product.emoji || (inferredType === "Footwear" ? "👟" : "👗"),
    tags: Array.isArray(product.tags) ? product.tags : [],
    styles: Array.isArray(product.styles) ? product.styles : [],
    occasions: Array.isArray(product.occasions) ? product.occasions : [],
    why: product.why || "Fetched live and ranked against your latest query.",
    sourceType: product.sourceType || "live"
  };
}

function productSummary(products, context) {
  if (!products.length) {
    return {
      summary: "No close matches were found for the current selection, so try widening the budget or making the request more general.",
      tips: [
        "Raise the budget slightly for stronger image-backed matches.",
        "Use Describe mode when the event matters more than the category.",
        "Keep one strong styling direction instead of mixing too many moods."
      ]
    };
  }
  return {
    summary: `${context} The backend ranked these results by relevance, budget fit, and cross-site diversity so the user sees the best overall options instead of repeats from one store.`,
    tips: [
      "The ranking now balances fit quality with cross-site variety.",
      "A new search replaces the previous result set instead of leaving stale cards on screen.",
      "If a store blocks image scraping, the outfit still stays in the ranking with a fallback visual."
    ]
  };
}

function detectGenderFromText(text, fallback = "women") {
  const normalized = String(text || "").toLowerCase();
  if (/\b(women|woman|female|lady|bride)\b/.test(normalized)) return "women";
  if (/\b(men|man|male|groom)\b/.test(normalized)) return "men";
  if (/\b(kids|kid|child|children|girl|boy)\b/.test(normalized)) return "kids";
  if (/\b(unisex|anyone|shared)\b/.test(normalized)) return "unisex";
  return fallback;
}

function inferCategoryFromIntent(criteria) {
  const normalized = criteria.intent.normalized;
  if (criteria.category) return criteria.category;
  if (/(interview|office|corporate|meeting|professional|job)/.test(normalized)) {
    if (criteria.gender === "men") return "Formal Shirts";
    if (criteria.gender === "women") return "Kurtas & Suits";
  }
  if (/(vacation|holiday|trip|resort|tropical|beach)/.test(normalized)) {
    if (criteria.gender === "unisex") return "Bags";
    return criteria.gender === "men" ? "Casual T-Shirts" : "Dresses";
  }
  if (/(shoe|shoes|heel|heels|sandal|sandals|sneaker|sneakers)/.test(normalized)) return "Footwear";
  if (/(saree|lehenga|ethnic)/.test(normalized)) return criteria.gender === "men" ? "Kurtas" : "Sarees & Ethnic";
  if (/(kurta|kurti|sharara|anarkali|suit)/.test(normalized)) return criteria.gender === "men" ? "Kurtas" : "Kurtas & Suits";
  if (/(shirt|formal shirt)/.test(normalized)) return "Formal Shirts";
  if (/(jacket|blazer|bomber|coat)/.test(normalized)) return "Jackets";
  if (/(trouser|trousers|pants|jeans|bottom)/.test(normalized)) return criteria.gender === "women" ? "Trousers & Jeans" : "Trousers";
  if (/(bag|tote|backpack|weekender)/.test(normalized)) return "Bags";
  if (/(active|gym|training|running|sports|sport)/.test(normalized)) return "Activewear";
  if (criteria.gender === "kids" && /(night|sleep|nightwear)/.test(normalized)) return "Nightwear";
  if (criteria.gender === "kids" && /(school|uniform)/.test(normalized)) return "Schoolwear";
  if (criteria.gender === "kids" && /(party|birthday|wedding)/.test(normalized)) return "Party Wear";
  return criteria.gender === "men" ? "Casual T-Shirts" : "Dresses";
}

function buildLiveQuery(criteria) {
  const gender = criteria.gender === "unisex" ? "unisex" : criteria.gender;
  const category = inferCategoryFromIntent(criteria);
  const normalized = criteria.intent.normalized;
  let searchPrefix = category;

  if (!criteria.category) {
    if (/(interview|office|corporate|meeting|professional|job)/.test(normalized)) searchPrefix = "office wear";
    else if (/(vacation|holiday|trip|resort|tropical|beach)/.test(normalized)) searchPrefix = "vacation wear";
    else if (/(wedding|reception|guest|sangeet|festive)/.test(normalized)) searchPrefix = "wedding wear";
    else if (/(party|fest|birthday|night|date|cocktail|dinner)/.test(normalized)) searchPrefix = "party wear";
  }

  const intentWords = slugWords(criteria.intent.normalized).slice(0, 5).join(" ");
  return normalizeWhitespace(`${gender} ${searchPrefix} ${intentWords}`);
}

function absoluteUrl(baseUrl, maybeRelative) {
  try {
    return new URL(maybeRelative, baseUrl).toString();
  } catch {
    return "";
  }
}

function parsePriceValue(text) {
  const match = String(text || "").match(/(?:₹|rs\.?|inr)?\s*([0-9][0-9,]{2,})/i);
  if (!match) return 0;
  return Number(match[1].replace(/,/g, ""));
}

function findImageNear(html, anchorIndex, baseUrl) {
  const start = Math.max(0, anchorIndex - 1200);
  const end = Math.min(html.length, anchorIndex + 2400);
  const segment = html.slice(start, end);
  const imageMatch = segment.match(/https?:\/\/[^"'\\\s>]+(?:jpg|jpeg|png|webp)/i) ||
    segment.match(/(?:src|data-src|srcset)=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i);
  const urlValue = imageMatch ? (imageMatch[1] || imageMatch[0]) : "";
  return absoluteUrl(baseUrl, urlValue.replace(/\s+\d+w.*$/, ""));
}

function inferTagsFromText(text) {
  const normalized = String(text || "").toLowerCase();
  const tags = [];
  if (/(party|festive|wedding|reception)/.test(normalized)) tags.push("Occasion");
  if (/(premium|designer|luxury)/.test(normalized)) tags.push("Premium");
  if (/(satin|sequin|embroidered|mesh|printed)/.test(normalized)) tags.push("Detail");
  if (/(casual|daily|easy|comfort)/.test(normalized)) tags.push("Daily");
  return tags.slice(0, 3);
}

function isLowQualityLiveName(name) {
  const normalized = normalizeWhitespace(name).toLowerCase();
  if (!normalized || normalized.length < 10) return true;
  if (/limited time deal|deal of the day|best seller|new arrival|shop now|view all/.test(normalized)) return true;
  if (/^rs\.?\s*\d|^₹\s*\d/.test(normalized)) return true;
  if (/m\.r\.p|\/count|under ₹|under rs/.test(normalized)) return true;
  if (/women'?s western wear|forest essentials|top brands|deals/.test(normalized)) return true;
  const words = normalized.split(/\s+/);
  return words.length < 2;
}

function isBadProductUrl(urlString) {
  const normalized = String(urlString || "").toLowerCase();
  return !normalized ||
    /\/deals|wishlist|login|signup|account|help|customer|cart|sort|filter|fwdgenzcollection/.test(normalized);
}

function extractProductsFromStructuredData(html, baseUrl, site, fallbackGender, fallbackType) {
  const results = [];
  const matches = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const block of matches) {
    const jsonText = block.replace(/<script[^>]*>/i, "").replace(/<\/script>/i, "").trim();
    if (!/"@type"\s*:\s*"?Product"?/i.test(jsonText)) continue;
    const name = normalizeWhitespace((jsonText.match(/"name"\s*:\s*"([^"]{6,140})"/i) || [])[1]);
    const imageRaw = (jsonText.match(/"image"\s*:\s*(\[[^\]]+\]|"[^"]+")/i) || [])[1] || "";
    const priceRaw = (jsonText.match(/"price"\s*:\s*"?(.*?)"?(,|\})/i) || [])[1] || "";
    const urlRaw = (jsonText.match(/"url"\s*:\s*"([^"]+)"/i) || [])[1] || "";
    const imageUrl = imageRaw.startsWith("[")
      ? ((imageRaw.match(/"([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i) || [])[1] || "")
      : imageRaw.replace(/^"|"$/g, "");
    const priceValue = parsePriceValue(priceRaw);
    const resolvedUrl = absoluteUrl(baseUrl, urlRaw) || baseUrl;
    if (!name || !priceValue || isLowQualityLiveName(name) || isBadProductUrl(resolvedUrl)) continue;
    results.push({
      name,
      site,
      gender: fallbackGender,
      type: fallbackType,
      priceValue,
      emoji: fallbackType === "Footwear" ? "👟" : "👗",
      tags: inferTagsFromText(name),
      styles: [],
      occasions: [],
      why: "Fetched live from the store search layer and ranked against your current filters.",
      url: resolvedUrl,
      imageUrl: !isBadProductImage(imageUrl) ? `/api/image?src=${encodeURIComponent(absoluteUrl(baseUrl, imageUrl))}` : "",
      sourceType: "live"
    });
  }
  return results;
}

function extractProductsFromHtml(html, baseUrl, site, fallbackGender, fallbackType) {
  const results = [];
  const seen = new Set();
  const linkPattern = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]{0,800}?)<\/a>/gi;
  let match;

  while ((match = linkPattern.exec(html)) && results.length < 12) {
    const href = absoluteUrl(baseUrl, match[1]);
    const content = normalizeWhitespace(match[2]);
    const nearbyStart = Math.max(0, match.index - 400);
    const nearbyEnd = Math.min(html.length, match.index + 1600);
    const nearby = html.slice(nearbyStart, nearbyEnd);
    const priceMatch = nearby.match(/(?:₹|Rs\.?|INR)\s*[0-9][0-9,]{2,}/i);
    const name = content.length >= 12 ? content : normalizeWhitespace((nearby.match(/(?:title|alt)=["']([^"']{12,160})["']/i) || [])[1]);
    const priceValue = parsePriceValue(priceMatch ? priceMatch[0] : "");

    if (!href || !name || !priceValue) continue;
    if (seen.has(`${name}|${priceValue}`)) continue;
    if (isLowQualityLiveName(name) || isBadProductUrl(href)) continue;

    seen.add(`${name}|${priceValue}`);
    results.push({
      name,
      site,
      gender: fallbackGender,
      type: fallbackType,
      priceValue,
      emoji: fallbackType === "Footwear" ? "👟" : "👗",
      tags: inferTagsFromText(`${name} ${nearby}`),
      styles: [],
      occasions: [],
      why: "Fetched live from the store search layer and blended with ranked recommendations.",
      url: href,
      imageUrl: (() => {
        const remote = findImageNear(html, match.index, baseUrl);
        return remote && !isBadProductImage(remote) ? `/api/image?src=${encodeURIComponent(remote)}` : "";
      })(),
      sourceType: "live"
    });
  }

  return results;
}

async function fetchLiveProducts(criteria) {
  const cacheKey = JSON.stringify({
    gender: criteria.gender,
    category: criteria.category,
    budget: criteria.budget,
    intent: criteria.intent.normalized
  });
  const cached = productResultCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < PRODUCT_CACHE_TTL) {
    return cached.payload;
  }

  const query = buildLiveQuery(criteria);
  const fallbackGender = detectGenderFromText(query, criteria.gender);
  const fallbackType = inferCategoryFromIntent(criteria);
  const settled = await Promise.allSettled(
    LIVE_PRODUCT_PROVIDERS.map(async (provider) => {
      const searchUrl = provider.buildUrl(query);
      const html = await requestText(searchUrl);
      const structured = extractProductsFromStructuredData(html, searchUrl, provider.site, fallbackGender, fallbackType);
      const scraped = extractProductsFromHtml(html, searchUrl, provider.site, fallbackGender, fallbackType);
      return [...structured, ...scraped].slice(0, 8);
    })
  );

  const liveProducts = [];
  let liveFailures = 0;

  for (const result of settled) {
    if (result.status === "fulfilled") {
      liveProducts.push(...result.value);
    } else {
      liveFailures += 1;
    }
  }

  const deduped = [];
  const seen = new Set();
  for (const product of liveProducts) {
    const key = `${product.site}|${product.name}|${product.priceValue}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(product);
  }

  const payload = {
    query,
    fetchedAt: new Date().toISOString(),
    failures: liveFailures,
    products: deduped
  };
  productResultCache.set(cacheKey, { timestamp: Date.now(), payload });
  return payload;
}

function requestText(urlString) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const transport = url.protocol === "https:" ? https : http;
    const req = transport.request(url, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9"
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(requestText(new URL(res.headers.location, url).toString()));
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`Unexpected status ${res.statusCode}`));
        return;
      }
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve(body));
    });
    req.on("error", reject);
    req.end();
  });
}

function extractImageUrl(html) {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /"image":"(https?:\\\/\\\/[^\"]+\.(?:jpg|jpeg|png|webp))"/i,
    /https?:\/\/[^"'\\\s]+(?:jpg|jpeg|png|webp)/i
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return match[1] ? match[1].replace(/\\\//g, "/") : match[0];
  }
  return "";
}

function isBadNewsImage(urlString) {
  if (!urlString) return true;
  const normalized = urlString.toLowerCase();
  return [
    "google",
    "gstatic",
    "favicon",
    "icon",
    "logo",
    "sprite",
    "apple-touch"
  ].some((needle) => normalized.includes(needle));
}

function isBadProductImage(urlString) {
  if (!urlString) return true;
  const normalized = urlString.toLowerCase();
  return [
    "logo",
    "icon",
    "favicon",
    "sprite",
    "placeholder",
    "default",
    "mlogo",
    "amazon-",
    "gstatic",
    "google"
  ].some((needle) => normalized.includes(needle));
}

function fallbackProductImage(product) {
  if (product.type === "Dresses") {
    return "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80";
  }
  if (product.type === "Sarees & Ethnic" || product.type === "Kurtas & Suits" || product.type === "Kurtas") {
    return "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80";
  }
  if (product.type === "Footwear") {
    return "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=1200&q=80";
  }
  if (product.type === "Formal Shirts") {
    return "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1200&q=80";
  }
  if (product.type === "Casual T-Shirts") {
    return "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1200&q=80";
  }
  if (product.type === "Girls Dresses") {
    return "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=1200&q=80";
  }
  return "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80";
}

function tokenizeName(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

function scoreCandidateLink(candidateUrl, product) {
  const normalized = candidateUrl.toLowerCase();
  const tokens = tokenizeName(product.name);
  let score = 0;
  for (const token of tokens) {
    if (normalized.includes(token)) score += 2;
  }
  if (/\/dp\/|\/gp\/product\//.test(normalized)) score += 3;
  if (/\/p\//.test(normalized)) score += 2;
  if (/product|products|buy/.test(normalized)) score += 1;
  return score;
}

function extractProductPageUrl(html, searchUrl, product) {
  const base = new URL(searchUrl);
  const hrefs = [...html.matchAll(/href=["']([^"'#]+)["']/gi)].map((match) => match[1]);
  const candidates = [];

  for (const href of hrefs) {
    try {
      const absolute = new URL(href, base).toString();
      const lower = absolute.toLowerCase();
      const sameHost = new URL(absolute).host === base.host;
      if (!sameHost) continue;

      const looksLikeProduct =
        /\/dp\/|\/gp\/product\/|\/p\/|product|products/.test(lower) &&
        !/search|wishlist|cart|login|signup|help|customer|stores?/.test(lower);

      if (!looksLikeProduct) continue;

      candidates.push({ url: absolute, score: scoreCandidateLink(absolute, product) });
    } catch {
      continue;
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.url || "";
}

async function resolveProductImage(product) {
  if (imageCache.has(product.url)) return imageCache.get(product.url);
  try {
    const html = await requestText(product.url);
    let remoteImage = extractImageUrl(html);

    if (isBadProductImage(remoteImage)) {
      const productPageUrl = extractProductPageUrl(html, product.url, product);
      if (productPageUrl) {
        const productHtml = await requestText(productPageUrl);
        const productImage = extractImageUrl(productHtml);
        if (!isBadProductImage(productImage)) {
          remoteImage = productImage;
        }
      }
    }

    const imageUrl = !isBadProductImage(remoteImage)
      ? `/api/image?src=${encodeURIComponent(remoteImage)}`
      : fallbackProductImage(product);
    imageCache.set(product.url, imageUrl);
    return imageUrl;
  } catch {
    const imageUrl = fallbackProductImage(product);
    imageCache.set(product.url, imageUrl);
    return imageUrl;
  }
}

async function resolveNewsImage(articleUrl, range, index) {
  const cacheKey = `news:${articleUrl}`;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);
  try {
    const html = await requestText(articleUrl);
    const remoteImage = extractImageUrl(html);
    const fallbackList = NEWS_FALLBACK_IMAGES[range] || NEWS_FALLBACK_IMAGES.week;
    const chosenRemote = isBadNewsImage(remoteImage) ? "" : remoteImage;
    const imageUrl = chosenRemote
      ? `/api/image?src=${encodeURIComponent(chosenRemote)}`
      : fallbackList[index % fallbackList.length];
    imageCache.set(cacheKey, imageUrl);
    return imageUrl;
  } catch {
    const fallbackList = NEWS_FALLBACK_IMAGES[range] || NEWS_FALLBACK_IMAGES.week;
    const imageUrl = fallbackList[index % fallbackList.length];
    imageCache.set(cacheKey, imageUrl);
    return imageUrl;
  }
}

function requestBinary(urlString, res) {
  const url = new URL(urlString);
  if (!/^https?:$/.test(url.protocol)) {
    res.writeHead(400);
    res.end("Invalid protocol");
    return;
  }
  const transport = url.protocol === "https:" ? https : http;
  const req = transport.request(url, {
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      "Referer": `${url.protocol}//${url.host}/`
    }
  }, (upstream) => {
    if (upstream.statusCode >= 300 && upstream.statusCode < 400 && upstream.headers.location) {
      requestBinary(new URL(upstream.headers.location, url).toString(), res);
      return;
    }
    if (upstream.statusCode !== 200) {
      res.writeHead(upstream.statusCode || 502);
      res.end("Image fetch failed");
      return;
    }
    res.writeHead(200, { "Content-Type": upstream.headers["content-type"] || "image/jpeg", "Cache-Control": "public, max-age=3600" });
    upstream.pipe(res);
  });
  req.on("error", () => {
    res.writeHead(502);
    res.end("Image proxy error");
  });
  req.end();
}

function decodeGoogleNewsUrl(urlString) {
  try {
    const url = new URL(urlString);
    const target = url.searchParams.get("url");
    return target || urlString;
  } catch {
    return urlString;
  }
}

function parseRssItems(xml) {
  const items = [];
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const block of blocks) {
    const title = (block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) || block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
    const link = (block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "";
    const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || "";
    const description = (block.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i) || block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || "";
    if (!title || !link) continue;
    items.push({
      title: title.replace(/<[^>]+>/g, "").trim(),
      url: decodeGoogleNewsUrl(link.trim()),
      publishedAt: pubDate.trim(),
      snippet: description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    });
  }
  return items;
}

function formatDateLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function sourceFromUrl(urlString) {
  try {
    return new URL(urlString).hostname.replace(/^www\./, "");
  } catch {
    return "fashion news";
  }
}

async function fetchNews(range) {
  const cacheKey = range;
  const cached = newsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < 15 * 60 * 1000) {
    return cached.payload;
  }

  const feeds = NEWS_FEEDS[range] || NEWS_FEEDS.week;
  const settled = await Promise.allSettled(feeds.map((feed) => requestText(feed)));
  const items = [];
  let failures = 0;

  for (const result of settled) {
    if (result.status === "fulfilled") {
      items.push(...parseRssItems(result.value));
    } else {
      failures += 1;
    }
  }

  const unique = [];
  const seen = new Set();
  for (const item of items) {
    const key = `${item.title}|${item.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({
      title: item.title,
      url: item.url,
      source: sourceFromUrl(item.url),
      publishedLabel: formatDateLabel(item.publishedAt),
      snippet: item.snippet || "Fashion update from the latest reporting cycle."
    });
  }

  unique.sort((a, b) => new Date(b.publishedLabel) - new Date(a.publishedLabel));

  const enriched = await Promise.all(
    unique.slice(0, 8).map(async (item, index) => ({
      ...item,
      imageUrl: await resolveNewsImage(item.url, range, index)
    }))
  );

  const payload = {
    status: failures ? "partial" : "ok",
    message: failures ? "Some sources were unavailable, but the latest available fashion updates are still shown." : "Latest fashion updates loaded.",
    items: enriched
  };

  newsCache.set(cacheKey, { timestamp: Date.now(), payload });
  return payload;
}

async function handleRecommend(req, res) {
  const raw = await readBody(req);
  const body = raw ? JSON.parse(raw) : {};
  const budget = Number(body.budget || 4000);
  const gender = body.mode === "describe"
    ? detectGenderFromText(body.situation, body.gender || "women")
    : (body.gender || "women");
  const intent = parseIntent(body.mode === "describe" ? body.situation : String(body.category || ""));
  const criteria = { budget, gender, category: body.mode === "browse" ? body.category : "", intent };
  const liveBatch = await fetchLiveProducts(criteria);
  const normalizedLive = liveBatch.products.map((product) => normalizeLiveProduct(product, criteria));
  const liveRanked = rankNormalizedProducts(normalizedLive, criteria).filter((product) => {
    if (product.priceValue > budget) return false;
    if (product.finalScore < 50) return false;
    if (body.mode === "describe" && !product.tags.length && !product.styles.length && !product.occasions.length && product.finalScore < 60) return false;
    return true;
  });
  const fallbackProducts = pickProducts(criteria).map((product) => ({ ...product, sourceType: "fallback" }));

  const merged = [];
  const seen = new Set();

  for (const product of [...liveRanked, ...fallbackProducts]) {
    const key = `${product.site}|${product.name}|${product.priceValue}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(product);
    if (merged.length === 6) break;
  }

  const enriched = await Promise.all(
    merged.map(async (product) => ({
      ...product,
      price: `Rs. ${product.priceValue.toLocaleString("en-IN")}`,
      imageUrl: product.imageUrl || await resolveProductImage(product)
    }))
  );
  const missingImages = enriched.filter((product) => !product.imageUrl).length;
  const liveCount = enriched.filter((product) => product.sourceType === "live").length;
  const summary = productSummary(
    enriched,
    body.mode === "browse"
      ? `These picks focus on ${body.category} for ${gender} shoppers.`
      : `These picks respond to the situation: \"${body.situation}\".`
  );
  sendJson(res, 200, {
    ...summary,
    products: enriched,
    dataStatus: liveCount ? (liveBatch.failures ? "hybrid" : "live") : "fallback",
    dataMessage: liveCount
      ? `${liveCount} live result(s) were fetched from store search pages and blended with ranked fallback coverage.`
      : "Live store results were thin for this query, so the ranked fallback catalog filled the gaps.",
    fetchedAt: liveBatch.fetchedAt,
    liveQuery: liveBatch.query,
    imageStatus: missingImages ? "partial" : "ok",
    imageMessage: missingImages ? `${missingImages} result(s) fell back because some stores did not expose an image cleanly.` : "All returned results include a fetched image."
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/recommend") {
      await handleRecommend(req, res);
      return;
    }
    if (req.method === "GET" && req.url.startsWith("/api/news")) {
      const range = new URL(req.url, `http://${req.headers.host}`).searchParams.get("range") || "week";
      sendJson(res, 200, await fetchNews(range));
      return;
    }
    if (req.method === "GET" && req.url.startsWith("/api/image?src=")) {
      const src = new URL(req.url, `http://${req.headers.host}`).searchParams.get("src");
      requestBinary(src, res);
      return;
    }
    if (req.method === "GET") {
      serveFile(req, res);
      return;
    }
    res.writeHead(405);
    res.end("Method not allowed");
  } catch (error) {
    sendJson(res, 500, { error: error.message || "Internal server error" });
  }
});

server.listen(port, host, () => {
  console.log(`DRIP server running at http://${host}:${port}`);
});
