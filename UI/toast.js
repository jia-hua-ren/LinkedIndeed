let toastTimer = null;

export function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;

  if (toastTimer) clearTimeout(toastTimer);
  t.textContent = msg;
  t.classList.add("show");
  toastTimer = setTimeout(() => {
    t.classList.remove("show");
    toastTimer = null;
  }, 2000);
}
