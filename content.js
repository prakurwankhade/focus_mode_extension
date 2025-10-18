// This function will be executed in the context of the active tab (content script)
function toggleContentScript(isFocusModeOn, domainList) {
    const domains = domainList.split('\n').map(d => d.trim()).filter(d => d.length > 0);
    const currentDomain = window.location.hostname.replace(/^www\./, '');
    let isDistraction = false;

    // Check if the current domain is in the distraction list
    for (const domain of domains) {
        if (currentDomain.includes(domain)) {
            isDistraction = true;
            break;
        }
    }

    const overlayId = 'focus-mode-overlay';
    let overlay = document.getElementById(overlayId);

    if (isFocusModeOn && isDistraction) {
        // Focus Mode ON and is a distraction site -> Apply overlay
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = overlayId;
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
                justify-content: center;
                align-items: center;
                z-index: 2147483647; /* Highest possible z-index */
                text-align: center;
                font-family: sans-serif;
            `;
            overlay.innerHTML = '🛑 **FOCUS MODE IS ON** 🛑<br><br>Get Back To Work!';
            document.body.appendChild(overlay);
        }
    } else {
        // Focus Mode OFF or not a distraction site -> Remove overlay
        if (overlay) {
            overlay.remove();
        }
    }
}