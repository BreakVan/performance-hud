chrome.action.onClicked.addListener(async tab => {
  const tabId = tab.id;
  try {
    await chrome.scripting.executeScript({target:{tabId}, files:['hud.js']});
    await chrome.action.setBadgeText({tabId, text:''});
  } catch {
    await chrome.action.setBadgeText({tabId, text:'N/A'}).catch(() => {});
  }
});
