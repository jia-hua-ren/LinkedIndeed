// Event delegation: listeners are attached once to the persistent popup panel.
export function bindPanelEvents(panel, { onAction, onChange, onKeydown }) {
  if (!panel || panel.dataset.bound === "true") return;

  panel.dataset.bound = "true";

  panel.addEventListener("click", (event) => {
    const actionElement = event.target.closest("[data-action]");
    if (!actionElement || !panel.contains(actionElement)) return;
    if (actionElement.disabled) return;

    onAction(actionElement.dataset.action, actionElement, event);
  });

  panel.addEventListener("change", (event) => {
    onChange(event);
  });

  panel.addEventListener("keydown", (event) => {
    onKeydown(event);
  });
}
