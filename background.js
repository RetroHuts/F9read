const SUPPORTED_PROTOCOLS = new Set(["http:", "https:"]);
// CN: 记录“该标签页的该页面已成功触发过 read:”，后续让内容脚本把 F9 交还给 Edge 原生。
// EN: Tracks pages that were successfully opened via read: in a tab, so later F9 handling can be handed back to native Edge.
const primedReaderTabs = new Map();

function t(key) {
  return chrome.i18n.getMessage(key) || key;
}

// CN: 统一把普通 URL 与 read:URL 归一化成同一个基准 URL，便于匹配“是否已激活过”。
// EN: Normalizes plain URLs and read: URLs into the same base URL for reliable "already-primed" matching.
function normalizeBaseUrl(url) {
  const candidate = url.startsWith("read:") ? url.slice(5) : url;
  let parsed;

  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(t("errorInvalidPageUrl"));
  }

  if (!SUPPORTED_PROTOCOLS.has(parsed.protocol)) {
    throw new Error(t("errorUnsupportedProtocol"));
  }

  return parsed.toString();
}

function rememberReaderCandidate(tabId, url) {
  // CN: 以“标签页 + 基准 URL”为粒度记录成功样本，避免跨页误判。
  // EN: Stores successful samples by "tab + base URL" to avoid false positives across pages.
  const baseUrl = normalizeBaseUrl(url);
  const knownUrls = primedReaderTabs.get(tabId) ?? new Set();
  knownUrls.add(baseUrl);
  primedReaderTabs.set(tabId, knownUrls);
  return baseUrl;
}

function isReaderCandidate(tabId, url) {
  if (!Number.isInteger(tabId)) {
    return false;
  }

  try {
    const baseUrl = normalizeBaseUrl(url);
    return primedReaderTabs.get(tabId)?.has(baseUrl) ?? false;
  } catch {
    return false;
  }
}

function getReaderUrl(url) {
  return `read:${normalizeBaseUrl(url)}`;
}

// CN: 包装 chrome.tabs.update，统一 Promise 化，便于错误链路处理。
// EN: Promise wrapper for chrome.tabs.update to simplify async error handling.
function updateTabUrl(tabId, url) {
  return new Promise((resolve, reject) => {
    chrome.tabs.update(tabId, { url }, (tab) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      resolve(tab);
    });
  });
}

async function openReaderMode(tabId, url) {
  // CN: 成功跳转 read: 后才写入“已激活”标记，确保状态可信。
  // EN: Marks as primed only after successful read: navigation to keep state trustworthy.
  const readerUrl = getReaderUrl(url);
  await updateTabUrl(tabId, readerUrl);
  rememberReaderCandidate(tabId, url);
  return readerUrl;
}

chrome.tabs.onRemoved.addListener((tabId) => {
  // CN: 标签页关闭即清理状态，防止内存累积。
  // EN: Cleanup state when tab closes to avoid memory growth.
  primedReaderTabs.delete(tabId);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // CN: 内容脚本用这个查询判断是否要“避让 F9 给 Edge 原生”。
  // EN: Content script queries this to decide whether to yield F9 back to native Edge.
  if (message?.type === "GET_READER_MODE_STATE") {
    const tabId = sender.tab?.id ?? message.tabId;
    const url = sender.tab?.url ?? message.url;
    sendResponse({
      ok: true,
      bypass: Boolean(url) && isReaderCandidate(tabId, url),
    });
    return false;
  }

  if (message?.type !== "OPEN_READER_MODE") {
    return false;
  }

  const tabId = sender.tab?.id ?? message.tabId;
  const url = sender.tab?.url ?? message.url;

  if (!Number.isInteger(tabId) || !url) {
    sendResponse({ ok: false, error: t("errorCannotLocateTab") });
    return false;
  }

  openReaderMode(tabId, url)
    .then((readerUrl) => sendResponse({ ok: true, readerUrl }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});

chrome.action.onClicked.addListener((tab) => {
  if (!Number.isInteger(tab?.id) || !tab.url) {
    return;
  }

  openReaderMode(tab.id, tab.url).catch((error) => {
    console.warn(t("logPrefix"), error.message);
  });
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== "open-reader-mode") {
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const [tab] = tabs;

    if (!Number.isInteger(tab?.id) || !tab.url) {
      return;
    }

    openReaderMode(tab.id, tab.url).catch((error) => {
      console.warn(t("logPrefix"), error.message);
    });
  });
});
