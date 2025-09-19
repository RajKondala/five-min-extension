# Timed Alert Chrome Extension

A Chrome extension that shows configurable modal alerts at regular intervals to remind you to take breaks, check your posture, or stay hydrated.

## Features

- ✅ Configurable alert intervals (1, 5, 10, 15, 30 minutes, or 1 hour)
- ✅ Modal alert window with background blur effect
- ✅ Dismissible alerts (click dismiss, press Escape, or click outside)
- ✅ Test alert functionality
- ✅ Clean, modern UI
- ✅ Works on all websites
- ✅ Dark mode support
- ✅ Responsive design

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" by toggling the switch in the top right
3. Click "Load unpacked" button
4. Select the folder containing this extension (`five_min_extension`)
5. The extension should now appear in your extensions list

## Usage

1. Click the extension icon in the Chrome toolbar to open settings
2. Select your preferred alert interval from the dropdown
3. Click "Save Settings" to apply your changes
4. Use "Test Alert" to see how the alert will appear
5. The extension will automatically show alerts at your configured interval

## Files Structure

```
five_min_extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker for timer management
├── content.js            # Content script for modal injection
├── popup.html            # Settings popup HTML
├── popup.js              # Settings popup JavaScript
├── popup.css             # Settings popup styles
├── styles.css            # Modal alert styles
└── README.md             # This file
```

## How It Works

1. **Background Script**: Manages the timer and sends messages to active tabs
2. **Content Script**: Receives messages and injects modal alerts into web pages
3. **Popup Interface**: Allows users to configure alert intervals
4. **Modal Alert**: Shows as an overlay with background blur effect

## Customization

You can modify the alert message by editing the `modalMessage.textContent` in `content.js`.

To add more interval options, update both the `popup.html` select options and ensure the background script handles the new values.

## Browser Compatibility

This extension is built for Chrome using Manifest V3 and should work on:

- Chrome 88+
- Edge 88+
- Other Chromium-based browsers

## Privacy

This extension:

- Stores settings locally using Chrome's storage API
- Does not collect or transmit any personal data
- Only runs on active tabs when showing alerts
- Does not track browsing history

## Troubleshooting

**Alerts not showing?**

- Make sure the extension is enabled
- Try the "Test Alert" button to verify functionality
- Check that you're on a regular webpage (not chrome:// pages)

**Settings not saving?**

- Refresh the extension by disabling and re-enabling it
- Check Chrome's developer console for any errors

## License

This project is open source and available under the MIT License.
