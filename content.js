// content.js — Linked, Indeed! content script
// ONLY runs on supported platforms' specific job pages, extracts job info + cleans URLs

(function () {
  // Once set, as long as the page is alive, it will always be true. Used to prevent re-intialization
  window.linkedIndeedInitialized = true;

  const site = detectJobPageSite(location.href);

  /**
   * Create the correct Scraper object based on the current site.
   */
  let jobScraper = null;

  switch (site) {
    case "indeed":
      jobScraper = new IndeedScraper(document, location.href);
      break;
    case "linkedin":
      jobScraper = new LinkedInScraper(document, location.href);
      break;
    case "greenhouse":
      jobScraper = new GreenhouseScraper(document, location.href);
      break;
    case "ashby":
      jobScraper = new AshbyScraper(document, location.href);
      break;
    case "ziprecruiter":
      jobScraper = new ZiprecruiterScraper(document, location.href);
      break;
  }

  // the field of the job : the value of the job
  const editedJobFields = {};

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === "getInitialized") {
      sendResponse(window.linkedIndeedInitialized);
    } else if (msg.action === "getJobInfo") {
      const info = jobScraper?.getJobInfo?.() || {};
      sendResponse({ ...info, ...editedJobFields });
    } else if (
      msg.action === "updateJobInfo" &&
      ["title", "company", "location", "salary"].includes(msg.field)
    ) {
      editedJobFields[msg.field] = String(msg.value ?? "");
      sendResponse(true);
    }
    return true;
  });
})();
