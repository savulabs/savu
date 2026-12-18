import { cleanMediaTitleHint, extractShortSiteName, sanitizeFilename } from '../filename';
import { extractPageContext } from './context-extractor';

/**
 * Serializes the current DOM into a clean standalone HTML file snapshot.
 * - Strips scripts and Savu's own Shadow DOM host
 * - Inlines accessible CSS rules so offline layout remains intact
 * - Resolves relative image/link URLs via <base href> and absolute src attributes
 */
export function captureStandaloneHtmlSnapshot(
  doc: Document,
  pageUrl: string,
): { htmlContent: string; filename: string } {
  const clone = doc.documentElement.cloneNode(true) as HTMLElement;

  // Remove Savu UI & active scripts
  clone.querySelectorAll('#savu-extension-root, script, noscript').forEach((el) => el.remove());

  // Collect accessible inline CSS rules
  const collectedCss: string[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      let block = '';
      for (const rule of Array.from(rules)) {
        block += `${rule.cssText}\n`;
      }
      if (block.trim()) collectedCss.push(block);
    } catch {
      // Cross-origin stylesheet without CORS; keep original <link> with <base>
    }
  }

  // Ensure <head> has charset, <base>, and inlined styles
  let head = clone.querySelector('head');
  if (!head) {
    head = doc.createElement('head');
    clone.insertBefore(head, clone.firstChild);
  }
  if (!head.querySelector('base')) {
    const base = doc.createElement('base');
    base.setAttribute('href', pageUrl);
    head.insertBefore(base, head.firstChild);
  }
  if (collectedCss.length > 0) {
    const style = doc.createElement('style');
    style.setAttribute('data-savu-inlined', 'true');
    style.textContent = collectedCss.join('\n/* --- */\n');
    head.appendChild(style);
  }

  // Normalize image src attributes to absolute URLs
  clone.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    const raw = img.getAttribute('src');
    if (raw && !raw.startsWith('data:') && !raw.startsWith('http')) {
      try {
        img.setAttribute('src', new URL(raw, pageUrl).toString());
      } catch {
        // ignore
      }
    }
  });

  const metaComment = `<!-- Saved by Savu from ${pageUrl} at ${new Date().toISOString()} -->\n`;
  const htmlContent = `<!doctype html>\n${metaComment}${clone.outerHTML}`;
  const dateStamp = new Date().toISOString().slice(0, 10);
  const pageCtx = extractPageContext(doc, pageUrl);
  const titleStem =
    cleanMediaTitleHint(pageCtx.title || doc.title) || extractShortSiteName(pageUrl) || 'webpage';
  const filename = `${sanitizeFilename(titleStem)}_${dateStamp}.html`;

  return { htmlContent, filename };
}
