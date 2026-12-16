import {createRoot} from 'react-dom/client';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/latin-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/latin-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/latin-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/ibm-plex-sans-arabic/latin-700.css';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/latin-400.css';
import '@fontsource/amiri/arabic-700.css';
import '@fontsource/amiri/latin-700.css';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/cairo/latin-400.css';
import '@fontsource/cairo/arabic-700.css';
import '@fontsource/cairo/latin-700.css';
import '@fontsource/noto-naskh-arabic/arabic-400.css';
import '@fontsource/noto-naskh-arabic/latin-400.css';
import '@fontsource/noto-naskh-arabic/arabic-700.css';
import '@fontsource/noto-naskh-arabic/latin-700.css';
import App from './App.tsx';
import './index.css';
import { initPaperStore } from './utils/paperStore';
import { migrateEmbeddedPaperPages, requestPersistentStorage } from './utils/storage';

// تُحمَّل صفحات أوراق الفروض من IndexedDB قبل أول عرض حتى تبقى قراءة الحالة متزامنة،
// وتُنقل الصفحات المحفوظة بنسخ سابقة داخل localStorage إلى IndexedDB.
void requestPersistentStorage();
void initPaperStore()
  .then(() => migrateEmbeddedPaperPages())
  .catch(() => 0)
  .finally(() => {
    createRoot(document.getElementById('root')!).render(<App />);
  });
