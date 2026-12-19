/**
 * قفل بين تبويبات المتصفح (BroadcastChannel): تبويب واحد فقط يكتب في التخزين المحلي.
 * عند فتح التطبيق في تبويب ثانٍ يصبح هذا الأخير «للقراءة فقط» حتى لا يكتب أحدهما فوق تعديلات الآخر بصمت.
 * - «العمل في هذا التبويب»: ينقل الكتابة إليه، ويصبح الآخر للقراءة فقط.
 * - التبويب النشط يعلن عن نفسه كل ثانيتين؛ إذا أُغلق (أو توقف) يصبح التبويب الآخر نشطا تلقائيا بعد ثوانٍ.
 * - عند تعارض تبويبين نشطين يبقى الأحدث نشاطا (since الأكبر)، وتبويب جديد لم يُعلن بعد يخسر دائما.
 * - في متصفح بلا BroadcastChannel لا يتغير شيء (السلوك القديم).
 */
type Msg = { t: 'hello' | 'active' | 'takeover' | 'bye'; id: string; since: number };

const HEARTBEAT_MS = 2000;
const STALE_MS = 6000;
const CLAIM_DELAY_MS = 500;

export interface TabLock {
  /** ينقل الكتابة إلى هذا التبويب */
  takeOver: () => void;
  dispose: () => void;
}

export function createTabLock(
  onChange: (readOnly: boolean, becameActiveFromOther: boolean) => void
): TabLock | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let ch: BroadcastChannel;
  try {
    ch = new BroadcastChannel('cdt-math-v2:tabs');
  } catch {
    return null;
  }
  let readOnly = false;
  /** لحظة صيرورة هذا التبويب نشطا (0: لم يُعلن بعد) */
  let since = 0;
  let lastActiveSeen = 0;

  const set = (ro: boolean, fromOther = false) => {
    if (ro === readOnly) return;
    readOnly = ro;
    onChange(ro, fromOther);
  };
  const post = (t: Msg['t']) => {
    try {
      ch.postMessage({ t, id, since } satisfies Msg);
    } catch {
      // ignore
    }
  };
  const claim = (fromOther: boolean) => {
    since = Date.now();
    set(false, fromOther);
    post('active');
  };

  ch.onmessage = (e: MessageEvent<Msg>) => {
    const m = e.data;
    if (!m || m.id === id) return;
    if (m.t === 'hello') {
      if (!readOnly && since > 0) post('active');
    } else if (m.t === 'active') {
      lastActiveSeen = Date.now();
      if (!readOnly && (since === 0 || m.since > since)) set(true);
    } else if (m.t === 'takeover') {
      lastActiveSeen = Date.now();
      set(true);
    } else if (m.t === 'bye' && readOnly) {
      claim(true);
    }
  };

  const claimTimer = setTimeout(() => {
    if (!readOnly && since === 0) claim(false);
  }, CLAIM_DELAY_MS);
  const beat = setInterval(() => {
    if (!readOnly) {
      if (since > 0) post('active');
    } else if (Date.now() - lastActiveSeen > STALE_MS) {
      claim(true);
    }
  }, HEARTBEAT_MS);

  const onHide = () => {
    if (!readOnly && since > 0) post('bye');
  };
  window.addEventListener('pagehide', onHide);
  post('hello');

  return {
    takeOver: () => {
      since = Date.now();
      post('takeover');
      set(false, true);
    },
    dispose: () => {
      onHide();
      clearTimeout(claimTimer);
      clearInterval(beat);
      window.removeEventListener('pagehide', onHide);
      ch.close();
    },
  };
}
