import { useState } from 'react';
import type { Field, FieldType, FieldWidth, FormDef, Page } from './types';
import { CATEGORIES, DISPLAY_TYPES, OPTION_TYPES, PLACEHOLDER_TYPES, TOOLS, createField, toolOf, uid } from './tools';
import FormRenderer from './FormRenderer';

interface Props {
  form: FormDef;
  onChange: (f: FormDef) => void;
  onBack: () => void;
  saved: boolean;
}

type Panel = 'tools' | 'canvas' | 'props';

export default function Builder({ form, onChange, onBack, saved }: Props) {
  const [pageIdx, setPageIdx] = useState(0);
  const [selId, setSelId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState<Panel>('canvas');
  const [preview, setPreview] = useState(false);
  const [over, setOver] = useState<number | null>(null);

  const pi = Math.min(pageIdx, form.pages.length - 1);
  const page = form.pages[pi];
  const sel = page.fields.find((f) => f.id === selId) ?? null;

  const setPages = (pages: Page[]) => onChange({ ...form, pages });
  const setFields = (fields: Field[]) => setPages(form.pages.map((p, i) => (i === pi ? { ...p, fields } : p)));

  // ---------- عملیات فیلد ----------
  const addTool = (type: FieldType, index?: number) => {
    const f = createField(type);
    const fields = [...page.fields];
    fields.splice(index ?? fields.length, 0, f);
    setFields(fields);
    setSelId(f.id);
  };
  const moveField = (id: string, index: number) => {
    const from = page.fields.findIndex((f) => f.id === id);
    if (from < 0) return;
    const fields = [...page.fields];
    const [f] = fields.splice(from, 1);
    fields.splice(from < index ? index - 1 : index, 0, f);
    setFields(fields);
  };
  const moveBy = (id: string, d: -1 | 1) => {
    const i = page.fields.findIndex((f) => f.id === id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= page.fields.length) return;
    const fields = [...page.fields];
    [fields[i], fields[j]] = [fields[j], fields[i]];
    setFields(fields);
  };
  const patchField = (id: string, patch: Partial<Field>) =>
    setFields(page.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const removeField = (id: string) => {
    setFields(page.fields.filter((f) => f.id !== id));
    setSelId(null);
  };
  const copyField = (id: string) => {
    const i = page.fields.findIndex((f) => f.id === id);
    if (i < 0) return;
    const c: Field = { ...page.fields[i], id: uid(), options: page.fields[i].options && [...page.fields[i].options!] };
    const fields = [...page.fields];
    fields.splice(i + 1, 0, c);
    setFields(fields);
    setSelId(c.id);
  };
  const moveToPage = (id: string, target: number) => {
    if (target === pi) return;
    const f = page.fields.find((x) => x.id === id);
    if (!f) return;
    setPages(
      form.pages.map((p, i) =>
        i === pi ? { ...p, fields: p.fields.filter((x) => x.id !== id) } : i === target ? { ...p, fields: [...p.fields, f] } : p
      )
    );
    setSelId(null);
  };

  // ---------- عملیات صفحه ----------
  const addPage = () => {
    setPages([...form.pages, { id: uid(), title: `صفحه ${form.pages.length + 1}`, fields: [] }]);
    setPageIdx(form.pages.length);
    setSelId(null);
  };
  const removePage = () => {
    if (form.pages.length <= 1) return;
    if (page.fields.length > 0 && !confirm(`صفحه «${page.title}» و ${page.fields.length} فیلد آن حذف شود؟`)) return;
    setPages(form.pages.filter((_, i) => i !== pi));
    setPageIdx(Math.max(0, pi - 1));
    setSelId(null);
  };
  const movePage = (d: -1 | 1) => {
    const j = pi + d;
    if (j < 0 || j >= form.pages.length) return;
    const pages = [...form.pages];
    [pages[pi], pages[j]] = [pages[j], pages[pi]];
    setPages(pages);
    setPageIdx(j);
  };
  const renamePage = (title: string) => setPages(form.pages.map((p, i) => (i === pi ? { ...p, title } : p)));

  // ---------- Drag & Drop ----------
  const onDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    const tool = e.dataTransfer.getData('application/x-tool');
    const fid = e.dataTransfer.getData('application/x-field');
    if (tool) addTool(tool as FieldType, index);
    else if (fid) moveField(fid, index);
    setOver(null);
  };
  const allow = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(index);
  };

  const q = search.trim();
  const filtered = TOOLS.filter((t) => !q || t.label.includes(q) || t.category.includes(q));

  return (
    <div className="builder">
      <div className="b-head">
        <button className="btn small" onClick={onBack}>
          → فرم‌ها
        </button>
        <input
          className="title-input"
          value={form.title}
          onChange={(e) => onChange({ ...form, title: e.target.value })}
          placeholder="عنوان فرم"
        />
        <span className={`save-state ${saved ? 'ok' : ''}`}>{saved ? '✓ ذخیره شد' : 'در حال ذخیره...'}</span>
        <button className="btn primary small" onClick={() => setPreview(true)}>
          پیش‌نمایش
        </button>
      </div>

      <div className="page-bar">
        {form.pages.map((p, i) => (
          <button
            key={p.id}
            className={`tab ${i === pi ? 'active' : ''}`}
            onClick={() => {
              setPageIdx(i);
              setSelId(null);
            }}
          >
            {p.title || `صفحه ${i + 1}`}
          </button>
        ))}
        <button className="tab add" onClick={addPage}>
          + صفحه
        </button>
      </div>

      <div className="builder-body">
        {/* پنل ابزارها */}
        <aside className={`panel ${panel === 'tools' ? 'active' : ''}`}>
          <h4>کتابخانه ابزارها</h4>
          <input type="search" placeholder="جست‌وجوی ابزار..." value={search} onChange={(e) => setSearch(e.target.value)} />
          {CATEGORIES.map((cat) => {
            const items = filtered.filter((t) => t.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat} className="cat">
                <div className="cat-title">{cat}</div>
                <div className="tool-grid">
                  {items.map((t) => (
                    <button
                      key={t.type}
                      className="tool"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-tool', t.type);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => {
                        addTool(t.type);
                        setPanel('canvas');
                      }}
                      title="کلیک کنید یا بکشید"
                    >
                      <span className="ic">{t.icon}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && <p className="muted">ابزاری یافت نشد.</p>}
        </aside>

        {/* بوم طراحی */}
        <main className={`panel canvas-panel ${panel === 'canvas' ? 'active' : ''}`}>
          <div className="page-tools">
            <input value={page.title} onChange={(e) => renamePage(e.target.value)} aria-label="عنوان صفحه" />
            <button className="btn small" onClick={() => movePage(-1)} disabled={pi === 0} title="انتقال صفحه به راست">
              ▶
            </button>
            <button className="btn small" onClick={() => movePage(1)} disabled={pi === form.pages.length - 1} title="انتقال صفحه به چپ">
              ◀
            </button>
            <button className="btn small danger" onClick={removePage} disabled={form.pages.length <= 1}>
              حذف صفحه
            </button>
          </div>
          <textarea
            className="desc"
            rows={2}
            placeholder="توضیح فرم (اختیاری)"
            value={form.description}
            onChange={(e) => onChange({ ...form, description: e.target.value })}
          />

          <div className="canvas grid" onDragOver={(e) => allow(e, page.fields.length)} onDrop={(e) => onDrop(e, page.fields.length)}>
            {page.fields.map((f, i) => (
              <div
                key={f.id}
                className={`cf w-${f.width} ${selId === f.id ? 'sel' : ''} ${over === i ? 'over' : ''}`}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-field', f.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => allow(e, i)}
                onDrop={(e) => onDrop(e, i)}
                onDragEnd={() => setOver(null)}
                onClick={() => {
                  setSelId(f.id);
                  setPanel('props');
                }}
              >
                <div className="cf-top">
                  <span className="chip">
                    {toolOf(f.type)?.icon} {toolOf(f.type)?.label}
                  </span>
                  <span className="cf-actions">
                    <button title="بالا" onClick={(e) => { e.stopPropagation(); moveBy(f.id, -1); }} disabled={i === 0}>↑</button>
                    <button title="پایین" onClick={(e) => { e.stopPropagation(); moveBy(f.id, 1); }} disabled={i === page.fields.length - 1}>↓</button>
                    <button title="کپی" onClick={(e) => { e.stopPropagation(); copyField(f.id); }}>⧉</button>
                    <button title="حذف" onClick={(e) => { e.stopPropagation(); removeField(f.id); }}>✕</button>
                  </span>
                </div>
                <div className="cf-label">
                  {f.type === 'divider' ? <hr /> : f.label}
                  {f.required && <span className="req"> *</span>}
                </div>
                {f.options && <div className="muted small-t">{f.options.join(' · ')}</div>}
              </div>
            ))}
            {page.fields.length === 0 && (
              <div className="empty-canvas w-full">
                ابزاری از پنل «ابزارها» انتخاب کنید یا اینجا رها کنید.
              </div>
            )}
          </div>
        </main>

        {/* پنل تنظیمات */}
        <aside className={`panel ${panel === 'props' ? 'active' : ''}`}>
          <h4>تنظیمات فیلد</h4>
          {!sel && <p className="muted">یک فیلد را در بوم انتخاب کنید.</p>}
          {sel && (
            <div className="props">
              <label>
                {DISPLAY_TYPES.includes(sel.type) ? 'متن' : 'برچسب'}
                <input value={sel.label} onChange={(e) => patchField(sel.id, { label: e.target.value })} />
              </label>
              {PLACEHOLDER_TYPES.includes(sel.type) && (
                <label>
                  متن راهنمای داخل فیلد
                  <input value={sel.placeholder ?? ''} onChange={(e) => patchField(sel.id, { placeholder: e.target.value })} />
                </label>
              )}
              {!DISPLAY_TYPES.includes(sel.type) && (
                <label>
                  توضیح زیر فیلد
                  <input value={sel.help ?? ''} onChange={(e) => patchField(sel.id, { help: e.target.value })} />
                </label>
              )}
              {OPTION_TYPES.includes(sel.type) && (
                <label>
                  گزینه‌ها (هر خط یک گزینه)
                  <textarea
                    rows={5}
                    value={(sel.options ?? []).join('\n')}
                    onChange={(e) => patchField(sel.id, { options: e.target.value.split('\n') })}
                    onBlur={(e) =>
                      patchField(sel.id, { options: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })
                    }
                  />
                </label>
              )}
              {!DISPLAY_TYPES.includes(sel.type) && (
                <label className="inline">
                  <input type="checkbox" checked={!!sel.required} onChange={(e) => patchField(sel.id, { required: e.target.checked })} />
                  فیلد اجباری
                </label>
              )}
              {sel.type !== 'divider' && (
                <label>
                  عرض
                  <select value={sel.width} onChange={(e) => patchField(sel.id, { width: e.target.value as FieldWidth })}>
                    <option value="full">کامل</option>
                    <option value="half">نصف</option>
                    <option value="third">یک‌سوم</option>
                  </select>
                </label>
              )}
              {form.pages.length > 1 && (
                <label>
                  انتقال به صفحه
                  <select value={pi} onChange={(e) => moveToPage(sel.id, Number(e.target.value))}>
                    {form.pages.map((p, i) => (
                      <option key={p.id} value={i}>
                        {p.title || `صفحه ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="row">
                <button className="btn small" onClick={() => copyField(sel.id)}>کپی</button>
                <button className="btn small danger" onClick={() => removeField(sel.id)}>حذف</button>
              </div>
            </div>
          )}
        </aside>
      </div>

      <nav className="mobile-tabs">
        <button className={panel === 'tools' ? 'active' : ''} onClick={() => setPanel('tools')}>ابزارها</button>
        <button className={panel === 'canvas' ? 'active' : ''} onClick={() => setPanel('canvas')}>طراحی</button>
        <button className={panel === 'props' ? 'active' : ''} onClick={() => setPanel('props')}>تنظیمات</button>
      </nav>

      {preview && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head">
              <strong>پیش‌نمایش زنده</strong>
              <button className="btn small" onClick={() => setPreview(false)}>بستن ✕</button>
            </div>
            <FormRenderer form={form} />
          </div>
        </div>
      )}
    </div>
  );
}
