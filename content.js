
let assistantButton = null;

document.addEventListener("mouseup", () => {
  setTimeout(() => {
    const selectedText = window.getSelection()?.toString().trim();

    if (selectedText && selectedText.length > 100) {
      showAssistantButton(selectedText);
    } else {
      removeAssistantButton();
    }
  }, 100);
});

function showAssistantButton(selectedText) {
  removeAssistantButton();

  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return;
  }

  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  assistantButton = document.createElement("button");
  assistantButton.id = "ai-job-assistant-button";
  assistantButton.textContent = "✨ Apply with ChatGPT";

  assistantButton.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });

  assistantButton.addEventListener("click", async () => {
    assistantButton.disabled = true;
    assistantButton.textContent = "Loading resume...";

    try {
      const resumeUrl = chrome.runtime.getURL("resume.txt");
      const response = await fetch(resumeUrl);

      if (!response.ok) {
        throw new Error("Could not load resume.txt");
      }

      const resumeText = (await response.text()).trim();

      if (!resumeText) {
        throw new Error("Resume text is empty.");
      }

      const jobDetails = extractJobDetails();
      const prompt = createPrompt(selectedText, jobDetails, resumeText);

      console.log("Detected job details:", jobDetails);
      console.log("Resume loaded successfully.");

      chrome.runtime.sendMessage(
        {
          action: "openChatGPT",
          prompt: prompt
        },
        () => {
          if (chrome.runtime.lastError) {
            console.error(
              "Extension error:",
              chrome.runtime.lastError.message
            );
          }
        }
      );
    } catch (error) {
      console.error("Resume loading error:", error);
      alert("Could not load your resume. Check that resume.txt exists.");
      assistantButton.disabled = false;
      assistantButton.textContent = "✨ Apply with ChatGPT";
    }

    removeAssistantButton();
  });

  document.body.appendChild(assistantButton);

  assistantButton.style.top =
    `${window.scrollY + rect.bottom + 10}px`;

  assistantButton.style.left =
    `${window.scrollX + rect.left}px`;
}

function removeAssistantButton() {
  assistantButton?.remove();
  assistantButton = null;
}

// Extract job title and company
function extractJobDetails() {
  const selectors = {
    linkedin: {
      title: [
        ".job-details-jobs-unified-top-card__job-title h1",
        ".jobs-unified-top-card__job-title",
        ".job-details-jobs-unified-top-card__job-title"
      ],
      company: [
        ".job-details-jobs-unified-top-card__company-name a",
        ".jobs-unified-top-card__company-name",
        ".job-details-jobs-unified-top-card__company-name"
      ]
    },

    indeed: {
      title: [
        '[data-testid="jobsearch-JobInfoHeader-title"]',
        ".jobsearch-JobInfoHeader-title"
      ],
      company: [
        '[data-testid="inlineHeader-companyName"]',
        '[data-testid="company-name"]'
      ]
    }
  };

  const hostname = window.location.hostname;

  const platform = hostname.includes("linkedin.com")
    ? "linkedin"
    : hostname.includes("indeed.")
      ? "indeed"
      : null;

  if (!platform) {
    return {
      title: "Not detected",
      company: "Not detected",
      platform: hostname
    };
  }

  function findText(selectorList) {
    for (const selector of selectorList) {
      const element = document.querySelector(selector);
      const value = element?.innerText?.trim();

      if (value) {
        return value.replace(/\s+/g, " ");
      }
    }

    return "Not detected";
  }

  return {
    title: findText(selectors[platform].title),
    company: findText(selectors[platform].company),
    platform: platform
  };
}

// Generate application prompt using actual resume
function createPrompt(jobDescription, jobDetails, resumeText) {
  return `
Act as my job application assistant.

Analyse this job description using my actual resume.

MY REQUIREMENTS:

1. First determine whether this is primarily a software development role.
2. If it is not, warn me before preparing an application.
3. Compare the job requirements with my actual resume.
4. Identify matching skills and experience.
5. Identify missing skills and experience honestly.
6. Never invent skills, qualifications, projects or experience.
7. Give an overall suitability assessment.
8. Recommend whether I should apply.
9. If suitable, prepare a short, professional application email.
10. Include my contact details:
    Phone: +91 8433419916
    Email: danish4593@gmail.com

IMPORTANT:
Use the resume below as the primary source of truth.
Do not assume I have experience just because a skill appears in the job description.

JOB INFORMATION:

Job Title: ${jobDetails.title}
Company: ${jobDetails.company}
Platform: ${jobDetails.platform}

Use the detected job title and company in the application email.
If either is not detected, do not invent it.

MY ACTUAL RESUME:

${resumeText}

JOB DESCRIPTION:

${jobDescription}

RESPONSE FORMAT:

1. Role classification
2. Job requirements vs resume comparison
3. Matching skills
4. Missing skills or gaps
5. Overall suitability
6. Apply or don't apply recommendation
7. Application email (only if the role is suitable)

Keep the analysis practical and concise.
`;
}
