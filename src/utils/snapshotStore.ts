/**
 * نقطة الأمان (snapshot) تُحفظ في IndexedDB مضغوطة (gzip عبر CompressionStream إن توفّر)،
 * بدل نسخة كاملة غير مضغوطة في localStorage كانت تضاعف حجم المعطيات وقد تفشل بصمت عند امتلاء المساحة.
 *
 * - قاعدة مستقلة عن قاعدة أوراق الفروض، فلا يمسّها أي تغيير هنا.
 * - كل الدوال لا ترمي أخطاء: تعيد false / null عند الفشل.
 * - مهلة قصوى حتى لا تبقى عملية معلّقة إن لم تستجب IndexedDB (مثلا file:// في بعض المتصفحات).
 */

const DB_NAME = 'daftar-annusus-snapshots';
const STORE = 'snapshots';
const LATEST = 'latest';
const TIMEOUT_MS = 4000;

interface StoredRecord {
  /** 'gzip' أو 'plain' */
  enc: 'gzip' | 'plain';
  data: Blob | string;
}

function withTimeout<T>(p: Promise<T>, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const t = setTimeout(() => resolve(fallback), TIMEOUT_MS);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      () => {
        clearTimeout(t);
        resolve(fallback);
      }
    );
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('no IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

async function gzip(text: string): Promise<Blob | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return await new Response(stream).blob();
  } catch {
    return null;
  }
}

async function gunzip(blob: Blob): Promise<string> {
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}

/** يحفظ نص نقطة الأمان (JSON) مضغوطا. يعيد true عند نجاح الكتابة الفعلية. */
export function putSnapshotText(text: string): Promise<boolean> {
  const run = async () => {
    const zipped = await gzip(text);
    const rec: StoredRecord = zipped ? { enc: 'gzip', data: zipped } : { enc: 'plain', data: text };
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(rec, LATEST);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
    return true;
  };
  return withTimeout(run(), false);
}

/** يقرأ نص آخر نقطة أمان محفوظة في IndexedDB، أو null. */
export function getSnapshotText(): Promise<string | null> {
  const run = async () => {
    const db = await openDb();
    let rec: StoredRecord | undefined;
    try {
      rec = await new Promise<StoredRecord | undefined>((resolve, reject) => {
        const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(LATEST);
        req.onsuccess = () => resolve(req.result as StoredRecord | undefined);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
    if (!rec) return null;
    if (rec.enc === 'gzip' && rec.data instanceof Blob) return await gunzip(rec.data);
    return typeof rec.data === 'string' ? rec.data : null;
  };
  return withTimeout(run(), null);
}

/** يحذف نقطة الأمان المحفوظة في IndexedDB (عند التصفير الشامل للتطبيق). */
export function clearSnapshotStore(): Promise<boolean> {
  const run = async () => {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
    return true;
  };
  return withTimeout(run(), false);
}
