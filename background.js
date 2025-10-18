// This function contains the core logic to inject into the tab.
// It is duplicated from popup.js because the background service worker needs 
// to execute it when tabs navigate.
function toggleContentScript(isFocusModeOn, domainList) {
    const domains = domainList.split('\n').map(d => d.trim()).filter(d => d.length > 0);
    const currentHostname = window.location.hostname;
    
    let isDistraction = false;
    for (const domain of domains) {
        if (currentHostname.endsWith(domain)) {
            isDistraction = true;
            break;
        }
    }

    const overlayId = 'focus-mode-overlay';
    let overlay = document.getElementById(overlayId);

    if (isFocusModeOn && isDistraction) {
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = overlayId;
            overlay.innerHTML = '🛑 **FOCUS MODE IS ON** 🛑<br><br>Get Back To Work!';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.9);
                color: white;
                font-size: 3em;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                z-index: 2147483647; 
                text-align: center;
                font-family: sans-serif;
                padding: 20px;
                box-sizing: border-box;
            `;
            document.body.appendChild(overlay);
        }
    } else {
        if (overlay) {
            overlay.remove();
        }
    }
}


// --- CRITICAL FIX: PERSISTENT LISTENER FOR TAB NAVIGATION ---
// This runs constantly in the background (Service Worker).
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // Check for "complete" status to ensure the URL is fully loaded and ready to be blocked
    if (changeInfo.status === 'complete' && tab.url && (tab.url.startsWith('http') || tab.url.startsWith('https'))) {
        chrome.storage.local.get(['isFocusModeOn', 'distractionList'], (result) => {
            const isFocusModeOn = result.isFocusModeOn || false; 
            const domainList = result.distractionList || '';

            if (isFocusModeOn) {
                // Execute the script on the single tab that just updated
                chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    function: toggleContentScript,
                    args: [isFocusModeOn, domainList]
                }).catch(error => {
                    // This often catches errors on pages like chrome://extensions that can't be scripted
                    if (error) {
                        console.log(`Could not script ${tab.url}: ${error.message}`);
                    }
                });
            }
        });
    }
});