// Background service worker for timed alerts
let alertInterval = 1; // Default to// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getTimeRemaining") {
    const timeRemaining = getTimeRemaining();
    sendResponse({ timeRemaining, isTimerRunning });
  }
  if (message.action === "startTimer") {
    startTimer();
    chrome.storage.sync.set({ isTimerRunning: true });
    sendResponse({ success: true });
  }
  if (message.action === "stopTimer") {
    stopTimer();
    chrome.storage.sync.set({ isTimerRunning: false });
    sendResponse({ success: true });
  }
});
te;
let timerId = null;
let timerStartTime = null;
let isTimerRunning = false;

// Load saved interval setting
chrome.storage.sync.get(["alertInterval", "isTimerRunning"], (result) => {
  if (result.alertInterval) {
    alertInterval = result.alertInterval;
  }
  if (result.isTimerRunning) {
    isTimerRunning = result.isTimerRunning;
    if (isTimerRunning) {
      startTimer();
    }
  }
});

// Listen for changes to alert interval
chrome.storage.onChanged.addListener((changes) => {
  if (changes.alertInterval) {
    alertInterval = changes.alertInterval.newValue;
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

  // Convert minutes to milliseconds
  const intervalMs = alertInterval * 60 * 1000;
  timerStartTime = Date.now();
  isTimerRunning = true;

  timerId = setInterval(() => {
    showAlert();
  }, intervalMs);

  console.log(`Timer started: ${alertInterval} minute(s)`);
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
  // Get active tab and inject alert
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { action: "showAlert" });
    }
  });

  // Reset timer start time for next countdown
  timerStartTime = Date.now();
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getTimeRemaining") {
    const timeRemaining = getTimeRemaining();
    sendResponse({ timeRemaining });
  }
});

function getTimeRemaining() {
  if (!timerStartTime || !isTimerRunning) return 0;

  const intervalMs = alertInterval * 60 * 1000;
  const elapsedTime = Date.now() - timerStartTime;
  const remainingTime = Math.max(0, intervalMs - elapsedTime);

  return remainingTime;
} // Start timer when extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({ alertInterval: 1, isTimerRunning: false });
});

// Restart timer when service worker wakes up
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.sync.get(["alertInterval", "isTimerRunning"], (result) => {
    if (result.alertInterval) {
      alertInterval = result.alertInterval;
    }
    if (result.isTimerRunning) {
      isTimerRunning = result.isTimerRunning;
      if (isTimerRunning) {
        startTimer();
      }
    }
  });
});
