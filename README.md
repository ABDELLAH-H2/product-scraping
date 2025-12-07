# Product Scraper Chrome Extension

A Chrome Extension that scrapes product information (image URLs, category, description) from webpages and exports them as a CSV file.

## 📁 File Structure

```
product-scraping/
├── manifest.json      # Extension manifest (v3)
├── background.js      # Service worker for CSV generation & download
├── content.js         # Content script for page scraping
├── popup.html         # Extension popup UI
├── popup.css          # Popup styling
├── popup.js           # Popup interaction logic
├── icons/             # Extension icons (16, 48, 128px)
└── README.md
```

## 🚀 Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select this `product-scraping` folder
5. The extension icon will appear in your toolbar

## 🎯 Usage

1. Navigate to any e-commerce or product listing page
2. Click the **Product Scraper** extension icon
3. Click the **Scrape Products** button
4. A CSV file will download with the scraped data

## ⚙️ Customizing Selectors

The default CSS selectors are placeholders. To scrape a specific website, edit `content.js`:

```javascript
// =============== PLACEHOLDER SELECTORS - CUSTOMIZE THESE ===============
const PRODUCT_CONTAINER_SELECTOR = ".product-item"; // Main product container
const IMAGE_SELECTOR = ".product-image img"; // Product image
const CATEGORY_SELECTOR = ".product-category"; // Category text
const DESCRIPTION_SELECTOR = ".product-description"; // Description/title text
// ========================================================================
```

### Example Selectors for Popular Sites

**Amazon:**

```javascript
const PRODUCT_CONTAINER_SELECTOR =
  '.s-result-item[data-component-type="s-search-result"]';
const IMAGE_SELECTOR = ".s-image";
const CATEGORY_SELECTOR = ".a-color-secondary .a-size-base";
const DESCRIPTION_SELECTOR = "h2 a span";
```

**eBay:**

```javascript
const PRODUCT_CONTAINER_SELECTOR = ".s-item";
const IMAGE_SELECTOR = ".s-item__image img";
const CATEGORY_SELECTOR = ".s-item__subtitle";
const DESCRIPTION_SELECTOR = ".s-item__title";
```

## 📊 CSV Output Format

The exported CSV file includes these columns:

| Column      | Description                   |
| ----------- | ----------------------------- |
| Image URL   | Full URL to the product image |
| Category    | Product category text         |
| Description | Product description or title  |

## 🔧 Permissions Used

- **activeTab**: Access current tab for scraping
- **scripting**: Inject content scripts
- **downloads**: Download the generated CSV file

## 🎨 Adding Icons

Create PNG icons and place them in the `icons/` folder:

- `icon16.png` (16x16 pixels)
- `icon48.png` (48x48 pixels)
- `icon128.png` (128x128 pixels)

You can use any icon or the SVG placeholder provided.

## 📝 License

MIT License - Feel free to modify and use as needed.
