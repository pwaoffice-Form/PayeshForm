import type { FormDef } from './types';
import { uid } from './tools';

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const exportOne = (f: FormDef) =>
  downloadJson(`form-${f.title.replace(/[\\/:*?"<>|\s]+/g, '_') || f.id}.json`, {
    app: 'payesh-form',
    kind: 'form',
    schema: 1,
    form: f,
  });

export const exportAll = (forms: FormDef[]) =>
  downloadJson(`payesh-form-backup-${new Date().toISOString().slice(0, 10)}.json`, {
    app: 'payesh-form',
    kind: 'forms',
    schema: 1,
    forms,
  });

function looksLikeForm(x: unknown): x is FormDef {
  const f = x as FormDef;
  return !!f && typeof f === 'object' && typeof f.title === 'string' && Array.isArray(f.pages);
}

/** تبدیل محتوای فایل JSON به فهرست فرم‌های معتبر؛ در صورت خطا استثنا می‌دهد */
export function parseImport(text: string): FormDef[] {
  const data = JSON.parse(text);
  let raw: unknown[] = [];
  if (Array.isArray(data)) raw = data;
  else if (data?.kind === 'forms' && Array.isArray(data.forms)) raw = data.forms;
  else if (data?.kind === 'form' && data.form) raw = [data.form];
  else raw = [data];
  const forms = raw.filter(looksLikeForm);
  if (forms.length === 0) throw new Error('فایل معتبر نیست.');
  const now = Date.now();
  return forms.map((f) => {
    const pages = f.pages.map((p, i) => ({
      id: p.id || uid(),
      title: p.title || `صفحه ${i + 1}`,
      fields: (p.fields || []).map((x) => ({ ...x, id: x.id || uid(), width: x.width || 'full' })),
    }));
    return {
      ...f,
      description: f.description ?? '',
      version: f.version ?? 1,
      createdAt: f.createdAt ?? now,
      updatedAt: now,
      pages: pages.length > 0 ? pages : [{ id: uid(), title: 'صفحه ۱', fields: [] }],
    };
  });
}
