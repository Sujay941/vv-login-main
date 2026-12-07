const input = document.querySelector("#leaf-image");
const preview = document.querySelector("#image-preview");
const fileName = document.querySelector("#file-name");
const submitButton = document.querySelector("#submit-button");
const dropZone = document.querySelector("#drop-zone");
const sampleButton = document.querySelector("#sample-button");
const previewPlaceholder = document.querySelector("#preview-placeholder");
const illustrativeSample = document.querySelector("#illustrative-sample");
const form = document.querySelector("#upload-form");
const progress = document.querySelector("#diagnosis-progress");
const uploadStatus = document.querySelector("#upload-status");
let previewUrl;

function showFile(file, isIllustration = false) {
  if (!file) return;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const allowedExtensions = ["jpg", "jpeg", "png", "webp"];
  const extension = file.name.split(".").pop().toLowerCase();
  if (!allowedExtensions.includes(extension) || (file.type && !allowedTypes.includes(file.type))) {
    input.value = "";
    if (illustrativeSample) illustrativeSample.value = "false";
    submitButton.disabled = true;
    fileName.textContent = "No photo selected";
    showUploadError("Choose a JPG, PNG, or WebP image.");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    input.value = "";
    if (illustrativeSample) illustrativeSample.value = "false";
    submitButton.disabled = true;
    fileName.textContent = "No photo selected";
    showUploadError("Choose an image that is 8 MB or smaller.");
    return;
  }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  preview.alt = `Preview of ${file.name}`;
  fileName.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  previewPlaceholder.hidden = !isIllustration;
  if (illustrativeSample) illustrativeSample.value = String(isIllustration);
  submitButton.disabled = false;
  showUploadError("");
}

function showUploadError(message) {
  uploadStatus.textContent = message;
  uploadStatus.classList.toggle("is-error", Boolean(message));
}

input.addEventListener("change", () => {
  showFile(input.files[0]);
  if (submitButton.disabled && input.files.length) input.value = "";
});

sampleButton.addEventListener("click", async (event) => {
  event.preventDefault();
  event.stopPropagation();
  sampleButton.disabled = true;
  try {
    const response = await fetch("/static/sample-leaf.svg", { cache: "no-store" });
    if (!response.ok) throw new Error("Sample image unavailable");
    const imageUrl = URL.createObjectURL(await response.blob());
    const image = await new Promise((resolve, reject) => {
      const sampleImage = new Image();
      sampleImage.onload = () => resolve(sampleImage);
      sampleImage.onerror = reject;
      sampleImage.src = imageUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(imageUrl);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) throw new Error("Sample image conversion failed");
    const sample = new File([png], "illustrative-leaf.png", { type: "image/png" });
    const transfer = new DataTransfer();
    transfer.items.add(sample);
    input.files = transfer.files;
    showFile(sample, true);
  } catch (error) {
    console.error("Illustrative sample conversion failed", error);
    showUploadError("Sample could not be loaded. Choose an image file instead.");
  } finally {
    sampleButton.disabled = false;
  }
});

for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
}

for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
}

dropZone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (!file) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  showFile(file);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const file = input.files[0];
  if (!file || submitButton.disabled) {
    showUploadError("Choose a leaf photo or try the sample leaf first.");
    return;
  }
  submitButton.disabled = true;
  progress.hidden = false;
  const steps = Array.from(progress.querySelectorAll("li"));
  let currentStep = 0;
  const advance = () => {
    steps.forEach((step, index) => {
      step.classList.toggle("is-complete", index < currentStep);
      step.classList.toggle("is-current", index === currentStep);
      if (index === currentStep) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
    if (currentStep === steps.length) {
      HTMLFormElement.prototype.submit.call(form);
      return;
    }
    currentStep += 1;
    window.setTimeout(advance, 550);
  };
  advance();
});