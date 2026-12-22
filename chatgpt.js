
chrome.storage.local.get("pendingPrompt", ({ pendingPrompt }) => {

  if (!pendingPrompt) {
    return;
  }

  let attempts = 0;

  const interval = setInterval(() => {

    attempts++;

    const editor = document.querySelector(
      '[contenteditable="true"][data-testid="prompt-textarea"]'
    ) || document.querySelector(
      '#prompt-textarea'
    ) || document.querySelector(
      'textarea'
    );

    if (editor) {

      clearInterval(interval);

      editor.focus();

      if (editor.tagName === "TEXTAREA") {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value"
        ).set;

        setter.call(editor, pendingPrompt);

        editor.dispatchEvent(
          new Event("input", { bubbles: true })
        );

      } else {
        document.execCommand(
          "insertText",
          false,
          pendingPrompt
        );
      }

      chrome.storage.local.remove("pendingPrompt");

      console.log("Job application prompt inserted!");

    }

    if (attempts >= 60) {
      clearInterval(interval);
      console.error("ChatGPT editor was not found.");
    }

  }, 500);

});
