import { useRef, useState } from 'react';
import type { FormDef } from './types';
import { exportAll, exportOne, parseImport } from './io';

interface Props {
  forms: FormDef[];
  onNew: () => void;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (forms: FormDef[]) => void;
}

export default function Home({ forms, onNew, onOpen, onDuplicate, onDelete, onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const list = parseImport(await file.text());
      onImport(list);
      setMsg({ ok: true, text: `${list.length} فرم وارد شد.` });
    } catch {
      setMsg({ ok: false, text: 'ورود فایل ناموفق بود. فایل JSON معتبر پایش‌فرم انتخاب کنید.' });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const count = (f: FormDef) => f.pages.reduce((n, p) => n + p.fields.length, 0);

  return (
    <div className="home">
      <div className="toolbar">
        <button className="btn primary" onClick={onNew}>＋ فرم جدید</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>ورود JSON</button>
        <button className="btn" onClick={() => exportAll(forms)} disabled={forms.length === 0}>
          خروجی همه (پشتیبان)
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => handleFile(e.target.files?.[0])} />
      </div>
      {msg && <div className={`notice ${msg.ok ? 'ok' : 'bad'}`}>{msg.text}</div>}

      {forms.length === 0 ? (
        <div className="empty">
          <p>هنوز فرمی نساخته‌اید.</p>
          <button className="btn primary" onClick={onNew}>ساخت اولین فرم</button>
        </div>
      ) : (
        <ul className="form-list">
          {forms.map((f) => (
            <li key={f.id} className="card">
              <div className="card-main" onClick={() => onOpen(f.id)}>
                <strong>{f.title || 'بدون عنوان'}</strong>
                <span className="muted">
                  {f.pages.length} صفحه · {count(f)} فیلد · ویرایش: {new Date(f.updatedAt).toLocaleString('fa-IR')}
                </span>
              </div>
              <div className="card-actions">
                <button className="btn small" onClick={() => onOpen(f.id)}>ویرایش</button>
                <button className="btn small" onClick={() => onDuplicate(f.id)}>کپی</button>
                <button className="btn small" onClick={() => exportOne(f)}>JSON</button>
                <button
                  className="btn small danger"
                  onClick={() => confirm(`فرم «${f.title}» حذف شود؟`) && onDelete(f.id)}
                >
                  حذف
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
