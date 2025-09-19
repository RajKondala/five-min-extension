// Content script to show modal alerts
let alertModal = null;
let backdropBlur = null;

console.log("Content script loaded on:", window.location.href);

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Content script received message:", message);

  if (message.action === "showAlert") {
    console.log("Showing modal alert...");
    showModal();
    sendResponse({ success: true });
  }

  return true; // Keep message channel open
});

function showModal() {
  console.log("showModal() called");

  // Don't create multiple modals
  if (alertModal) {
    console.log("Modal already exists, skipping");
    return;
  }

  console.log("Creating new modal...");

  // Create backdrop blur overlay
  backdropBlur = document.createElement("div");
  backdropBlur.id = "timed-alert-backdrop";
  backdropBlur.className = "timed-alert-backdrop";

  // Create modal container
  alertModal = document.createElement("div");
  alertModal.id = "timed-alert-modal";
  alertModal.className = "timed-alert-modal";

  // Create modal content
  const modalContent = document.createElement("div");
  modalContent.className = "timed-alert-content";

  // Create modal header
  const modalHeader = document.createElement("h2");
  modalHeader.textContent = "Time Alert!";
  modalHeader.className = "timed-alert-header";

  // Create modal message
  const modalMessage = document.createElement("p");
  modalMessage.textContent =
    "This is your scheduled reminder. Take a break, stretch, or check your posture!";
  modalMessage.className = "timed-alert-message";

  // Create dismiss button
  const dismissButton = document.createElement("button");
  dismissButton.textContent = "Dismiss";
  dismissButton.className = "timed-alert-dismiss";
  dismissButton.onclick = dismissModal;

  // Assemble modal (no close button X)
  modalContent.appendChild(modalHeader);
  modalContent.appendChild(modalMessage);
  modalContent.appendChild(dismissButton);
  alertModal.appendChild(modalContent);

  // Add to page
  document.body.appendChild(backdropBlur);
  document.body.appendChild(alertModal);

  // Focus the dismiss button for accessibility
  setTimeout(() => {
    dismissButton.focus();
  }, 100);

  console.log("Modal created and added to page successfully");
}

function dismissModal() {
  if (alertModal) {
    alertModal.remove();
    alertModal = null;
  }
  if (backdropBlur) {
    backdropBlur.remove();
    backdropBlur = null;
  }
}

// Clean up if page is being unloaded
window.addEventListener("beforeunload", () => {
  dismissModal();
});
