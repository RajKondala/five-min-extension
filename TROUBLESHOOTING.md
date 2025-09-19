# Chrome Extension Troubleshooting Guide

## Issue: Extension works with test.html but not as Chrome extension

### Step-by-Step Debugging:

#### 1. **Check Extension Loading**

- Go to `chrome://extensions/`
- Make sure "Developer mode" is ON (toggle in top right)
- Look for "Timed Alert Extension"
- Check if there are any error messages in red

#### 2. **Reload the Extension**

- Click the refresh/reload icon (↻) on your extension card
- This reloads all files with your latest changes

#### 3. **Check Background Script Console**

- Go to `chrome://extensions/`
- Find your extension and click "service worker" link
- This opens the background script console
- Look for logs like "Background script loaded" and "Loaded settings:"
- Check for any error messages in red

#### 4. **Test on Different Pages**

- Try the extension on different websites:
  - Regular websites (google.com, github.com, etc.)
  - Local files (file:///Users/admin/five_min_extension/debug.html)
  - The test page (file:///Users/admin/five_min_extension/test.html)

#### 5. **Check Content Script Injection**

- Open a regular webpage
- Press F12 to open Developer Tools
- Go to Console tab
- Look for "Content script loaded on: [URL]"
- If you don't see this, content script isn't loading

#### 6. **Test Popup Functionality**

- Click the extension icon
- Try clicking "Test Alert" button
- Check console for error messages
- Look at the countdown timer - does it show a time?

#### 7. **Manual Testing**

- Open the debug.html page: `file:///Users/admin/five_min_extension/debug.html`
- Click "Check Extension" button
- Click "Test Content Script" button
- This will help identify where the issue is

### Common Issues & Solutions:

#### **Issue: No content script logs**

**Solution:** Content script not injecting

- Check manifest.json permissions
- Try refreshing the target webpage
- Check if site blocks extensions

#### **Issue: "Extension context not available"**

**Solution:** Extension not properly loaded

- Reload extension in chrome://extensions/
- Check for manifest.json syntax errors
- Try removing and re-adding the extension

#### **Issue: Background script errors**

**Solution:** Check background script console

- Look for JavaScript errors
- Check if storage permissions work
- Verify timer logic

#### **Issue: Popup works but alerts don't show**

**Solution:** Content script communication problem

- Check if tabs have permission
- Try on different websites
- Look for content security policy blocks

### Files to Check:

1. **manifest.json** - Check permissions and paths
2. **background.js** - Check console for errors
3. **content.js** - Check if it loads on target pages
4. **popup.js** - Check if it can communicate with background

### Expected Console Messages:

**Background Script Console:**

```
Background script loaded
Loaded settings: {alertIntervalSeconds: 10, isTimerRunning: false}
Final alertIntervalSeconds: 10
Final isTimerRunning: false
```

**Webpage Console (when content script loads):**

```
Content script loaded on: https://example.com
```

**When timer triggers:**

```
showAlert() called - attempting to show alert
Active tabs found: 1
Sending message to tab: 123 https://example.com
Message sent successfully to content script
```

### Quick Fix Commands:

1. **Reload Extension:**

   - Go to chrome://extensions/
   - Click refresh icon on your extension

2. **Hard Reset:**

   - Remove extension
   - Add it back with "Load unpacked"

3. **Clear Extension Storage:**
   - Right-click extension icon → Options
   - Or reset in background console: `chrome.storage.sync.clear()`

### If All Else Fails:

1. Check Chrome version (need 88+ for Manifest V3)
2. Try in Incognito mode
3. Test with a simple website like google.com
4. Check system permissions and antivirus blocking

Let me know what you see in the background script console and I can help pinpoint the exact issue!
