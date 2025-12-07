/**
 * Product Scraper - Content Script
 * Scrapes product images AND information from WooCommerce product pages
 */

// =============== WOOCOMMERCE SELECTORS ===============
const IMAGE_SELECTORS = [
  'div[class="owl-item active"] img[class="woocommerce-main-image wp-post-image"]',
  'div[class="owl-stage-outer"] img[class="img-responsive"]',
  'div[class="owl-stage-outer"] img[class="woocommerce-main-thumb img-responsive"]',
];

const TITLE_SELECTOR = ".product_title.entry-title.show-product-nav";
const DESCRIPTION_SELECTOR =
  ".description.woocommerce-product-details__short-description";
// =====================================================

/**
 * Collect all product data (images, title, description)
 * @returns {Object} Product data object
 */
function collectProductData() {
  console.log("[Product Scraper] Collecting product data...");

  // Get product title (category)
  const titleElement = document.querySelector(TITLE_SELECTOR);
  const category = titleElement ? titleElement.innerText.trim() : "";
  console.log(`[Product Scraper] Category/Title: ${category}`);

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
    console.log(
      `[Product Scraper] Selector "${selector}" found ${images.length} images`
    );

    images.forEach((img) => {
      let url =
        img.getAttribute("data-large_image") ||
        img.getAttribute("data-src") ||
        img.getAttribute("data-lazy-src") ||
        img.getAttribute("src") ||
        "";

      if (url && !url.startsWith("http")) {
        url = new URL(url, window.location.origin).href;
      }

      if (url && !url.includes("placeholder") && !url.includes("data:image")) {
        imageUrls.add(url);
      }
    });
  });

  const urls = Array.from(imageUrls);
  console.log(`[Product Scraper] Total unique images: ${urls.length}`);

  return {
    imageUrls: urls,
    category: category,
    description: description,
    pageTitle: document.title,
    count: urls.length,
  };
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getProductData") {
    console.log("[Product Scraper] Received scrape request");

    const productData = collectProductData();

    sendResponse({
      success: true,
      ...productData,
    });
  }

  return true;
});

console.log(
  "[Product Scraper] Content script loaded on:",
  window.location.href
);
