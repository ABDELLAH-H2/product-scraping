/**
 * Product Scraper - Popup Script
 * Handles button click and communication between content script and background
 */

document.addEventListener("DOMContentLoaded", () => {
  const scrapeButton = document.getElementById("scrapeButton");
  const statusDiv = document.getElementById("status");
  const resultsDiv = document.getElementById("results");
  const productCount = document.getElementById("productCount");

  /**
   * Update status message with styling
   * @param {string} message - Status message
   * @param {string} type - 'success', 'error', or empty
   */
  function updateStatus(message, type = "") {
    statusDiv.textContent = message;
    statusDiv.className = "status";
    if (type) {
      statusDiv.classList.add(type);
    }
  }

  /**
   * Show/update results count
   * @param {number} count - Number of products found
   */
  function showResults(count) {
    productCount.textContent = count;
    resultsDiv.classList.remove("hidden");
  }

  /**
   * Hide results
   */
  function hideResults() {
    resultsDiv.classList.add("hidden");
  }

  /**
   * Handle scrape button click
   */
  scrapeButton.addEventListener("click", async () => {
    // Disable button and show loading state
    scrapeButton.disabled = true;
    scrapeButton.classList.add("loading");
    updateStatus("Scanning page for products...");
    hideResults();

    try {
      // Get the current active tab
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab) {
        throw new Error("No active tab found");
      }

      // Check if we can access this tab
      if (
        tab.url.startsWith("chrome://") ||
        tab.url.startsWith("chrome-extension://")
      ) {
        throw new Error("Cannot scrape Chrome internal pages");
      }

      // Send message to content script to scrape products
      chrome.tabs.sendMessage(
        tab.id,
        { action: "scrapeProducts" },
        (response) => {
          if (chrome.runtime.lastError) {
            // Content script might not be loaded, try injecting it
            updateStatus("Injecting scraper...", "");

            chrome.scripting
              .executeScript({
                target: { tabId: tab.id },
                files: ["content.js"],
              })
              .then(() => {
                // Retry after injection
                setTimeout(() => {
                  chrome.tabs.sendMessage(
                    tab.id,
                    { action: "scrapeProducts" },
                    handleScrapeResponse
                  );
                }, 100);
              })
              .catch((error) => {
                handleError(error);
              });
            return;
          }

          handleScrapeResponse(response);
        }
      );
    } catch (error) {
      handleError(error);
    }
  });

  /**
   * Handle scrape response from content script
   * @param {Object} response - Response from content script
   */
  function handleScrapeResponse(response) {
    if (!response) {
      handleError(new Error("No response from page"));
      return;
    }

    if (!response.success) {
      handleError(new Error(response.error || "Scraping failed"));
      return;
    }

    const products = response.data;

    if (!products || products.length === 0) {
      updateStatus("No products found. Check selectors.", "error");
      showResults(0);
      resetButton();
      return;
    }

    // Show products found
    showResults(products.length);
    updateStatus("Generating CSV...", "");

    // Send data to background script for CSV creation
    chrome.runtime.sendMessage(
      {
        action: "downloadCSV",
        data: products,
      },
      (downloadResponse) => {
        if (chrome.runtime.lastError) {
          handleError(chrome.runtime.lastError);
          return;
        }

        if (downloadResponse && downloadResponse.success) {
          updateStatus("✓ CSV downloaded!", "success");
        } else {
          updateStatus("Download initiated", "success");
        }

        resetButton();
      }
    );
  }

  /**
   * Handle errors
   * @param {Error} error - Error object
   */
  function handleError(error) {
    console.error("[Product Scraper]", error);
    updateStatus(error.message || "An error occurred", "error");
    resetButton();
  }

  /**
   * Reset button state
   */
  function resetButton() {
    scrapeButton.disabled = false;
    scrapeButton.classList.remove("loading");
  }
});
