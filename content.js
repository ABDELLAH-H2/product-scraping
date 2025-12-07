/**
 * Product Scraper - Content Script
 * Scrapes product information from WooCommerce product pages
 *
 * Configured for WooCommerce with Owl Carousel image galleries
 */

// =============== WOOCOMMERCE SELECTORS ===============
// Image selectors (in order of priority)
const IMAGE_SELECTORS = [
  'div[class="owl-item active"] img[class="woocommerce-main-image wp-post-image"]',
  'div[class="owl-stage-outer"] img[class="img-responsive"]',
  'div[class="owl-stage-outer"] img[class="woocommerce-main-thumb img-responsive"]',
];

// Product title selector
const TITLE_SELECTOR = ".product_title.entry-title.show-product-nav";

// Description selector
const DESCRIPTION_SELECTOR =
  ".description.woocommerce-product-details__short-description";
// =====================================================

/**
 * Scrape product from the current WooCommerce page
 * @returns {Array} Array of product objects with imageUrl, category, description
 */
function scrapeProducts() {
  const products = [];

  console.log("[Product Scraper] Scraping WooCommerce product page...");

  // Get product title (used as category since it's a single product page)
  const titleElement = document.querySelector(TITLE_SELECTOR);
  const productTitle = titleElement ? titleElement.innerText.trim() : "";
  console.log(`[Product Scraper] Product Title: ${productTitle}`);

  // Get product description
  const descriptionElement = document.querySelector(DESCRIPTION_SELECTOR);
  const description = descriptionElement
    ? descriptionElement.innerText.trim()
    : "";
  console.log(
    `[Product Scraper] Description: ${description.substring(0, 50)}...`
  );

  // Collect all unique image URLs
  const imageUrls = new Set();

  IMAGE_SELECTORS.forEach((selector) => {
    const images = document.querySelectorAll(selector);
    images.forEach((img) => {
      // Try multiple attributes to get the best quality image
      let url =
        img.getAttribute("data-large_image") ||
        img.getAttribute("data-src") ||
        img.getAttribute("data-lazy-src") ||
        img.getAttribute("src") ||
        "";

      // Convert relative to absolute URL
      if (url && !url.startsWith("http")) {
        url = new URL(url, window.location.origin).href;
      }

      if (url) {
        imageUrls.add(url);
      }
    });
  });

  console.log(`[Product Scraper] Found ${imageUrls.size} unique images`);

  // Create a product entry for each image
  imageUrls.forEach((imageUrl) => {
    products.push({
      imageUrl: imageUrl,
      category: productTitle, // Using title as category
      description: description,
    });
  });

  // If no images found, still capture title and description
  if (products.length === 0 && (productTitle || description)) {
    products.push({
      imageUrl: "",
      category: productTitle,
      description: description,
    });
  }

  return products;
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "scrapeProducts") {
    console.log("[Product Scraper] Received scrape request");

    const products = scrapeProducts();

    console.log(`[Product Scraper] Scraped ${products.length} products`);

    // Send data back to popup/background
    sendResponse({
      success: true,
      data: products,
      count: products.length,
    });
  }

  return true; // Keep message channel open
});

// Log when content script loads
console.log(
  "[Product Scraper] Content script loaded on:",
  window.location.href
);
