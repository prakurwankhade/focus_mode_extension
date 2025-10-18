// This function MUST be defined in popup.js so it can be called when the button is clicked.
// It is duplicated in background.js because the background script also needs to call it.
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

// Function to update the UI based on the current mode
function updateUI(isFocusModeOn) {
    const statusElement = document.getElementById('status');
    const toggleButton = document.getElementById('toggle-button');
    
    if (isFocusModeOn) {
        statusElement.textContent = 'ON';
        statusElement.style.color = 'red';
        toggleButton.textContent = 'Turn Off Focus Mode';
        toggleButton.style.backgroundColor = '#dc3545'; // Red
    } else {
        statusElement.textContent = 'OFF';
        statusElement.style.color = 'green';
        toggleButton.textContent = 'Turn On Focus Mode';
        toggleButton.style.backgroundColor = '#007bff'; // Blue
    }
}

// Function to inject/remove the content script on ALL currently open tabs
function applyFocusModeToTabs(isFocusModeOn, domainList) {
    chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
            if (tab.url && (tab.url.startsWith('http') || tab.url.startsWith('https'))) {
                chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    function: toggleContentScript,
                    args: [isFocusModeOn, domainList]
                }, (results) => {
                    if (chrome.runtime.lastError) {
                        console.error('Scripting injection failed for tab:', tab.url, chrome.runtime.lastError.message);
                    }
                });
            }
        });
    });
}

// Logic to run when the toggle button is clicked
document.getElementById('toggle-button').addEventListener('click', () => {
    chrome.storage.local.get(['isFocusModeOn', 'distractionList'], (result) => {
        const newState = !result.isFocusModeOn;
        const domainList = result.distractionList || '';
        
        chrome.storage.local.set({ 'isFocusModeOn': newState }, () => {
            updateUI(newState);
            applyFocusModeToTabs(newState, domainList);
        });
    });
});

// Logic to run when the save button is clicked
document.getElementById('save-button').addEventListener('click', () => {
    const listText = document.getElementById('distraction-list').value;
    chrome.storage.local.set({ 'distractionList': listText }, () => {
        const message = document.getElementById('save-message');
        message.textContent = 'List Saved!';
        setTimeout(() => message.textContent = '', 2000); // Clear message after 2s
        
        // Re-apply focus mode to all tabs to update the list immediately
        chrome.storage.local.get('isFocusModeOn', (result) => {
            if (result.isFocusModeOn) {
                applyFocusModeToTabs(true, listText);
            }
        });
    });
});

// Load the current state when the popup opens
document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.local.get(['isFocusModeOn', 'distractionList'], (result) => {
        const isFocusModeOn = result.isFocusModeOn || false; 
        const distractionList = result.distractionList || ''; // Default to empty string if not set

        updateUI(isFocusModeOn);
        document.getElementById('distraction-list').value = distractionList;
    });
});