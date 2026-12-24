async function injectContentScripts(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: [
      "urlUtils.js",
      "jobsites/JobScraper.js",
      "jobsites/IndeedScraper.js",
      "jobsites/LinkedInScraper.js",
      "jobsites/GreenhouseScraper.js",
      "jobsites/AshbyScraper.js",
      "jobsites/ZipRecruiterScraper.js",
      "content.js",
    ],
  });
}

export async function loadCurrentJob({
  isSupportedJobSite,
  detectJobPageSite,
}) {
  const [currentTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!currentTab?.url) {
    return {
      currentTab: currentTab || null,
      pageMode: "unsupported-site",
      jobInfo: null,
    };
  }

  const url = new URL(currentTab.url);

  if (!isSupportedJobSite(url)) {
    return {
      currentTab,
      pageMode: "unsupported-site",
      jobInfo: null,
    };
  }

  if (!detectJobPageSite(url)) {
    return {
      currentTab,
      pageMode: "supported-site-non-job",
      jobInfo: null,
    };
  }

  try {
    await chrome.tabs.sendMessage(currentTab.id, {
      action: "getInitialized",
    });
  } catch {
    await injectContentScripts(currentTab.id);
  }

  const jobInfo = await chrome.tabs.sendMessage(currentTab.id, {
    action: "getJobInfo",
  });

  return {
    currentTab,
    pageMode: "job-page",
    jobInfo,
  };
}
