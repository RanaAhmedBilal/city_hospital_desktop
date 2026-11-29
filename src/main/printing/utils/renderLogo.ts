import { HOSPITAL_LOGO_SVG, HOSPITAL_LOGO_DATA_URI } from '../../../shared/constants/hospitalLogo';
import { escapeHtml } from './escapeHtml';

/**
 * Returns self-contained, high-resolution HTML for the hospital emblem.
 * For SVG logos (default), renders an inline <svg> with specified dimensions
 * so PDF rendering engines (Chromium printToPDF) capture razor-sharp vectors synchronously.
 * For custom raster uploads (base64 PNG/JPG), renders an <img> tag.
 */
export function renderHospitalLogo(logoBase64?: string | null, size = 52): string {
  if (logoBase64 && logoBase64.startsWith('data:image/') && !logoBase64.includes('svg')) {
    return `<img class="hospital-logo-img" src="${escapeHtml(logoBase64)}" alt="Hospital Logo" style="width: ${size}px; height: ${size}px; object-fit: contain; border-radius: 50%; flex-shrink: 0;" />`;
  }

  // Render vector SVG with specific width/height and styling
  return HOSPITAL_LOGO_SVG
    .replace(
      /<svg([^>]*)>/,
      `<svg$1 class="hospital-logo-svg" style="width: ${size}px; height: ${size}px; min-width: ${size}px; min-height: ${size}px; vertical-align: middle; flex-shrink: 0; display: inline-block;">`
    )
    .replace(/width="1000"/, `width="${size}"`)
    .replace(/height="1000"/, `height="${size}"`);
}
