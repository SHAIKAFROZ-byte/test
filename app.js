const categoryChips = document.getElementById("categoryChips");
const productGrid = document.getElementById("productGrid");
const stylistForm = document.getElementById("stylistForm");
const resultSummary = document.getElementById("resultSummary");
const detectedMood = document.getElementById("detectedMood");
const detectedFocus = document.getElementById("detectedFocus");

let activeCategory = "all";
let rankedProducts = [...window.dressCatalog];

function renderCategoryChips() {
  categoryChips.innerHTML = "";

  window.sectionOptions.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chip ${activeCategory === option.id ? "active" : ""}`;
    button.textContent = option.label;
    button.addEventListener("click", () => {
      activeCategory = option.id;
      renderCategoryChips();
      renderProducts(filterByCategory(rankedProducts));
    });
    categoryChips.appendChild(button);
  });
}

function renderProducts(products) {
  const visibleProducts = filterByCategory(products);

  productGrid.innerHTML = "";

  if (!visibleProducts.length) {
    productGrid.innerHTML = `
      <article class="card">
        <p class="card-store">No exact matches</p>
        <h3 class="card-title">Try relaxing one filter</h3>
        <p class="card-reason">A wider budget or a more open style mood will help the model surface stronger cross-store matches.</p>
      </article>
    `;
    return;
  }

  visibleProducts.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-top">
        <div>
          <p class="card-store">${item.store}</p>
          <h3 class="card-title">${item.name}</h3>
        </div>
        <div class="score-badge">${item.score ?? 72}%</div>
      </div>
      <p class="card-meta">Category: ${capitalize(item.category)} | Price: Rs. ${item.price.toLocaleString("en-IN")} | Dress code: ${capitalize(item.dressCode)}</p>
      <div class="tag-row">${item.style.map((tag) => `<span class="tag">${capitalize(tag)}</span>`).join("")}</div>
      <p class="card-reason">${item.reason}</p>
      <a class="card-link" href="${item.link}" target="_blank" rel="noreferrer">Visit store</a>
    `;
    productGrid.appendChild(card);
  });
}

function filterByCategory(products) {
  if (activeCategory === "all") {
    return products;
  }

  return products.filter((product) => product.category === activeCategory);
}

function analyzeSituation(inputText, filters) {
  const text = inputText.toLowerCase();
  const requestedBudget = Number(filters.budget) || Number.POSITIVE_INFINITY;

  const keywords = {
    party: ["party", "birthday", "cocktail", "dinner", "night", "rooftop", "date"],
    wedding: ["wedding", "engagement", "sangeet", "reception", "festive", "family function"],
    office: ["office", "work", "meeting", "formal", "conference", "presentation"],
    vacation: ["vacation", "holiday", "beach", "trip", "resort", "travel"],
    casual: ["casual", "brunch", "shopping", "day out", "everyday", "cafe"]
  };

  const moods = {
    minimal: ["minimal", "simple", "clean", "sleek"],
    romantic: ["romantic", "soft", "feminine", "floral"],
    bold: ["bold", "statement", "dramatic", "fashion-forward"],
    glam: ["glam", "shiny", "sparkle", "luxury"],
    classic: ["classic", "timeless", "elegant", "polished"],
    boho: ["boho", "flowy", "free", "beachy"]
  };

  const climates = {
    hot: ["summer", "hot", "humid", "beach", "sunny"],
    mild: ["spring", "evening", "indoor", "comfortable"],
    cool: ["winter", "cold", "cool", "night", "ac"]
  };

  const detectedCategory = filters.occasion || detectKeywordMatch(text, keywords);
  const detectedStyle = filters.style || detectKeywordMatch(text, moods);
  const detectedClimate = filters.climate || detectKeywordMatch(text, climates);

  const scored = window.dressCatalog
    .map((dress) => {
      let score = 40;

      if (!detectedCategory || dress.category === detectedCategory) {
        score += 22;
      }

      if (!detectedStyle || dress.style.includes(detectedStyle)) {
        score += 18;
      }

      if (!detectedClimate || dress.climate === detectedClimate) {
        score += 14;
      }

      if (dress.price <= requestedBudget) {
        score += 16;
      } else if (requestedBudget !== Number.POSITIVE_INFINITY) {
        score -= 12;
      }

      if (text.includes("not too flashy") && dress.style.includes("glam")) {
        score -= 10;
      }

      if (text.includes("elegant") && (dress.style.includes("classic") || dress.style.includes("romantic"))) {
        score += 8;
      }

      if (text.includes("comfortable") || text.includes("breathable")) {
        if (dress.climate === "hot" || dress.category === "casual" || dress.category === "vacation") {
          score += 6;
        }
      }

      return {
        ...dress,
        score: Math.max(58, Math.min(98, score))
      };
    })
    .sort((a, b) => b.score - a.score);

  return {
    scored,
    detectedCategory,
    detectedStyle,
    detectedClimate,
    requestedBudget
  };
}

function detectKeywordMatch(text, map) {
  return Object.entries(map).find(([, words]) => words.some((word) => text.includes(word)))?.[0] || "";
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

stylistForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const filters = {
    occasion: document.getElementById("occasionSelect").value,
    budget: document.getElementById("budgetSelect").value,
    style: document.getElementById("styleSelect").value,
    climate: document.getElementById("climateSelect").value
  };

  const situationText = document.getElementById("situationInput").value.trim();
  const analysis = analyzeSituation(situationText, filters);

  rankedProducts = analysis.scored;
  renderProducts(rankedProducts);

  detectedMood.textContent = analysis.detectedStyle ? capitalize(analysis.detectedStyle) : "Flexible";

  const focusParts = [];
  if (analysis.detectedCategory) {
    focusParts.push(capitalize(analysis.detectedCategory));
  }
  if (analysis.detectedClimate) {
    focusParts.push(`${capitalize(analysis.detectedClimate)} weather`);
  }
  if (analysis.requestedBudget !== Number.POSITIVE_INFINITY) {
    focusParts.push(`under Rs. ${analysis.requestedBudget.toLocaleString("en-IN")}`);
  }

  detectedFocus.textContent = focusParts.length ? focusParts.join(" | ") : "Broad discovery";

  const topPick = analysis.scored[0];
  resultSummary.textContent = topPick
    ? `Top recommendation: ${topPick.name} from ${topPick.store}. It ranks highest because it aligns with the situation, filters, and budget better than the other available options.`
    : "No strong matches were found from the current store list.";
});

renderCategoryChips();
renderProducts(rankedProducts);
