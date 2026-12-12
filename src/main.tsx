import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPaperStore } from './utils/paperStore';
import { migrateEmbeddedPaperPages } from './utils/storage';

// تُحمَّل صفحات أوراق الفروض من IndexedDB قبل أول عرض حتى تبقى قراءة الحالة متزامنة،
// وتُنقل الصفحات المحفوظة بنسخ سابقة داخل localStorage إلى IndexedDB.
void initPaperStore()
  .then(() => migrateEmbeddedPaperPages())
  .catch(() => 0)
  .finally(() => {
    createRoot(document.getElementById('root')!).render(<App />);
  });
