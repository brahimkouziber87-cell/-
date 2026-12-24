/**
 * صفحات أوراق الفروض (صور JPEG بصيغة Data URL) تُحفظ في IndexedDB بدل localStorage:
 * مساحة localStorage محدودة (نحو 5 م.ب) وبضع أوراق كانت تكفي لملئها فيتوقف الحفظ.
 *
 * - عند بدء التطبيق تُقرأ كل الصفحات إلى ذاكرة (cache) قبل أول عرض، فتبقى قراءة الحالة متزامنة.
 * - عند الحفظ تُنزع الصفحات من JSON المحفوظ في localStorage ويُترك عددها (storedPages)،
 *   وتُكتب الصفحات في IndexedDB إذا تغيّرت.
 * - عند التحميل تُعاد الصفحات من الذاكرة.
 * - إذا تعذر فتح IndexedDB تبقى الصفحات داخل localStorage كما كانت (السلوك القديم).
 * - لا تُحذف الصفحات من IndexedDB عند حذف الورقة، حتى تبقى نسخ الأمان (snapshot) قابلة للاسترجاع.
 */
import type { EvalRecord } from '../types';

const DB_NAME = 'daftar-annusus-papers';
const STORE = 'pages';

let db: IDBDatabase | null = null;
const cache = new Map<string, string[]>();
let errorListener: ((err: unknown) => void) | null = null;

export function setPaperStoreErrorListener(cb: ((err: unknown) => void) | null): void {
  errorListener = cb;
}

export function isPaperStoreReady(): boolean {
  return db !== null;
}

const paperKey = (levelKey: string, evKey: string) => `${levelKey}|${evKey}`;

/**
 * أقصى مدة انتظار لفتح IndexedDB قبل أول عرض. قد لا يستجيب طلب الفتح أبدا
 * (لا نجاح ولا خطأ ولا blocked)، مثلا عند فتح الملف بنقرة مزدوجة (file://) في بعض المتصفحات
 * أو عند بقاء اتصال عالق. بدون هذه المهلة كانت الصفحة تبقى بيضاء.
 */
const INIT_TIMEOUT_MS = 2500;

/** يفتح القاعدة ويحمّل كل الصفحات في الذاكرة. لا يرمي خطأ أبدا. */
export async function initPaperStore(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  let timedOut = false;
  const load = async (): Promise<IDBDatabase> => {
    const opened = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        // فتحٌ متأخر بعد انتهاء المهلة: يُغلق الاتصال، ويواصل التطبيق دون IndexedDB
        if (timedOut) {
          req.result.close();
          reject(new Error('IndexedDB opened after timeout'));
          return;
        }
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
    const loaded = new Map<string, string[]>();
    await new Promise<void>((resolve, reject) => {
      const tx = opened.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (!cur) return resolve();
        if (Array.isArray(cur.value)) loaded.set(String(cur.key), cur.value as string[]);
        cur.continue();
      };
      req.onerror = () => reject(req.error);
    });
    if (timedOut) {
      opened.close();
      throw new Error('IndexedDB loaded after timeout');
    }
    loaded.forEach((pages, key) => cache.set(key, pages));
    return opened;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new Error('IndexedDB timeout'));
    }, INIT_TIMEOUT_MS);
  });
  try {
    db = await Promise.race([load(), timeout]);
  } catch {
    db = null;
    cache.clear();
  } finally {
    clearTimeout(timer);
  }
}

function putPages(key: string, pages: string[]): void {
  cache.set(key, pages);
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(pages, key);
    tx.onerror = () => errorListener?.(tx.error);
    tx.onabort = () => errorListener?.(tx.error);
  } catch (err) {
    errorListener?.(err);
  }
}

type WithEv = { ev?: Record<string, EvalRecord> };

/**
 * نسخة من الحالة صالحة لـ localStorage: صفحات الأوراق تنتقل إلى IndexedDB.
 * إذا لم تكن القاعدة متاحة تُعاد الحالة كما هي.
 */
export function stripPaperPages<T extends WithEv>(state: T, levelKey: string): T {
  if (!db || !state.ev) return state;
  let changed = false;
  const ev: Record<string, EvalRecord> = { ...state.ev };
  for (const [k, rec] of Object.entries(state.ev)) {
    const paper = rec?.subjectPaper;
    if (!paper || !Array.isArray(paper.pages) || paper.pages.length === 0) continue;
    const key = paperKey(levelKey, k);
    if (cache.get(key) !== paper.pages) putPages(key, paper.pages);
    ev[k] = { ...rec, subjectPaper: { ...paper, pages: [], storedPages: paper.pages.length } };
    changed = true;
  }
  return changed ? { ...state, ev } : state;
}

/** يعيد صفحات الأوراق المحفوظة في IndexedDB إلى الحالة (أو إلى كائن مستورد بالشكل نفسه). */
export function hydratePaperPages<T extends WithEv>(state: T, levelKey: string): T {
  if (!state?.ev || typeof state.ev !== 'object') return state;
  let changed = false;
  const ev: Record<string, EvalRecord> = { ...state.ev };
  for (const [k, rec] of Object.entries(state.ev)) {
    const paper = rec?.subjectPaper;
    if (!paper || !paper.storedPages || (paper.pages && paper.pages.length > 0)) continue;
    const pages = cache.get(paperKey(levelKey, k));
    if (!pages) continue;
    ev[k] = { ...rec, subjectPaper: { ...paper, pages } };
    changed = true;
  }
  return changed ? { ...state, ev } : state;
}

/**
 * يكتب صفحات كل أوراق الحالة في IndexedDB وينتظر اكتمال الكتابة.
 * يُستعمل في الترحيل قبل نزع الصفحات من localStorage، حتى لا تضيع إذا أُغلقت الصفحة أثناء الكتابة.
 */
export async function persistPaperPages<T extends WithEv>(state: T, levelKey: string): Promise<boolean> {
  if (!db || !state.ev) return false;
  const entries = Object.entries(state.ev).filter(
    ([, rec]) => Array.isArray(rec?.subjectPaper?.pages) && rec.subjectPaper!.pages.length > 0
  );
  if (!entries.length) return true;
  const database = db;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      entries.forEach(([k, rec]) => store.put(rec.subjectPaper!.pages, paperKey(levelKey, k)));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    entries.forEach(([k, rec]) => cache.set(paperKey(levelKey, k), rec.subjectPaper!.pages));
    return true;
  } catch (err) {
    errorListener?.(err);
    return false;
  }
}

/**
 * يحذف جميع صفحات أوراق الفروض من الذاكرة وقاعدة IndexedDB (عند تصفير التطبيق بالكامل).
 * لا يرمي خطأ أبداً ويعيد true إذا اكتمل الحذف.
 */
export async function clearPaperStore(): Promise<boolean> {
  cache.clear();
  if (!db) return true;
  const database = db;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      new Promise<void>((resolve, reject) => {
        const tx = database.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
      new Promise<void>((_, reject) => {
        timer = setTimeout(() => reject(new Error('clearPaperStore timeout')), INIT_TIMEOUT_MS);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
