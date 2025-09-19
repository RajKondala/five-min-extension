// Background service worker for timed alerts
let alertIntervalSeconds = 10; // Default to 10 seconds
let timerId = null;
let timerStartTime = null;
let isTimerRunning = false;

console.log("Background script loaded");

// Load saved interval setting
chrome.storage.sync.get(
  ["alertIntervalSeconds", "alertInterval", "isTimerRunning"],
  (result) => {
    console.log("Loaded settings:", result);

    if (result.alertIntervalSeconds) {
      alertIntervalSeconds = result.alertIntervalSeconds;
    } else if (result.alertInterval) {
      // Legacy support: convert minutes to seconds
      alertIntervalSeconds = result.alertInterval * 60;
    }

    if (result.isTimerRunning) {
      isTimerRunning = result.isTimerRunning;
      if (isTimerRunning) {
        console.log("Restoring timer state");
        startTimer();
      }
    }

    console.log("Final alertIntervalSeconds:", alertIntervalSeconds);
    console.log("Final isTimerRunning:", isTimerRunning);
  }
);

// Listen for changes to alert interval
chrome.storage.onChanged.addListener((changes) => {
  if (changes.alertIntervalSeconds) {
    alertIntervalSeconds = changes.alertIntervalSeconds.newValue;
    if (isTimerRunning) {
      restartTimer();
    }
  } else if (changes.alertInterval) {
    // Legacy support
    alertIntervalSeconds = changes.alertInterval.newValue * 60;
    if (isTimerRunning) {
      restartTimer();
    }
  }

  if (changes.isTimerRunning) {
    isTimerRunning = changes.isTimerRunning.newValue;
    if (isTimerRunning) {
      startTimer();
    } else {
      stopTimer();
    }
  }
});

function startTimer() {
  if (timerId) {
    clearInterval(timerId);
  }

  // Use seconds directly (no conversion needed)
  const intervalMs = alertIntervalSeconds * 1000;
  timerStartTime = Date.now();
  isTimerRunning = true;

  timerId = setInterval(() => {
    showAlert();
    // Restart the timer after showing alert
    timerStartTime = Date.now();
  }, intervalMs);

  const minutes = Math.floor(alertIntervalSeconds / 60);
  const seconds = alertIntervalSeconds % 60;
  let displayText = "";
  if (minutes > 0 && seconds > 0) {
    displayText = `${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    displayText = `${minutes} minute${minutes !== 1 ? "s" : ""}`;
  } else {
    displayText = `${seconds} second${seconds !== 1 ? "s" : ""}`;
  }

  console.log(`Timer started: ${displayText}`);
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  isTimerRunning = false;
  timerStartTime = null;
  console.log("Timer stopped");
}

function restartTimer() {
  if (isTimerRunning) {
    startTimer();
  }
}

function showAlert() {
  console.log("showAlert() called - attempting to show alert");

  // Try multiple strategies to find a suitable tab

  // Strategy 1: Get active tab in current window
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    console.log("Active tabs in current window found:", tabs.length);

    if (tabs.length > 0 && isTabSuitable(tabs[0])) {
      sendAlertToTab(tabs[0]);
      return;
    }

    // Strategy 2: Get active tab in any window
    chrome.tabs.query({ active: true }, (allActiveTabs) => {
      console.log("Active tabs in any window found:", allActiveTabs.length);

      const suitableTab = allActiveTabs.find((tab) => isTabSuitable(tab));
      if (suitableTab) {
        sendAlertToTab(suitableTab);
        return;
      }

      // Strategy 3: Get any regular tab
      chrome.tabs.query({}, (allTabs) => {
        console.log("All tabs found:", allTabs.length);

        const regularTab = allTabs.find((tab) => isTabSuitable(tab));
        if (regularTab) {
          console.log("Using fallback tab:", regularTab.id, regularTab.url);
          sendAlertToTab(regularTab);
        } else {
          console.log("No suitable tabs found for alert");
          // Could show notification instead
          showNotification();
        }
      });
    });
  });
}

function isTabSuitable(tab) {
  if (!tab || !tab.url) return false;

  // Skip restricted URLs
  const restrictedPrefixes = [
    "chrome://",
    "chrome-extension://",
    "edge://",
    "about:",
    "moz-extension://",
    "chrome-search://",
    "chrome-devtools://",
  ];

  const isRestricted = restrictedPrefixes.some((prefix) =>
    tab.url.startsWith(prefix)
  );
  console.log("Tab suitability check:", tab.url, "restricted:", isRestricted);

  return !isRestricted;
}

function sendAlertToTab(tab) {
  console.log("Sending message to tab:", tab.id, tab.url);

  chrome.tabs.sendMessage(tab.id, { action: "showAlert" }, (response) => {
    if (chrome.runtime.lastError) {
      console.error(
        "Error sending message to content script:",
        chrome.runtime.lastError.message
      );

      // Try to inject content script and CSS, then try again
      console.log("Attempting to inject content script and CSS...");

      // First inject CSS
      chrome.scripting.insertCSS(
        {
          target: { tabId: tab.id },
          files: ["styles.css"],
        },
        () => {
          if (chrome.runtime.lastError) {
            console.error(
              "Error injecting CSS:",
              chrome.runtime.lastError.message
            );
          } else {
            console.log("CSS injected successfully");
          }

          // Then inject content script
          chrome.scripting.executeScript(
            {
              target: { tabId: tab.id },
              files: ["content.js"],
            },
            () => {
              if (chrome.runtime.lastError) {
                console.error(
                  "Error injecting content script:",
                  chrome.runtime.lastError.message
                );
                // Fallback to notification
                showNotification();
              } else {
                console.log("Content script injected, retrying message...");
                // Wait a moment then try again
                setTimeout(() => {
                  chrome.tabs.sendMessage(
                    tab.id,
                    { action: "showAlert" },
                    (retryResponse) => {
                      if (chrome.runtime.lastError) {
                        console.error(
                          "Retry failed:",
                          chrome.runtime.lastError.message
                        );
                        showNotification();
                      } else {
                        console.log(
                          "Message sent successfully after injection"
                        );
                      }
                    }
                  );
                }, 200);
              }
            }
          );
        }
      );
    } else {
      console.log("Message sent successfully to content script");
    }
  });
}

function showNotification() {
  console.log("Showing notification as fallback");

  // Create a notification if no suitable tabs are available
  if (chrome.notifications) {
    chrome.notifications.create({
      type: "basic",
      iconUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
      title: "Time Alert!",
      message:
        "This is your scheduled reminder. Take a break, stretch, or check your posture!",
    });
  }

  // Restart timer for next alert (continuous alerts)
  if (isTimerRunning) {
    timerStartTime = Date.now();
  }
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Background received message:", message);

  if (message.action === "ping") {
    console.log("Ping received from:", sender);
    sendResponse({ pong: true, timestamp: Date.now() });
    return true;
  }

  if (message.action === "getTimeRemaining") {
    const timeRemaining = getTimeRemaining();
    sendResponse({ timeRemaining, isTimerRunning });
    return true; // Keep message channel open for async response
  }

  if (message.action === "startTimer") {
    startTimer();
    chrome.storage.sync.set({ isTimerRunning: true });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === "stopTimer") {
    stopTimer();
    chrome.storage.sync.set({ isTimerRunning: false });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === "showAlert") {
    console.log("Manual alert test requested");
    showAlert();
    sendResponse({ success: true });
    return true;
  }
});

function getTimeRemaining() {
  if (!timerStartTime || !isTimerRunning) return 0;

  const intervalMs = alertIntervalSeconds * 1000;
  const elapsedTime = Date.now() - timerStartTime;
  const remainingTime = Math.max(0, intervalMs - elapsedTime);

  return remainingTime;
}

// Start timer when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({ alertIntervalSeconds: 10, isTimerRunning: false });
});

// Restart timer when service worker wakes up
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.sync.get(
    ["alertIntervalSeconds", "alertInterval", "isTimerRunning"],
    (result) => {
      if (result.alertIntervalSeconds) {
        alertIntervalSeconds = result.alertIntervalSeconds;
      } else if (result.alertInterval) {
        // Legacy support
        alertIntervalSeconds = result.alertInterval * 60;
      }

      if (result.isTimerRunning) {
        isTimerRunning = result.isTimerRunning;
        if (isTimerRunning) {
          startTimer();
        }
      }
    }
  );
});
