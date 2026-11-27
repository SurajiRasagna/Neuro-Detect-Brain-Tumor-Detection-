// MRI analysis page: file picking (click, keyboard, drag & drop, paste), preview, progress steps,
// threshold readout, submit overlay.
const input = document.querySelector("#mri_image"),
  zone = document.querySelector("#dropZone"),
  preview = document.querySelector("#preview"),
  previewWrap = document.querySelector("#previewWrap"),
  empty = document.querySelector("#empty"),
  fileName = document.querySelector("#fileName"),
  clearFile = document.querySelector("#clearFile"),
  form = document.querySelector("#analysisForm"),
  threshold = document.querySelector("#threshold"),
  thresholdOut = document.querySelector("#thresholdOut");

function updateSteps() {
  if (!form) return;
  const hasFile = !!(input && input.files && input.files.length);
  const hasPatient = [...form.querySelectorAll("input[required]")].every((i) => i.value.trim());
  const set = (name, on) => document.querySelector(`[data-step="${name}"]`)?.classList.toggle("done", on);
  set("file", hasFile);
  set("patient", hasPatient);
  set("ready", hasFile && hasPatient);
}

function show(f) {
  if (!f || !f.type.startsWith("image/")) return;
  const r = new FileReader();
  r.onload = (e) => {
    if (preview) {
      preview.onload = () => {
        if (fileName) fileName.textContent = `${f.name} · ${preview.naturalWidth}×${preview.naturalHeight}px · ${(f.size / 1024).toFixed(0)} KB`;
      };
      preview.src = e.target.result;
      preview.classList.remove("hidden");
    }
    previewWrap?.classList.remove("hidden");
    clearFile?.classList.remove("hidden");
    empty?.classList.add("hidden");
    if (fileName) fileName.textContent = f.name;
    updateSteps();
  };
  r.readAsDataURL(f);
}

function useFile(f) {
  if (!f || !f.type.startsWith("image/") || !input) return;
  const dt = new DataTransfer();
  dt.items.add(f);
  input.files = dt.files;
  show(f);
}

input?.addEventListener("change", () => show(input.files[0]));
zone?.addEventListener("click", (e) => {
  if (e.target !== input) input?.click();
});
zone?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    input?.click();
  }
});
["dragenter", "dragover"].forEach((e) => zone?.addEventListener(e, (x) => { x.preventDefault(); zone.classList.add("dragging"); }));
["dragleave", "drop"].forEach((e) => zone?.addEventListener(e, (x) => { x.preventDefault(); zone.classList.remove("dragging"); }));
zone?.addEventListener("drop", (e) => {
  if (e.dataTransfer.files.length) useFile(e.dataTransfer.files[0]);
});

// Paste an image from the clipboard (e.g. a screenshot) anywhere on the page.
document.addEventListener("paste", (e) => {
  if (!zone) return;
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
  if (f) {
    e.preventDefault();
    useFile(f);
  }
});

form?.addEventListener("input", updateSteps);
updateSteps();

function updateThreshold() {
  if (threshold && thresholdOut) thresholdOut.textContent = `${Math.round(threshold.value * 100)}%`;
}
threshold?.addEventListener("input", updateThreshold);
updateThreshold();

form?.addEventListener("submit", () => {
  const b = document.querySelector("#submitBtn");
  if (b) {
    b.disabled = true;
    b.textContent = "Analyzing MRI…";
  }
  document.querySelector("#scanOverlay")?.classList.add("show");
  // Light the phases in order; the last one stays lit until the result page loads.
  document.querySelectorAll("[data-phase]").forEach((p, i) => setTimeout(() => p.classList.add("on"), i * 1400));
});
