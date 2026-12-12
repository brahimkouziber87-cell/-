import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// يُنتج البناء ملفا واحدا dist/index.html يعمل دون إنترنت ودون تثبيت.
// يحذف صيغة woff القديمة من خطوط fontsource (تكفي woff2 في المتصفحات الحديثة) لتصغير الملف.
const woff2Only = {
  name: "fontsource-woff2-only",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (id.includes("@fontsource") && id.endsWith(".css")) {
      return code.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/g, "");
    }
  },
};

export default defineConfig({
  plugins: [woff2Only, react(), tailwindcss(), viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 10_000,
  },
});
