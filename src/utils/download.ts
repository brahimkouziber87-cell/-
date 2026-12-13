/**
 * تنزيل ملف نصي يولّده التطبيق (LaTeX، CSV، JSON، TXT) دون أي اتصال بالشبكة.
 * يُحرَّر رابط blob بعد لحظة: تحريره فورا يقطع التنزيل في بعض المتصفحات.
 */
export function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  // أسماء الأقسام قد تحمل / أو : ، وهي ممنوعة في أسماء الملفات
  a.download = filename.replace(/[\\/:*?"<>|]/g, '-');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
