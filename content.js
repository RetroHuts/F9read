(() => {
  const state = {
    // CN: 一旦当前页已被判定“可由 Edge 原生切换阅读器模式”，就不再拦截 F9。
    // EN: Once the page is considered natively switchable by Edge, we stop intercepting F9.
    nativeReaderReady: false,
  };

  function t(key) {
    return chrome.i18n.getMessage(key) || key;
  }

  function showToast(message) {
    // CN: 简单提示层，仅用于失败反馈，不影响主流程。
    // EN: Lightweight toast for failure feedback only; it does not affect core flow.
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.position = "fixed";
    toast.style.top = "16px";
    toast.style.right = "16px";
    toast.style.zIndex = "2147483647";
    toast.style.maxWidth = "320px";
    toast.style.padding = "10px 14px";
    toast.style.borderRadius = "10px";
    toast.style.background = "rgba(24, 24, 27, 0.92)";
    toast.style.color = "#fff";
    toast.style.fontSize = "14px";
    toast.style.lineHeight = "1.4";
    toast.style.boxShadow = "0 6px 20px rgba(0, 0, 0, 0.25)";
    document.documentElement.appendChild(toast);

    window.setTimeout(() => {
      toast.remove();
    }, 2400);
  }

  function refreshReaderState() {
    // CN: 向后台询问“该标签页/页面是否已激活过 read: 成功样本”。
    // EN: Ask background whether this tab/page already has a successful read: sample.
    chrome.runtime.sendMessage(
      {
        type: "GET_READER_MODE_STATE",
        url: window.location.href,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          state.nativeReaderReady = false;
          return;
        }

        state.nativeReaderReady = Boolean(response?.bypass);
      }
    );
  }

  function isEditableTarget(target) {
    const element = target instanceof Element ? target : null;

    if (!element) {
      return false;
    }

    return Boolean(
      element.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")
    );
  }

  function shouldHandle(event) {
    // CN: F9 冲突处理核心
    // CN: 1) 若已标记 nativeReaderReady=true，直接放行给 Edge 原生 F9 开关。
    // CN: 2) 仅在 http/https 且非输入控件中接管，减少误触与输入场景冲突。
    // EN: Core F9 conflict-avoidance rules
    // EN: 1) If nativeReaderReady=true, do not intercept; let Edge native F9 toggle work.
    // EN: 2) Intercept only on http/https and non-editable targets to avoid accidental conflicts.
    if (state.nativeReaderReady) {
      return false;
    }

    if (!["http:", "https:"].includes(window.location.protocol)) {
      return false;
    }

    if (isEditableTarget(event.target)) {
      return false;
    }

    return (
      event.key === "F9" &&
      !event.repeat &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    );
  }

  refreshReaderState();

  // CN: 页面显示/回前台时刷新一次状态，确保与后台的“已激活记录”同步。
  // EN: Refresh state when page shows or regains visibility to keep sync with background primed state.
  window.addEventListener("pageshow", refreshReaderState, true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshReaderState();
    }
  });

  window.addEventListener(
    "keydown",
    (event) => {
      if (!shouldHandle(event)) {
        return;
      }

      // CN: 仅在需要“补救 read: 启动”的阶段拦截 F9。
      // EN: Intercept F9 only during the fallback phase where read: launch is needed.
      event.preventDefault();
      event.stopImmediatePropagation();

      chrome.runtime.sendMessage(
        {
          type: "OPEN_READER_MODE",
          url: window.location.href,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            showToast(t("toastTakeoverFailed"));
            return;
          }

          if (!response?.ok) {
            showToast(response?.error ?? t("toastCannotSwitchReaderMode"));
            return;
          }

          // CN: 一旦本次 read: 打开成功，后续该页 F9 不再由扩展接管。
          // EN: After a successful read: open, stop extension takeover so native F9 can toggle.
          state.nativeReaderReady = true;
        }
      );
    },
    true
  );
})();
