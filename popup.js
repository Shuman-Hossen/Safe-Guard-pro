document.addEventListener("DOMContentLoaded", () => {
    const lockToggleBtn = document.getElementById("lock-toggle-btn");
    const blacklistUrl = document.getElementById("blacklist-url");
    const whitelistUrl = document.getElementById("whitelist-url");
    const blacklistUl = document.getElementById("blacklist-ul");
    const activeWhitelist = document.getElementById("active-whitelist");
    const wlDisplay = document.getElementById("wl-display");
    
    // Modal Elements
    const authModal = document.getElementById("auth-modal");
    const modalTitle = document.getElementById("modal-title");
    const modalDesc = document.getElementById("modal-desc");
    const authEmail = document.getElementById("auth-email");
    const authPass = document.getElementById("auth-pass");
    const btnSubmitAuth = document.getElementById("btn-submit-auth");

    let isLocked = true;
    let hasAdminPass = false;
    let pendingAction = null; // Stores what the user was trying to do before auth

    // Initialize
    function loadData() {
        chrome.storage.local.get(["adminPass", "isLocked", "customSites", "whitelistMode"], (data) => {
            hasAdminPass = !!data.adminPass;
            isLocked = hasAdminPass ? (data.isLocked !== false) : false; // Default unlocked if no pass
            
            updateLockUI();
            renderBlacklist(data.customSites || []);
            renderWhitelist(data.whitelistMode || "");
        });
    }
    loadData();

    function updateLockUI() {
        if (isLocked) {
            lockToggleBtn.className = "lock-btn locked-state";
            lockToggleBtn.innerText = "🔒 Locked";
        } else {
            lockToggleBtn.className = "lock-btn unlocked-state";
            lockToggleBtn.innerText = "🔓 Unlocked";
        }
    }

    // Modal Controller
    function requestAuth(actionCallback) {
        pendingAction = actionCallback;
        authModal.style.display = "flex";
        authPass.value = "";
        
        if (!hasAdminPass) {
            modalTitle.innerText = "Initial Setup";
            modalDesc.innerText = "Set a Gmail and Password to lock this extension permanently.";
            authEmail.style.display = "block";
        } else {
            modalTitle.innerText = "Unlock Required";
            modalDesc.innerText = "Enter your password to make changes.";
            authEmail.style.display = "none";
        }
    }

    document.getElementById("btn-cancel-auth").addEventListener("click", () => {
        authModal.style.display = "none";
        pendingAction = null;
    });

    btnSubmitAuth.addEventListener("click", () => {
        let pass = authPass.value;
        if (!hasAdminPass) {
            // First time setup
            let email = authEmail.value;
            if (email.includes("@gmail.com") && pass.length >= 4) {
                chrome.storage.local.set({ adminPass: pass, adminEmail: email, isLocked: true }, () => {
                    hasAdminPass = true;
                    isLocked = true;
                    authModal.style.display = "none";
                    if(pendingAction) pendingAction();
                    loadData();
                });
            } else { alert("Use a valid Gmail and Password (min 4 chars)."); }
        } else {
            // Login check
            chrome.storage.local.get("adminPass", (data) => {
                if (data.adminPass === pass) {
                    isLocked = false; // Unlock temporarily
                    chrome.storage.local.set({ isLocked: false }, () => {
                        authModal.style.display = "none";
                        if(pendingAction) pendingAction();
                        loadData();
                    });
                } else { alert("Incorrect Password!"); }
            });
        }
    });

    // Toggle Lock Button
    lockToggleBtn.addEventListener("click", () => {
        if (isLocked) {
            requestAuth(null); // Just unlock
        } else {
            isLocked = true;
            chrome.storage.local.set({ isLocked: true }, loadData);
        }
    });

    // Add Blacklist
    document.getElementById("btn-add-blacklist").addEventListener("click", () => {
        let site = blacklistUrl.value.toLowerCase().trim();
        if (!site) return;
        
        let action = () => {
            chrome.storage.local.get(["customSites"], (data) => {
                let sites = data.customSites || [];
                if (!sites.includes(site)) {
                    sites.push(site);
                    chrome.storage.local.set({ customSites: sites, isLocked: true }, () => {
                        blacklistUrl.value = "";
                        loadData();
                    });
                }
            });
        };

        if (isLocked && hasAdminPass) requestAuth(action);
        else if (!hasAdminPass) requestAuth(action); // Prompt setup on first use
        else action();
    });

    // Set Whitelist
    document.getElementById("btn-set-whitelist").addEventListener("click", () => {
        let site = whitelistUrl.value.toLowerCase().trim();
        if (!site) return;

        let action = () => {
            chrome.storage.local.set({ whitelistMode: site, isLocked: true }, () => {
                whitelistUrl.value = "";
                loadData();
            });
        };

        if (isLocked && hasAdminPass) requestAuth(action);
        else if (!hasAdminPass) requestAuth(action);
        else action();
    });

    // Clear Whitelist
    document.getElementById("btn-clear-wl").addEventListener("click", () => {
        let action = () => { chrome.storage.local.set({ whitelistMode: "", isLocked: true }, loadData); };
        if (isLocked) requestAuth(action); else action();
    });

    // Rendering Lists
    function renderBlacklist(sites) {
        blacklistUl.innerHTML = "";
        sites.forEach((site, index) => {
            let li = document.createElement("li");
            let delBtn = isLocked ? "🔒" : `<button class='delete-btn' data-index='${index}'>❌</button>`;
            li.innerHTML = `<span>${site}</span> ${delBtn}`;
            blacklistUl.appendChild(li);
        });

        if (!isLocked) {
            document.querySelectorAll(".delete-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    sites.splice(e.target.getAttribute("data-index"), 1);
                    chrome.storage.local.set({ customSites: sites }, loadData);
                });
            });
        }
    }

    function renderWhitelist(site) {
        if (site) {
            activeWhitelist.style.display = "block";
            wlDisplay.innerText = site;
        } else {
            activeWhitelist.style.display = "none";
        }
    }
});