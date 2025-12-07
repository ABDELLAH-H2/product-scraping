/**
 * Product Scraper - Background Service Worker
 * Handles extension lifecycle, script injection, and CSV file download
 */

// Listen for messages from popup/content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "downloadCSV") {
    handleDownload(message.data, sendResponse);
    return true; // Keep message channel open for async response
  }
  return false;
});

/**
 * Handle CSV download
 * @param {Array} productData - Array of product objects
 * @param {Function} sendResponse - Response callback
 */
async function handleDownload(productData, sendResponse) {
  try {
    if (!productData || productData.length === 0) {
      console.log("No product data received");
      sendResponse({ success: false, error: "No products found" });
      return;
    }

    // Convert array of objects to CSV string
    const csvContent = convertToCSV(productData);

    // Create data URL (service workers can't use Blob URLs)
    const base64 = btoa(unescape(encodeURIComponent(csvContent)));
    const dataUrl = `data:text/csv;base64,${base64}`;

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `product_data_${timestamp}.csv`;

    // Trigger download
    chrome.downloads.download(
      {
        url: dataUrl,
        filename: filename,
        saveAs: true,
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          console.error("Download failed:", chrome.runtime.lastError);
          sendResponse({
            success: false,
            error: chrome.runtime.lastError.message,
          });
        } else {
          console.log("Download started with ID:", downloadId);
          sendResponse({ success: true, downloadId: downloadId });
        }
      }
    );
  } catch (error) {
    console.error("Error creating download:", error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Convert an array of product objects to CSV format
 * @param {Array} data - Array of product objects
 * @returns {string} - CSV formatted string
 */
function convertToCSV(data) {
  // CSV Header
  const headers = ["Image URL", "Category", "Description"];

  // Escape function for CSV values
  const escapeCSV = (value) => {
    if (value === null || value === undefined) {
      return '""';
    }
    const stringValue = String(value).trim();
    // If value contains comma, newline, or double quote, wrap in quotes and escape existing quotes
    if (
      stringValue.includes(",") ||
      stringValue.includes("\n") ||
      stringValue.includes('"')
    ) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return `"${stringValue}"`;
  };

  // Build CSV rows
  const rows = data.map((product) => {
    return [
      escapeCSV(product.imageUrl),
      escapeCSV(product.category),
      escapeCSV(product.description),
    ].join(",");
  });

  // Combine header and rows
  return `"${headers.join('","')}"\n${rows.join("\n")}`;
}

// Log when service worker starts
console.log("Product Scraper background service worker loaded");
