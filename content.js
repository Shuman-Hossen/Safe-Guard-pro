const fixedBadWords = ["porn", "xxx", "sex", "casino", "bet365", "gambling", "1xbet", "baji", "betting"];

function blockPage(reasonText) {
    window.stop(); 
    document.open();
    document.write(`
        <!DOCTYPE html>
        <html>
        <head><title>Access Denied</title></head>
        <body style="background:#0f172a; color:white; text-align:center; padding-top:100px; font-family:sans-serif; margin:0; height:100vh;">
            <div style="max-width:500px; margin:0 auto; background:#1e293b; padding:40px; border-radius:20px; border:1px solid #334155; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
                <h1 style="color:#f87171; font-size:50px; margin:0;">🛑</h1>
                <h2 style="margin-top:10px;">Access Denied</h2>
                <p style="color:#94a3b8; font-size:18px;">${reasonText}</p>
                <p style="font-size:12px; color:#64748b; margin-top:30px;">🛡️ SafeGuard Pro Active</p>
            </div>
        </body>
        </html>
    `);
    document.close();
}

function checkAndBlock() {
    chrome.storage.local.get(["customSites", "isLocked", "whitelistMode"], (data) => {
        // Jodi unlock thake, tahole block disabled thakbe jate tumi setting change korte paro
        if (data.isLocked === false) return; 

        const url = window.location.href.toLowerCase();
        const title = document.title.toLowerCase();
        
        // Mode 1: Whitelist Mode (Focus Mode)
        if (data.whitelistMode && data.whitelistMode.trim() !== "") {
            const allowedSite = data.whitelistMode.toLowerCase();
            // Jodi present URL-er moddhe allowed site na thake (ebong eta chrome-er nijer page na hoy), block kore dao
            if (!url.includes(allowedSite) && !url.startsWith("chrome://") && !url.startsWith("chrome-extension://")) {
                blockPage(`Single App Mode is ON. Only <b>${allowedSite}</b> is allowed to run right now.`);
                return; // Stop further checking
            }
        }

        // Mode 2: Normal Blacklist Mode
        const customSites = data.customSites || [];
        const allWords = fixedBadWords.concat(customSites);

        for (let word of allWords) {
            if (url.includes(word) || title.includes(word)) {
                blockPage("This website has been permanently blocked by Admin.");
                break;
            }
        }
    });
}

checkAndBlock();

const observer = new MutationObserver(() => {
    checkAndBlock();
});
observer.observe(document, { childList: true, subtree: true });