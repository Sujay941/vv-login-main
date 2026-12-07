const input = document.querySelector("#leaf-image");
const preview = document.querySelector("#image-preview");
const fileName = document.querySelector("#file-name");
const submitButton = document.querySelector("#submit-button");
const dropZone = document.querySelector("#drop-zone");
const sampleButton = document.querySelector("#sample-button");
const previewPlaceholder = document.querySelector("#preview-placeholder");
const illustrativeSample = document.querySelector("#illustrative-sample");
let previewUrl;

function showFile(file, isIllustration = false) {
  if (!file) return;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  preview.alt = `Preview of ${file.name}`;
  fileName.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  previewPlaceholder.hidden = !isIllustration;
  if (illustrativeSample) illustrativeSample.value = String(isIllustration);
  submitButton.disabled = false;
}

input.addEventListener("change", () => showFile(input.files[0]));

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
    fileName.textContent = "Sample could not be loaded. Choose an image file instead.";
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