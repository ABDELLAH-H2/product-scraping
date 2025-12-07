/**
 * Product Scraper - Popup Script
 * Handles scraping images + product info and download
 */

document.addEventListener("DOMContentLoaded", () => {
  const scrapeButton = document.getElementById("scrapeButton");
  const statusDiv = document.getElementById("status");
  const resultsDiv = document.getElementById("results");
  const productCount = document.getElementById("productCount");

  function updateStatus(message, type = "") {
    statusDiv.textContent = message;
    statusDiv.className = "status";
    if (type) statusDiv.classList.add(type);
  }

  function showResults(count) {
    productCount.textContent = count;
    resultsDiv.classList.remove("hidden");
  }

  function hideResults() {
    resultsDiv.classList.add("hidden");
  }

  function resetButton() {
    scrapeButton.disabled = false;
    scrapeButton.classList.remove("loading");
  }

  scrapeButton.addEventListener("click", async () => {
    scrapeButton.disabled = true;
    scrapeButton.classList.add("loading");
    updateStatus("Scanning page...");
    hideResults();

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab) throw new Error("No active tab found");

      if (
        tab.url.startsWith("chrome://") ||
        tab.url.startsWith("chrome-extension://")
      ) {
        throw new Error("Cannot access Chrome pages");
      }

      chrome.tabs.sendMessage(
        tab.id,
        { action: "getProductData" },
        async (response) => {
          if (chrome.runtime.lastError) {
            updateStatus("Injecting scraper...");

            try {
              await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ["content.js"],
              });

              setTimeout(() => {
                chrome.tabs.sendMessage(
                  tab.id,
                  { action: "getProductData" },
                  handleResponse
                );
              }, 200);
            } catch (error) {
              updateStatus(`Error: ${error.message}`, "error");
              resetButton();
            }
            return;
          }

          handleResponse(response);
        }
      );
    } catch (error) {
      updateStatus(`Error: ${error.message}`, "error");
      resetButton();
    }
  });

  function handleResponse(response) {
    if (!response || !response.success) {
      updateStatus("No response from page", "error");
      resetButton();
      return;
    }

    const { imageUrls, category, description, pageTitle } = response;

    if ((!imageUrls || imageUrls.length === 0) && !category && !description) {
      updateStatus("No product data found", "error");
      showResults(0);
      resetButton();
      return;
    }

    showResults(imageUrls?.length || 0);
    updateStatus(`Downloading ${imageUrls?.length || 0} images + info...`);

    const folderName =
      pageTitle
        .replace(/[^a-zA-Z0-9 ]/g, "")
        .replace(/\s+/g, "_")
        .substring(0, 50) || "product";

    chrome.runtime.sendMessage(
      {
        action: "downloadAll",
        data: {
          imageUrls: imageUrls || [],
          category: category || "",
          description: description || "",
          folderName: folderName,
        },
      },
      (downloadResponse) => {
        if (chrome.runtime.lastError) {
          updateStatus(`Error: ${chrome.runtime.lastError.message}`, "error");
          resetButton();
          return;
        }

        if (downloadResponse && downloadResponse.success) {
          let msg = `✓ ${downloadResponse.downloaded} images + CSV`;
          if (downloadResponse.failed > 0) {
            msg += ` (${downloadResponse.failed} failed)`;
          }
          updateStatus(msg, "success");
        } else {
          updateStatus(downloadResponse?.error || "Download failed", "error");
        }

        resetButton();
      }
    );
  }
});
