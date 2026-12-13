import type { EvalPaperAttachment } from '../types';

const MAX_PAGE_WIDTH = 1350;
const MAX_PDF_PAGES = 8;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

async function compressImageDataUrl(dataUrl: string, maxWidth = MAX_PAGE_WIDTH): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('تعذر قراءة الملف'));
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف النصي'));
    reader.readAsText(file, 'UTF-8');
  });
}

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

/** تحميل pdf.js مع عامل (worker) مدمج كـ Blob حتى يعمل الملف الواحد دون إنترنت ومن file:// */
function loadPdfJs(): Promise<typeof import('pdfjs-dist')> {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?raw'),
    ])
      .then(([pdfjs, worker]) => {
        const blob = new Blob([worker.default], { type: 'text/javascript' });
        pdfjs.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
        return pdfjs;
      })
      .catch((err) => {
        pdfjsPromise = null;
        throw err;
      });
  }
  return pdfjsPromise;
}

async function renderPdfToPages(file: File): Promise<{ pages: string[]; totalPages: number }> {
  const pdfjsLib = await loadPdfJs();

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const pageLimit = Math.min(totalPages, MAX_PDF_PAGES);
  const pages: string[] = [];

  for (let i = 1; i <= pageLimit; i++) {
    const page = await pdf.getPage(i);
    const viewport1x = page.getViewport({ scale: 1 });
    const targetScale = Math.min(2.2, Math.max(1.35, MAX_PAGE_WIDTH / viewport1x.width));
    const viewport = page.getViewport({ scale: targetScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    pages.push(canvas.toDataURL('image/jpeg', 0.82));
  }

  return { pages, totalPages };
}

function cleanTexExamBody(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n');
  const beginDoc = text.indexOf('\\begin{document}');
  const endDoc = text.lastIndexOf('\\end{document}');
  if (beginDoc !== -1) {
    text = text.slice(
      beginDoc + '\\begin{document}'.length,
      endDoc !== -1 ? endDoc : undefined
    );
  }
  return text
    .replace(/\\(section|subsection|subsubsection)\*?\{([^}]*)\}/g, '\n$2\n')
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\textit\{([^}]*)\}/g, '$1')
    .replace(/\\underline\{([^}]*)\}/g, '$1')
    .replace(/\\begin\{(enumerate|itemize|center|multicols)\}(\{[^}]*\})?/g, '')
    .replace(/\\end\{(enumerate|itemize|center|multicols)\}/g, '')
    .replace(/\\item\s*/g, '• ')
    .replace(/\\(vspace|hspace|newpage|clearpage|medskip|bigskip|smallskip|noindent|centering)\*?(\{[^}]*\})?/g, '')
    .replace(/\\\\/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function importEvalPaperFiles(
  files: FileList | File[],
  existing?: EvalPaperAttachment
): Promise<{ attachment: EvalPaperAttachment; notice?: string }> {
  const fileArr = Array.from(files);
  if (!fileArr.length) {
    throw new Error('لم يتم اختيار أي ملف');
  }
  const oversized = fileArr.find((f) => f.size > MAX_FILE_SIZE_BYTES);
  if (oversized) {
    throw new Error(`حجم الملف «${oversized.name}» كبير جداً (الحد الأقصى 25 ميغابايت)`);
  }

  const first = fileArr[0];
  const lowerName = first.name.toLowerCase();

  // Case 1: PDF document
  if (first.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
    const { pages, totalPages } = await renderPdfToPages(first);
    if (!pages.length) {
      throw new Error('تعذر استخراج صفحات ملف PDF');
    }
    const mergedPages = existing?.kind !== 'text' && existing?.pages?.length
      ? [...existing.pages, ...pages]
      : pages;
    const notice =
      totalPages > MAX_PDF_PAGES
        ? `تم استيراد أول ${MAX_PDF_PAGES} صفحات من أصل ${totalPages} للحفاظ على سرعة الطباعة والتخزين`
        : undefined;
    return {
      attachment: {
        fileName: existing?.fileName
          ? `${existing.fileName} + ${first.name}`
          : first.name,
        kind: 'pdf',
        pages: mergedPages,
        includeInPrint: existing?.includeInPrint ?? true,
        importedAt: new Date().toISOString(),
      },
      notice,
    };
  }

  // Case 2: Text / LaTeX / Markdown exam file
  if (
    lowerName.endsWith('.tex') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    first.type.startsWith('text/')
  ) {
    const raw = await readFileAsText(first);
    const cleaned = lowerName.endsWith('.tex') ? cleanTexExamBody(raw) : raw.trim();
    if (!cleaned) {
      throw new Error('الملف النصي فارغ');
    }
    return {
      attachment: {
        fileName: first.name,
        kind: 'text',
        pages: [],
        textContent: cleaned,
        includeInPrint: existing?.includeInPrint ?? true,
        importedAt: new Date().toISOString(),
      },
    };
  }

  // Case 3: One or multiple image files (scans / screenshots of DS & barème)
  const newPages: string[] = [];
  for (const file of fileArr) {
    const nameL = file.name.toLowerCase();
    const isImg =
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameL);
    if (!isImg) continue;
    const rawUrl = await readFileAsDataUrl(file);
    const compressed = await compressImageDataUrl(rawUrl);
    newPages.push(compressed);
  }

  if (!newPages.length) {
    throw new Error('صيغة الملف غير مدعومة — يرجى اختيار PDF أو صورة (PNG/JPG) أو ملف LaTeX/نص');
  }

  const combined =
    existing?.pages?.length && existing.kind !== 'text'
      ? [...existing.pages, ...newPages]
      : newPages;

  return {
    attachment: {
      fileName:
        fileArr.length > 1
          ? `${first.name} (+${fileArr.length - 1})`
          : existing?.fileName && existing.kind !== 'text'
            ? `${existing.fileName} + ${first.name}`
            : first.name,
      kind: 'image',
      pages: combined,
      includeInPrint: existing?.includeInPrint ?? true,
      importedAt: new Date().toISOString(),
    },
  };
}
