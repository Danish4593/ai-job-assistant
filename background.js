
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "openChatGPT" && message.prompt) {

    chrome.storage.local.set({
      pendingPrompt: message.prompt
    }).then(() => {
      chrome.tabs.create({
        url: "https://chatgpt.com/"
      });
    });

  }
});
