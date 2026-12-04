(() => {
  const form = document.querySelector(".partner-form");
  const feedback = document.querySelector("#partner-form-feedback");
  if (!form || !feedback) return;

  const show = (status) => {
    if (!["sent", "invalid", "unavailable"].includes(status)) return;
    feedback.setAttribute("role", status === "sent" ? "status" : "alert");
    feedback.textContent = feedback.dataset[status];
    feedback.hidden = false;
  };

  const url = new URL(location.href);
  if (url.searchParams.has("contact")) {
    show(url.searchParams.get("contact"));
    url.searchParams.delete("contact");
    history.replaceState(null, "", url);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    feedback.hidden = true;
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams(new FormData(form)),
      });
      const { status } = await response.json();
      show(status);
      if (status === "sent") form.reset();
    } catch {
      show("unavailable");
    } finally {
      button.disabled = false;
    }
  });
})();
