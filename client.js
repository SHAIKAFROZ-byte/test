const state = {
  mode: "browse",
  gender: "women",
  category: null,
  latestRequestId: 0,
  categories: {
    women: [
      { emoji: "👗", name: "Dresses", sub: "Party, midi, maxi", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🥻", name: "Sarees & Ethnic", sub: "Festive and wedding", image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80" },
      { emoji: "👘", name: "Kurtas & Suits", sub: "Casual and semi-formal", image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🥿", name: "Footwear", sub: "Heels, flats, sandals", image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=80" }
    ],
    men: [
      { emoji: "👔", name: "Formal Shirts", sub: "Office and events", image: "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🥷", name: "Kurtas", sub: "Ethnic and festive", image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80" },
      { emoji: "👕", name: "Casual T-Shirts", sub: "Daily wear", image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80" },
      { emoji: "👟", name: "Footwear", sub: "Sneakers and formals", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80" }
    ],
    kids: [
      { emoji: "👧", name: "Girls Dresses", sub: "Cute and comfy", image: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🎉", name: "Party Wear", sub: "Festive and fun", image: "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🌙", name: "Nightwear", sub: "Soft and easy", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80" }
    ],
    unisex: [
      { emoji: "👟", name: "Footwear", sub: "Shared essentials", image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80" },
      { emoji: "🏃", name: "Activewear", sub: "Gym and sport", image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80" },
      { emoji: "👜", name: "Bags", sub: "Daily carry", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80" }
    ]
  }
};

const els = {
  browsePanel: document.getElementById("browse-panel"),
  describePanel: document.getElementById("describe-panel"),
  categoryGrid: document.getElementById("category-grid"),
  browseBudget: document.getElementById("browse-budget"),
  browseBudgetValue: document.getElementById("browse-budget-value"),
  describeBudget: document.getElementById("describe-budget"),
  describeBudgetValue: document.getElementById("describe-budget-value"),
  situationInput: document.getElementById("situation-input"),
  loading: document.getElementById("loading"),
  loadingText: document.getElementById("loading-text"),
  results: document.getElementById("results"),
  resultsTitle: document.getElementById("results-title"),
  resultsCount: document.getElementById("results-count"),
  summaryText: document.getElementById("summary-text"),
  tips: document.getElementById("tips"),
  productGrid: document.getElementById("product-grid"),
  backendNotice: document.getElementById("backend-notice"),
  newsGrid: document.getElementById("news-grid"),
  newsNotice: document.getElementById("news-notice")
};

function money(value) {
  return `Rs. ${Number(value).toLocaleString("en-IN")}`;
}

function setRangeProgress(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value || min);
  const percent = ((value - min) / (max - min)) * 100;
  input.style.setProperty("--range-progress", `${percent}%`);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".nav-tab[data-mode]").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.mode === mode);
  });
  els.browsePanel.classList.toggle("active", mode === "browse");
  els.describePanel.classList.toggle("active", mode === "describe");
}

function renderCategories() {
  const categories = state.categories[state.gender] || [];
  els.categoryGrid.innerHTML = categories.map((category) => `
    <button class="category-card ${state.category === category.name ? "active" : ""}" data-category="${category.name}">
      <img class="category-image" src="${category.image}" alt="${escapeHtml(category.name)}" loading="lazy">
      <div class="category-content">
        <div class="category-icon">${category.emoji}</div>
        <div class="category-name">${category.name}</div>
        <div class="category-sub">${category.sub}</div>
      </div>
    </button>
  `).join("");
}

function showLoading(text) {
  els.loading.classList.add("visible");
  els.loadingText.textContent = text;
  els.results.classList.remove("visible");
  els.productGrid.innerHTML = "";
  els.summaryText.textContent = "";
  els.tips.innerHTML = "";
  els.resultsCount.textContent = "";
}

function hideLoading() {
  els.loading.classList.remove("visible");
}

function showNotice(message, type = "") {
  els.backendNotice.textContent = message;
  els.backendNotice.className = `notice visible ${type}`.trim();
}

function clearNotice() {
  els.backendNotice.className = "notice";
  els.backendNotice.textContent = "";
}

function showNewsNotice(message, type = "") {
  els.newsNotice.textContent = message;
  els.newsNotice.className = `notice visible ${type}`.trim();
}

function clearNewsNotice() {
  els.newsNotice.className = "notice";
  els.newsNotice.textContent = "";
}

function productImageMarkup(product) {
  if (product.imageUrl) {
    return `<img class="product-image" src="${product.imageUrl}" alt="${escapeHtml(product.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='&lt;div class=&quot;image-fallback&quot;&gt;${product.emoji || "👗"}&lt;/div&gt;'">`;
  }
  return `<div class="image-fallback">${product.emoji || "👗"}</div>`;
}

function renderResults(data, title) {
  hideLoading();
  clearNotice();
  els.resultsTitle.textContent = title;
  els.resultsCount.textContent = `${data.products.length} items found`;
  els.summaryText.textContent = data.summary;
  els.tips.innerHTML = data.tips.map((tip) => `<div class="tip">${escapeHtml(tip)}</div>`).join("");

  if (data.dataMessage) {
    const freshness = data.fetchedAt ? ` Updated ${new Date(data.fetchedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.` : "";
    showNotice(`${data.dataMessage}${freshness}`, data.dataStatus === "fallback" ? "warn" : "");
  }

  if (data.imageStatus && data.imageStatus !== "ok") {
    const existing = els.backendNotice.textContent;
    showNotice(`${existing ? `${existing} ` : ""}${data.imageMessage || "Some store images could not be fetched, so a fallback was used."}`, "warn");
  }

  els.productGrid.innerHTML = data.products.map((product) => `
    <article class="product-card" data-product-url="${product.url}">
      ${productImageMarkup(product)}
      <div class="product-body">
        <div class="product-site">${escapeHtml(product.site)}</div>
        <div class="product-name">${escapeHtml(product.name)}</div>
        <div class="product-price">${escapeHtml(product.price)}</div>
        <div class="product-meta">${escapeHtml(product.type)} · ${escapeHtml(product.gender)}</div>
        <p class="product-why">${escapeHtml(product.why)}</p>
        <div class="tag-row">${product.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
        <span class="product-link" aria-hidden="true">View product</span>
      </div>
    </article>
  `).join("");

  els.results.classList.add("visible");
  els.results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderNews(items) {
  clearNewsNotice();
  els.newsGrid.innerHTML = items.map((item) => `
    <article class="news-card" data-news-url="${item.url}">
      ${item.imageUrl ? `<img class="product-image" src="${item.imageUrl}" alt="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer">` : ""}
      <div class="news-meta">${escapeHtml(item.source)} · ${escapeHtml(item.publishedLabel)}</div>
      <div class="news-title">${escapeHtml(item.title)}</div>
      <div class="news-snippet">${escapeHtml(item.snippet)}</div>
      <span class="news-link" aria-hidden="true">Read more</span>
    </article>
  `).join("");
}

async function fetchNews(range = "week") {
  clearNewsNotice();
  try {
    const response = await fetch(`/api/news?range=${encodeURIComponent(range)}`);
    if (!response.ok) {
      throw new Error(`News request failed with status ${response.status}`);
    }
    const data = await response.json();
    renderNews(data.items || []);
    if (data.status && data.status !== "ok") {
      showNewsNotice(data.message || "Some news sources could not be loaded cleanly.", "warn");
    }
  } catch (error) {
    showNewsNotice(`Could not load the latest fashion news right now. ${error.message}`, "warn");
  }
}

async function fetchRecommendations(payload, title, loadingText) {
  const requestId = ++state.latestRequestId;
  showLoading(loadingText);
  clearNotice();

  try {
    const response = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const data = await response.json();
    if (requestId !== state.latestRequestId) {
      return;
    }
    renderResults(data, title);
  } catch (error) {
    if (requestId !== state.latestRequestId) {
      return;
    }
    hideLoading();
    showNotice(`The backend could not fetch recommendations right now. ${error.message}`, "warn");
  }
}

document.querySelectorAll(".nav-tab[data-mode]").forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

document.querySelectorAll("[data-news-range]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-news-range]").forEach((chip) => {
      chip.classList.toggle("active", chip === tab);
    });
    fetchNews(tab.dataset.newsRange);
  });
});

document.querySelectorAll(".rail-button").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.railTarget);
    if (!target) {
      return;
    }
    const amount = button.dataset.direction === "left" ? -280 : 280;
    target.scrollBy({ left: amount, behavior: "smooth" });
  });
});

els.newsGrid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-news-url]");
  if (!card) {
    return;
  }
  window.open(card.dataset.newsUrl, "_blank", "noopener,noreferrer");
});

els.productGrid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-product-url]");
  if (!card) {
    return;
  }
  window.open(card.dataset.productUrl, "_blank", "noopener,noreferrer");
});

document.getElementById("gender-row").addEventListener("click", (event) => {
  const button = event.target.closest("[data-gender]");
  if (!button) {
    return;
  }

  state.gender = button.dataset.gender;
  state.category = null;
  document.querySelectorAll("[data-gender]").forEach((chip) => {
    chip.classList.toggle("active", chip === button);
  });
  renderCategories();
});

els.categoryGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) {
    return;
  }

  state.category = button.dataset.category;
  renderCategories();
});

document.querySelectorAll(".mini-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    els.situationInput.value = chip.dataset.fill;
    setMode("describe");
  });
});

els.browseBudget.addEventListener("input", () => {
  els.browseBudgetValue.textContent = money(els.browseBudget.value);
  setRangeProgress(els.browseBudget);
});

els.describeBudget.addEventListener("input", () => {
  els.describeBudgetValue.textContent = money(els.describeBudget.value);
  setRangeProgress(els.describeBudget);
});

document.getElementById("browse-submit").addEventListener("click", async () => {
  if (!state.category) {
    showNotice("Choose a category first so the backend knows what to search for.", "warn");
    return;
  }

  await fetchRecommendations(
    {
      mode: "browse",
      gender: state.gender,
      category: state.category,
      budget: Number(els.browseBudget.value)
    },
    `${state.category} for ${state.gender}`,
    `Finding the best ${state.category} across stores...`
  );
});

document.getElementById("describe-submit").addEventListener("click", async () => {
  const situation = els.situationInput.value.trim();
  if (!situation) {
    showNotice("Describe the situation so the model can rank the outfits.", "warn");
    return;
  }

  await fetchRecommendations(
    {
      mode: "describe",
      situation,
      budget: Number(els.describeBudget.value),
      gender: state.gender
    },
    "Your Personalized Picks",
    "Analyzing the situation and finding the strongest cross-site matches..."
  );
});

renderCategories();
els.browseBudgetValue.textContent = money(els.browseBudget.value);
els.describeBudgetValue.textContent = money(els.describeBudget.value);
setRangeProgress(els.browseBudget);
setRangeProgress(els.describeBudget);
fetchNews("week");
