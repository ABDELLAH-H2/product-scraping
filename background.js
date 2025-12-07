/**
 * Product Scraper - Background Service Worker
 * Handles image downloading, ZIP creation, and CSV generation
 */

importScripts("jszip.min.js");

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "downloadAll") {
    downloadAllContent(message.data, sendResponse);
    return true;
  }
  return false;
});

/**
 * Download images as ZIP and create CSV with product info
 * @param {Object} data - Product data with imageUrls, category, description
 * @param {Function} sendResponse - Response callback
 */
async function downloadAllContent(data, sendResponse) {
  const { imageUrls, category, description, folderName } = data;
  const zip = new JSZip();
  const folder = zip.folder(folderName || "product_images");

  let downloaded = 0;
  let failed = 0;

  console.log(
    `[Product Scraper] Starting download of ${imageUrls.length} images`
  );

  // Download all images
  const downloadPromises = imageUrls.map(async (url, index) => {
    try {
      let filename = url.split("/").pop().split("?")[0];
      const ext = filename.includes(".") ? "" : ".jpg";
      filename = `image_${String(index + 1).padStart(
        3,
        "0"
      )}_${filename}${ext}`;

      const response = await fetch(url, { mode: "cors", credentials: "omit" });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();

      folder.file(filename, arrayBuffer);
      downloaded++;

      console.log(`[Product Scraper] Downloaded: ${filename}`);
    } catch (error) {
      console.error(`[Product Scraper] Failed: ${url}:`, error.message);
      failed++;
    }
  });

  await Promise.all(downloadPromises);

  // Create CSV content with product info
  const csvContent = createCSV(category, description);
  folder.file("product_info.csv", csvContent);

  // Also add a text file with the info for easy reading
  const infoText = `Product Information
==================

Category/Title: ${category}

Description:
${description}

Images: ${imageUrls.length}
${imageUrls.map((url, i) => `${i + 1}. ${url}`).join("\n")}
`;
  folder.file("product_info.txt", infoText);

  if (downloaded === 0 && imageUrls.length > 0) {
    sendResponse({
      success: false,
      error: "Failed to download images (CORS blocked)",
      downloaded: 0,
      failed: imageUrls.length,
    });
    return;
  }

  try {
    console.log("[Product Scraper] Creating ZIP file...");
    const zipBlob = await zip.generateAsync({
      type: "base64",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    const dataUrl = `data:application/zip;base64,${zipBlob}`;
    const timestamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:-]/g, "");
    const zipFilename = `${folderName || "product"}_${timestamp}.zip`;

    chrome.downloads.download(
      {
        url: dataUrl,
        filename: zipFilename,
        saveAs: true,
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            error: chrome.runtime.lastError.message,
            downloaded,
            failed,
          });
        } else {
          sendResponse({
            success: true,
            downloadId,
            downloaded,
            failed,
            filename: zipFilename,
            hasCSV: true,
          });
        }
      }
    );
  } catch (error) {
    console.error("[Product Scraper] ZIP creation failed:", error);
    sendResponse({ success: false, error: error.message, downloaded, failed });
  }
}

/**
 * Create CSV content with product information (Category + Description only)
 */
function createCSV(category, description) {
  const escapeCSV = (value) => {
    if (!value) return '""';
    const str = String(value).trim();
    if (str.includes(",") || str.includes("\n") || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return `"${str}"`;
  };

  const headers = '"Category","Description"';
  const row = `${escapeCSV(category)},${escapeCSV(description)}`;

  return `${headers}\n${row}`;
}

console.log("[Product Scraper] Background service worker loaded");
