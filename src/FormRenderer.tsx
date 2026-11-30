import { useRef, useState } from 'react';
import type { Field, FormDef } from './types';
import { DISPLAY_TYPES } from './tools';

type Values = Record<string, string | string[]>;

function Signature({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (ref.current) onChange(ref.current.toDataURL('image/png'));
  };
  const clear = () => {
    const c = ref.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
    onChange('');
  };

  return (
    <div>
      <canvas
        ref={ref}
        className="sig"
        width={600}
        height={200}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <button type="button" className="btn small" onClick={clear}>
        پاک‌کردن امضا
      </button>
      {value && <span className="muted"> ✓ ثبت شد</span>}
    </div>
  );
}

function Gps({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [msg, setMsg] = useState('');
  const get = () => {
    if (!navigator.geolocation) return setMsg('مرورگر از GPS پشتیبانی نمی‌کند.');
    setMsg('در حال دریافت موقعیت...');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        onChange(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`);
        setMsg(`دقت: حدود ${Math.round(p.coords.accuracy)} متر`);
      },
      () => setMsg('دریافت موقعیت ممکن نشد. دسترسی مکان را بررسی کنید.'),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };
  return (
    <div>
      <button type="button" className="btn small" onClick={get}>
        📍 ثبت موقعیت فعلی
      </button>
      {value && <div className="gps-val" dir="ltr">{value}</div>}
      {msg && <div className="muted">{msg}</div>}
    </div>
  );
}

function Upload({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const [preview, setPreview] = useState('');
  const isImage = field.type === 'image';
  return (
    <div>
      <input
        type="file"
        accept={isImage ? 'image/*' : undefined}
        capture={isImage ? 'environment' : undefined}
        onChange={(e) => {
          const f = e.target.files?.[0];
          onChange(f ? f.name : '');
          setPreview(f && isImage ? URL.createObjectURL(f) : '');
        }}
      />
      {preview && <img className="thumb" src={preview} alt={value} />}
    </div>
  );
}

function Control({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
}) {
  const str = typeof value === 'string' ? value : '';
  const arr = Array.isArray(value) ? value : [];
  const opts = field.options ?? [];
  switch (field.type) {
    case 'text':
      return <input type="text" value={str} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'textarea':
      return <textarea rows={4} value={str} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'number':
      return (
        <input type="number" inputMode="decimal" value={str} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
      );
    case 'date':
      return <input type="date" value={str} onChange={(e) => onChange(e.target.value)} />;
    case 'select':
      return (
        <select value={str} onChange={(e) => onChange(e.target.value)}>
          <option value="">— انتخاب کنید —</option>
          {opts.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'radio':
      return (
        <div className="choices">
          {opts.map((o) => (
            <label key={o}>
              <input type="radio" name={field.id} checked={str === o} onChange={() => onChange(o)} /> {o}
            </label>
          ))}
        </div>
      );
    case 'checkbox':
      return (
        <div className="choices">
          {opts.map((o) => (
            <label key={o}>
              <input
                type="checkbox"
                checked={arr.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...arr, o] : arr.filter((x) => x !== o))}
              />{' '}
              {o}
            </label>
          ))}
        </div>
      );
    case 'file':
    case 'image':
      return <Upload field={field} value={str} onChange={onChange} />;
    case 'signature':
      return <Signature value={str} onChange={onChange} />;
    case 'gps':
      return <Gps value={str} onChange={onChange} />;
    default:
      return null;
  }
}

export default function FormRenderer({ form }: { form: FormDef }) {
  const [page, setPage] = useState(0);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  if (form.pages.length === 0) return <p className="muted">این فرم هیچ صفحه‌ای ندارد.</p>;
  const idx = Math.min(page, form.pages.length - 1);
  const cur = form.pages[idx];
  const last = idx === form.pages.length - 1;

  const validate = () => {
    const e: Record<string, string> = {};
    for (const f of cur.fields) {
      if (!f.required || DISPLAY_TYPES.includes(f.type)) continue;
      const v = values[f.id];
      if (v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) e[f.id] = 'تکمیل این فیلد الزامی است.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (!validate()) return;
    if (last) setDone(true);
    else setPage(idx + 1);
    window.scrollTo?.({ top: 0 });
  };
  const prev = () => {
    setErrors({});
    setPage(Math.max(0, idx - 1));
  };

  if (done) {
    const rows = form.pages.flatMap((p) => p.fields).filter((f) => !DISPLAY_TYPES.includes(f.type));
    return (
      <div className="fr">
        <div className="notice ok">پیش‌نمایش با موفقیت تکمیل شد. (در این حالت پاسخی ذخیره یا ارسال نمی‌شود.)</div>
        <table className="answers">
          <tbody>
            {rows.map((f) => {
              const v = values[f.id];
              const shown = Array.isArray(v) ? v.join('، ') : f.type === 'signature' && v ? '(امضا ثبت شد)' : v || '—';
              return (
                <tr key={f.id}>
                  <th>{f.label}</th>
                  <td>{shown}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button
          className="btn"
          onClick={() => {
            setDone(false);
            setPage(0);
            setValues({});
          }}
        >
          شروع مجدد
        </button>
      </div>
    );
  }

  return (
    <div className="fr">
      <h2>{form.title}</h2>
      {form.description && <p className="muted">{form.description}</p>}
      <div className="progress" aria-label="پیشرفت">
        <div style={{ width: `${((idx + 1) / form.pages.length) * 100}%` }} />
      </div>
      <div className="muted center">
        صفحه {idx + 1} از {form.pages.length} — {cur.title}
      </div>

      <div className="grid">
        {cur.fields.map((f) => {
          if (f.type === 'heading') return <h3 key={f.id} className={`w-${f.width}`}>{f.label}</h3>;
          if (f.type === 'paragraph') return <p key={f.id} className={`w-${f.width}`}>{f.label}</p>;
          if (f.type === 'divider') return <hr key={f.id} className="w-full" />;
          return (
            <div key={f.id} className={`field w-${f.width} ${errors[f.id] ? 'has-error' : ''}`}>
              <label className="lbl">
                {f.label}
                {f.required && <span className="req"> *</span>}
              </label>
              <Control field={f} value={values[f.id]} onChange={(v) => setValues({ ...values, [f.id]: v })} />
              {f.help && <div className="muted small-t">{f.help}</div>}
              {errors[f.id] && <div className="err">{errors[f.id]}</div>}
            </div>
          );
        })}
      </div>
      {cur.fields.length === 0 && <p className="muted center">این صفحه هنوز فیلدی ندارد.</p>}

      <div className="nav-row">
        <button className="btn" onClick={prev} disabled={idx === 0}>
          قبلی
        </button>
        <button className="btn primary" onClick={next}>
          {last ? 'پایان پیش‌نمایش' : 'بعدی'}
        </button>
      </div>
    </div>
  );
}
