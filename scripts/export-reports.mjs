#!/usr/bin/env node
/**
 * KARTLINE — Branded Per-Audience Report Exporter (PDF + On-Demand DOCX/PPTX)
 * Reuses a single structured Markdown AST/section model across PDF, DOCX, and PPTX.
 *
 * Usage:
 *   node scripts/export-reports.mjs               # Generates PDFs (Playwright Chromium)
 *   node scripts/export-reports.mjs --docx --pptx # Also runs DOCX/PPTX builders if deps exist
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const CWD = process.cwd();
const DOCS_DIR = path.join(CWD, 'docs');
const EXPORTS_DIR = path.join(DOCS_DIR, 'exports');
const AGENT_PROFILE_DIR = path.join(CWD, '.agent', 'chrome-profile');

const args = new Set(process.argv.slice(2));
const wantDocx = args.has('--docx');
const wantPptx = args.has('--pptx');

const REPORTS = [
  {
    input: path.join(DOCS_DIR, 'CLIENT_REPORT.md'),
    outputBase: 'KARTLINE_CLIENT_REPORT',
    audience: 'Client & Stakeholder Deliverable',
    accent: '#FF9900',
  },
  {
    input: path.join(DOCS_DIR, 'DEV_REPORT.md'),
    outputBase: 'KARTLINE_DEV_REPORT',
    audience: 'Engineering & Security Audit',
    accent: '#0F766E',
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

/**
 * Shared structured parser: converts Markdown into a normalized report model
 * reused by PDF, DOCX, and PPTX builders.
 */
function parseMarkdownReport(mdText) {
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  let title = 'Report';
  const meta = [];
  const sections = [];
  let currentSection = null;
  let i = 0;

  const ensureSection = () => {
    if (!currentSection) {
      currentSection = { heading: 'Overview', blocks: [] };
      sections.push(currentSection);
    }
    return currentSection;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('# ') && title === 'Report') {
      title = line.slice(2).trim();
      i += 1;
      continue;
    }

    if (!currentSection && line.startsWith('- **') && line.includes(':**')) {
      const m = line.match(/^- \*\*([^*]+):\*\*\s*(.+)$/);
      if (m) {
        meta.push({ key: m[1].trim(), value: m[2].trim() });
        i += 1;
        continue;
      }
    }

    if (line.trim() === '---' || line.trim() === '') {
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      currentSection = { heading: line.slice(3).trim(), blocks: [] };
      sections.push(currentSection);
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      ensureSection().blocks.push({ type: 'subheading', text: line.slice(4).trim() });
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      ensureSection().blocks.push({ type: 'code', lang, text: codeLines.join('\n') });
      continue;
    }

    // Markdown table
    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
      const parseRow = (rowLine) =>
        rowLine
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2; // skip header & separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      ensureSection().blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Ordered or unordered list
    if (/^(\d+\.|-|\*)\s+/.test(line.trim())) {
      const ordered = /^\d+\.\s+/.test(line.trim());
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        if (/^(\d+\.|-|\*)\s+/.test(cur.trim())) {
          items.push({
            text: cur.trim().replace(/^(\d+\.|-|\*)\s+/, ''),
            subitems: [],
          });
          i += 1;
        } else if (/^\s{2,}(-|\*|\d+\.)\s+/.test(cur) && items.length > 0) {
          items[items.length - 1].subitems.push(cur.trim().replace(/^(-|\*|\d+\.)\s+/, ''));
          i += 1;
        } else {
          break;
        }
      }
      ensureSection().blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // Paragraph
    const paraLines = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('---') &&
      !/^(\d+\.|-|\*)\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    ensureSection().blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return { title, meta, sections };
}

function buildHtmlDocument(model, spec) {
  const metaRows = model.meta
    .map(
      (m) => `
      <div class="meta-item">
        <span class="meta-label">${escapeHtml(m.key)}</span>
        <span class="meta-val">${renderInlineMarkdown(m.value)}</span>
      </div>`
    )
    .join('');

  const renderBlock = (block) => {
    if (block.type === 'subheading') {
      return `<h3>${renderInlineMarkdown(block.text)}</h3>`;
    }
    if (block.type === 'paragraph') {
      return `<p>${renderInlineMarkdown(block.text)}</p>`;
    }
    if (block.type === 'code') {
      return `<pre><code>${escapeHtml(block.text)}</code></pre>`;
    }
    if (block.type === 'table') {
      const th = block.headers.map((h) => `<th>${renderInlineMarkdown(h)}</th>`).join('');
      const trs = block.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`
        )
        .join('');
      return `<table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`;
    }
    if (block.type === 'list') {
      const tag = block.ordered ? 'ol' : 'ul';
      const lis = block.items
        .map((it) => {
          const subs =
            it.subitems.length > 0
              ? `<ul>${it.subitems.map((s) => `<li>${renderInlineMarkdown(s)}</li>`).join('')}</ul>`
              : '';
          return `<li>${renderInlineMarkdown(it.text)}${subs}</li>`;
        })
        .join('');
      return `<${tag}>${lis}</${tag}>`;
    }
    return '';
  };

  const sectionsHtml = model.sections
    .map(
      (sec) => `
      <section class="report-section">
        <h2>${renderInlineMarkdown(sec.heading)}</h2>
        ${sec.blocks.map(renderBlock).join('\n')}
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(model.title)}</title>
<style>
  @page {
    size: A4;
    margin: 14mm 13mm 14mm 13mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 9.2pt;
    line-height: 1.4;
    color: #111827;
    margin: 0;
  }
  .cover-banner {
    background: #131921;
    color: #FFFFFF;
    padding: 20px 22px;
    border-radius: 6px;
    border-left: 6px solid ${spec.accent};
    margin-bottom: 16px;
  }
  .cover-badge {
    display: inline-block;
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${spec.accent};
    margin-bottom: 6px;
  }
  .cover-banner h1 {
    margin: 0;
    font-size: 18pt;
    line-height: 1.2;
    font-weight: 700;
  }
  .cover-banner h1 code {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.22);
    color: #F8FAFC;
    font-size: 15pt;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 16px;
    background: #F8FAFC;
    border: 1px solid #E2E5EB;
    border-radius: 6px;
    padding: 12px 14px;
    margin-bottom: 18px;
    break-inside: avoid;
  }
  .meta-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .meta-label {
    font-size: 7.5pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #4B5563;
  }
  .meta-val {
    font-size: 9pt;
    color: #111827;
    overflow-wrap: anywhere;
  }
  .report-section {
    margin-bottom: 14px;
  }
  h2 {
    font-size: 12pt;
    font-weight: 700;
    color: #131921;
    border-bottom: 2px solid ${spec.accent};
    padding-bottom: 3px;
    margin: 11px 0 6px 0;
    break-after: avoid;
  }
  h3 {
    font-size: 10.5pt;
    font-weight: 700;
    color: #1F2937;
    margin: 10px 0 4px 0;
    break-after: avoid;
  }
  p {
    margin: 0 0 8px 0;
  }
  ul, ol {
    margin: 3px 0 7px 0;
    padding-left: 16px;
  }
  li {
    margin-bottom: 2.5px;
  }
  li ul {
    margin-top: 3px;
    margin-bottom: 3px;
  }
  code {
    font-family: 'Cascadia Mono', 'Consolas', monospace;
    font-size: 8.6pt;
    background: #F1F5F9;
    border: 1px solid #E2E8F0;
    border-radius: 3px;
    padding: 1px 4px;
    overflow-wrap: anywhere;
  }
  pre {
    background: #0F172A;
    color: #F8FAFC;
    border-radius: 5px;
    padding: 8px 10px;
    font-size: 7.6pt;
    line-height: 1.35;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
    margin: 5px 0 8px 0;
  }
  pre code {
    background: transparent;
    border: none;
    color: inherit;
    padding: 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 10px 0;
    font-size: 8.5pt;
  }
  tr {
    break-inside: avoid;
  }
  th {
    background: #131921;
    color: #FFFFFF;
    text-align: left;
    font-weight: 600;
    padding: 6px 8px;
    border: 1px solid #131921;
  }
  td {
    padding: 5px 7px;
    border: 1px solid #E2E5EB;
    vertical-align: top;
    overflow-wrap: break-word;
  }
  tbody tr:nth-child(even) td {
    background: #F8FAFC;
  }
</style>
</head>
<body>
  <header class="cover-banner">
    <div class="cover-badge">${escapeHtml(spec.audience)}</div>
    <h1>${renderInlineMarkdown(model.title)}</h1>
  </header>
  <section class="meta-grid">${metaRows}</section>
  ${sectionsHtml}
</body>
</html>`;
}

async function exportPdf(page, model, spec, outPath) {
  const html = buildHtmlDocument(model, spec);
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: outPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `<div style="width:100%;font-size:7.5pt;color:#6B7280;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
      <span>KARTLINE · ${escapeHtml(spec.audience)}</span>
      <span>2026-12-21</span>
    </div>`,
    footerTemplate: `<div style="width:100%;font-size:7.5pt;color:#6B7280;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
      <span>Confidential — Pre-Ship Deliverable</span>
      <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
    </div>`,
    margin: { top: '14mm', right: '13mm', bottom: '14mm', left: '13mm' },
  });
}

async function exportDocxOnDemand(model, spec, outPath) {
  let docxPkg;
  try {
    docxPkg = await import('docx');
  } catch {
    console.log(`[DOCX] Skipped ${spec.outputBase}.docx — npm package "docx" not installed.`);
    return false;
  }
  const { Document, Packer, Paragraph, HeadingLevel, TextRun } = docxPkg;
  const children = [
    new Paragraph({ text: model.title, heading: HeadingLevel.TITLE }),
    ...model.meta.map(
      (m) =>
        new Paragraph({
          children: [new TextRun({ text: `${m.key}: `, bold: true }), new TextRun(m.value)],
        })
    ),
  ];
  for (const sec of model.sections) {
    children.push(new Paragraph({ text: sec.heading, heading: HeadingLevel.HEADING_1 }));
    for (const blk of sec.blocks) {
      if (blk.type === 'paragraph') children.push(new Paragraph(blk.text));
      if (blk.type === 'subheading') {
        children.push(new Paragraph({ text: blk.text, heading: HeadingLevel.HEADING_2 }));
      }
      if (blk.type === 'list') {
        for (const it of blk.items) children.push(new Paragraph({ text: `• ${it.text}` }));
      }
    }
  }
  const doc = new Document({ sections: [{ children }] });
  fs.writeFileSync(outPath, await Packer.toBuffer(doc));
  return true;
}

async function exportPptxOnDemand(model, spec, outPath) {
  let PptxGenJS;
  try {
    ({ default: PptxGenJS } = await import('pptxgenjs'));
  } catch {
    console.log(`[PPTX] Skipped ${spec.outputBase}.pptx — npm package "pptxgenjs" not installed.`);
    return false;
  }
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  const cover = pptx.addSlide();
  cover.background = { color: '131921' };
  cover.addText(spec.audience.toUpperCase(), { x: 0.7, y: 1.5, w: 11.5, fontSize: 12, color: 'FF9900', bold: true });
  cover.addText(model.title, { x: 0.7, y: 2.1, w: 11.5, fontSize: 28, color: 'FFFFFF', bold: true });
  for (const sec of model.sections) {
    const slide = pptx.addSlide();
    slide.addText(sec.heading, { x: 0.6, y: 0.4, w: 12.0, fontSize: 20, bold: true, color: '131921' });
    const summaryLines = sec.blocks
      .filter((b) => b.type === 'paragraph' || b.type === 'list')
      .flatMap((b) => (b.type === 'paragraph' ? [b.text] : b.items.map((i) => `• ${i.text}`)))
      .slice(0, 7)
      .join('\n');
    slide.addText(summaryLines || 'See full report for details.', { x: 0.6, y: 1.2, w: 12.0, h: 5.5, fontSize: 13, color: '1F2937' });
  }
  await pptx.writeFile({ fileName: outPath });
  return true;
}

async function main() {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  fs.mkdirSync(AGENT_PROFILE_DIR, { recursive: true });

  const bundledExe = chromium.executablePath();
  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  };
  if (!fs.existsSync(bundledExe)) {
    if (fs.existsSync(chromeExe)) launchOpts.executablePath = chromeExe;
    else if (fs.existsSync(edgeExe)) launchOpts.executablePath = edgeExe;
  }

  const context = await chromium.launchPersistentContext(AGENT_PROFILE_DIR, launchOpts);
  try {
    const page = context.pages()[0] || (await context.newPage());
    for (const spec of REPORTS) {
      const mdText = fs.readFileSync(spec.input, 'utf8');
      const model = parseMarkdownReport(mdText);

      const pdfPath = path.join(EXPORTS_DIR, `${spec.outputBase}.pdf`);
      await exportPdf(page, model, spec, pdfPath);
      console.log(`[PDF] Generated ${pdfPath}`);

      if (wantDocx) {
        await exportDocxOnDemand(model, spec, path.join(EXPORTS_DIR, `${spec.outputBase}.docx`));
      }
      if (wantPptx) {
        await exportPptxOnDemand(model, spec, path.join(EXPORTS_DIR, `${spec.outputBase}.pptx`));
      }
    }
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
