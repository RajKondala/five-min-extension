// Popup script for configuring alert settings
document.addEventListener("DOMContentLoaded", () => {
  const intervalSelect = document.getElementById("interval-select");
  const saveBtn = document.getElementById("save-btn");
  const testBtn = document.getElementById("test-btn");
  const status = document.getElementById("status");
  const countdownTimer = document.getElementById("countdown-timer");
  const startStopBtn = document.getElementById("start-stop-btn");
  const customIntervalGroup = document.getElementById("custom-interval-group");
  const customMinutes = document.getElementById("custom-minutes");
  const customSeconds = document.getElementById("custom-seconds");

  let countdownInterval = null;
  let isTimerRunning = false;

  // Load current settings
  chrome.storage.sync.get(
    ["alertInterval", "alertIntervalSeconds", "isTimerRunning"],
    (result) => {
      if (result.alertIntervalSeconds) {
        // Load custom interval in seconds
        const totalSeconds = result.alertIntervalSeconds;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        // Check if it matches a preset
        const presetMinutes = Math.ceil(totalSeconds / 60);
        if (seconds === 0 && [1, 5, 10, 15, 30, 60].includes(presetMinutes)) {
          intervalSelect.value = presetMinutes.toString();
          customIntervalGroup.style.display = "none";
        } else {
          intervalSelect.value = "custom";
          customMinutes.value = minutes;
          customSeconds.value = seconds;
          customIntervalGroup.style.display = "block";
        }
      } else if (result.alertInterval) {
        // Legacy: convert minutes to seconds
        intervalSelect.value = result.alertInterval;
        customIntervalGroup.style.display = "none";
      } else {
        // No settings found - set default to custom 10 seconds
        intervalSelect.value = "custom";
        customMinutes.value = 0;
        customSeconds.value = 10;
        customIntervalGroup.style.display = "block";
        // Save the default
        chrome.storage.sync.set({ alertIntervalSeconds: 10 });
      }

      if (result.isTimerRunning !== undefined) {
        isTimerRunning = result.isTimerRunning;
        updateStartStopButton();
      }

      // Update the countdown display immediately with the loaded settings
      console.log(
        "About to call updateCountdownDisplay after loading settings"
      );
      setTimeout(() => updateCountdownDisplay(), 100);
      startCountdown();
    }
  );

  // Handle interval select change
  intervalSelect.addEventListener("change", () => {
    if (intervalSelect.value === "custom") {
      customIntervalGroup.style.display = "block";
    } else {
      customIntervalGroup.style.display = "none";
    }
    // Update countdown display immediately when preset is changed
    updateCountdownDisplay();
  });

  // Handle custom interval input changes
  customMinutes.addEventListener("input", () => {
    console.log("Custom minutes changed:", customMinutes.value);
    if (intervalSelect.value === "custom") {
      // Update countdown display immediately when custom values change
      updateCountdownDisplay();
    }
  });

  customSeconds.addEventListener("input", () => {
    console.log("Custom seconds changed:", customSeconds.value);
    if (intervalSelect.value === "custom") {
      // Update countdown display immediately when custom values change
      updateCountdownDisplay();
    }
  });

  // Save settings
  saveBtn.addEventListener("click", () => {
    let totalSeconds;

    if (intervalSelect.value === "custom") {
      const minutes = parseInt(customMinutes.value) || 0;
      const seconds = parseInt(customSeconds.value) || 0;
      totalSeconds = minutes * 60 + seconds;

      // Validation
      if (totalSeconds < 1) {
        showStatus("Minimum interval is 1 second!", "error");
        return;
      }
      if (totalSeconds > 3599) {
        // 59 minutes 59 seconds
        showStatus("Maximum interval is 59 minutes 59 seconds!", "error");
        return;
      }
    } else {
      // Convert preset minutes to seconds
      const selectedMinutes = parseInt(intervalSelect.value);
      totalSeconds = selectedMinutes * 60;
    }

    chrome.storage.sync.set(
      {
        alertIntervalSeconds: totalSeconds,
        alertInterval: Math.ceil(totalSeconds / 60), // Keep for legacy compatibility
      },
      () => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        let displayText = "";
        if (minutes > 0 && seconds > 0) {
          displayText = `${minutes}m ${seconds}s`;
        } else if (minutes > 0) {
          displayText = `${minutes} minute${minutes !== 1 ? "s" : ""}`;
        } else {
          displayText = `${seconds} second${seconds !== 1 ? "s" : ""}`;
        }

        showStatus(`Settings saved: ${displayText}!`, "success");
        startCountdown(); // Restart countdown with new interval
      }
    );
  });

  // Start/Stop timer
  startStopBtn.addEventListener("click", () => {
    if (isTimerRunning) {
      chrome.runtime.sendMessage({ action: "stopTimer" }, (response) => {
        if (chrome.runtime.lastError) {
          console.error("Runtime error:", chrome.runtime.lastError);
          showStatus("Error stopping timer", "error");
          return;
        }
        if (response && response.success) {
          isTimerRunning = false;
          updateStartStopButton();
          showStatus("Timer stopped!", "success");
        }
      });
    } else {
      // Save current interval settings before starting timer
      let totalSeconds;

      if (intervalSelect.value === "custom") {
        const minutes = parseInt(customMinutes.value) || 0;
        const seconds = parseInt(customSeconds.value) || 0;
        totalSeconds = minutes * 60 + seconds;

        // Validation
        if (totalSeconds < 1) {
          showStatus("Minimum interval is 1 second!", "error");
          return;
        }
        if (totalSeconds > 3599) {
          // 59 minutes 59 seconds
          showStatus("Maximum interval is 59 minutes 59 seconds!", "error");
          return;
        }
      } else {
        // Convert preset minutes to seconds
        const selectedMinutes = parseInt(intervalSelect.value);
        totalSeconds = selectedMinutes * 60;
      }

      // Save the interval settings first, then start timer
      chrome.storage.sync.set(
        {
          alertIntervalSeconds: totalSeconds,
          alertInterval: Math.ceil(totalSeconds / 60), // Keep for legacy compatibility
        },
        () => {
          // Now start the timer with the saved settings
          chrome.runtime.sendMessage({ action: "startTimer" }, (response) => {
            if (chrome.runtime.lastError) {
              console.error("Runtime error:", chrome.runtime.lastError);
              showStatus("Error starting timer", "error");
              return;
            }
            if (response && response.success) {
              isTimerRunning = true;
              updateStartStopButton();

              const minutes = Math.floor(totalSeconds / 60);
              const seconds = totalSeconds % 60;
              let displayText = "";
              if (minutes > 0 && seconds > 0) {
                displayText = `${minutes}m ${seconds}s`;
              } else if (minutes > 0) {
                displayText = `${minutes} minute${minutes !== 1 ? "s" : ""}`;
              } else {
                displayText = `${seconds} second${seconds !== 1 ? "s" : ""}`;
              }

              showStatus(`Timer started: ${displayText}!`, "success");
            }
          });
        }
      );
    }
  });

  // Test alert
  testBtn.addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        console.log("Testing alert on tab:", tabs[0].id, tabs[0].url);

        chrome.tabs.sendMessage(
          tabs[0].id,
          { action: "showAlert" },
          (response) => {
            if (chrome.runtime.lastError) {
              console.error(
                "Error sending test message:",
                chrome.runtime.lastError
              );
              showStatus("Error: " + chrome.runtime.lastError.message, "error");
            } else {
              console.log(
                "Test message sent successfully, response:",
                response
              );
              showStatus("Test alert sent!", "success");
            }
          }
        );
      } else {
        showStatus("Please navigate to a webpage to test the alert.", "error");
      }
    });
  });

  function showStatus(message, type) {
    status.textContent = message;
    status.className = `status ${type}`;

    // Clear status after 3 seconds
    setTimeout(() => {
      status.textContent = "";
      status.className = "status";
    }, 3000);
  }

  function startCountdown() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }

    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  function getCurrentIntervalInMs() {
    console.log(
      "getCurrentIntervalInMs called - intervalSelect.value:",
      intervalSelect.value
    );
    if (intervalSelect.value === "custom") {
      const minutes = parseInt(customMinutes.value) || 0;
      const seconds = parseInt(customSeconds.value) || 0;
      console.log(
        "Custom values - minutes:",
        customMinutes.value,
        "seconds:",
        customSeconds.value
      );
      console.log("Parsed values - minutes:", minutes, "seconds:", seconds);
      const totalSeconds = minutes * 60 + seconds;
      // Ensure minimum of 1 second
      const result = Math.max(1, totalSeconds) * 1000;
      console.log(
        `getCurrentIntervalInMs: custom ${minutes}m ${seconds}s = ${result}ms`
      );
      return result;
    } else {
      const minutes = parseInt(intervalSelect.value) || 1;
      const result = minutes * 60 * 1000;
      console.log(`getCurrentIntervalInMs: preset ${minutes}m = ${result}ms`);
      return result;
    }
  }

  function formatTime(timeInMs) {
    const minutes = Math.floor(timeInMs / (1000 * 60));
    const seconds = Math.floor((timeInMs % (1000 * 60)) / 1000);
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }

  function updateCountdownDisplay() {
    // Immediately update display with current interval setting
    const currentInterval = getCurrentIntervalInMs();
    console.log("updateCountdownDisplay: showing interval", currentInterval);
    countdownTimer.textContent = formatTime(currentInterval);
  }

  function updateCountdown() {
    console.log("updateCountdown() called");
    chrome.runtime.sendMessage({ action: "getTimeRemaining" }, (response) => {
      if (chrome.runtime.lastError) {
        console.error("Runtime error:", chrome.runtime.lastError);
        // Show current interval setting when there's an error
        const currentInterval = getCurrentIntervalInMs();
        console.log("Using fallback interval due to error:", currentInterval);
        countdownTimer.textContent = formatTime(currentInterval);
        return;
      }

      if (response && response.timeRemaining !== undefined) {
        const timeRemaining = response.timeRemaining;
        isTimerRunning = response.isTimerRunning;
        console.log(
          `Timer status: running=${isTimerRunning}, remaining=${timeRemaining}ms`
        );
        updateStartStopButton();

        if (isTimerRunning && timeRemaining > 0) {
          console.log("Showing actual remaining time:", timeRemaining);
          countdownTimer.textContent = formatTime(timeRemaining);
        } else if (isTimerRunning && timeRemaining <= 0) {
          console.log("Timer expired, showing 00:00");
          countdownTimer.textContent = "00:00";
        } else {
          // Timer is stopped - show the current interval setting
          const currentInterval = getCurrentIntervalInMs();
          console.log(
            "Timer stopped, showing current interval:",
            currentInterval
          );
          countdownTimer.textContent = formatTime(currentInterval);
        }
      } else {
        // No response - show current interval setting
        const currentInterval = getCurrentIntervalInMs();
        console.log("No response, showing current interval:", currentInterval);
        countdownTimer.textContent = formatTime(currentInterval);
      }
    });
  }

  function updateStartStopButton() {
    if (isTimerRunning) {
      startStopBtn.textContent = "Stop Timer";
      startStopBtn.className = "start-stop-btn stop";
    } else {
      startStopBtn.textContent = "Start Timer";
      startStopBtn.className = "start-stop-btn start";
    }
  }

  // Clean up interval when popup closes
  window.addEventListener("beforeunload", () => {
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }
  });
});
