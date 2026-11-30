import type { Field, FieldType, FormDef } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export interface ToolDef {
  type: FieldType;
  label: string;
  icon: string;
  category: string;
  defaults: Partial<Field>;
}

/** کتابخانه ابزارهای فرم (نسخه اولیه) */
export const TOOLS: ToolDef[] = [
  { type: 'text', label: 'متن کوتاه', icon: 'Aa', category: 'متنی', defaults: { label: 'عنوان فیلد' } },
  { type: 'textarea', label: 'متن بلند', icon: '¶', category: 'متنی', defaults: { label: 'توضیحات' } },
  { type: 'number', label: 'عدد', icon: '123', category: 'عددی', defaults: { label: 'مقدار', width: 'half' } },
  {
    type: 'select',
    label: 'لیست کشویی',
    icon: '▾',
    category: 'انتخابی',
    defaults: { label: 'انتخاب کنید', options: ['گزینه ۱', 'گزینه ۲', 'گزینه ۳'], width: 'half' },
  },
  {
    type: 'radio',
    label: 'تک‌انتخابی',
    icon: '◉',
    category: 'انتخابی',
    defaults: { label: 'یک گزینه را انتخاب کنید', options: ['بله', 'خیر'] },
  },
  {
    type: 'checkbox',
    label: 'چندانتخابی',
    icon: '☑',
    category: 'انتخابی',
    defaults: { label: 'گزینه‌ها', options: ['گزینه ۱', 'گزینه ۲', 'گزینه ۳'] },
  },
  { type: 'date', label: 'تاریخ', icon: '📅', category: 'تاریخ', defaults: { label: 'تاریخ', width: 'half' } },
  { type: 'file', label: 'بارگذاری فایل', icon: '📎', category: 'میدانی', defaults: { label: 'فایل پیوست' } },
  { type: 'image', label: 'تصویر / دوربین', icon: '📷', category: 'میدانی', defaults: { label: 'ثبت تصویر' } },
  { type: 'signature', label: 'امضا', icon: '✍️', category: 'میدانی', defaults: { label: 'امضا' } },
  { type: 'gps', label: 'موقعیت GPS', icon: '📍', category: 'میدانی', defaults: { label: 'موقعیت مکانی' } },
  { type: 'heading', label: 'عنوان بخش', icon: 'H', category: 'نمایشی', defaults: { label: 'عنوان بخش' } },
  {
    type: 'paragraph',
    label: 'متن توضیحی',
    icon: 'T',
    category: 'نمایشی',
    defaults: { label: 'متن توضیحی را اینجا بنویسید.' },
  },
  { type: 'divider', label: 'خط جداکننده', icon: '—', category: 'نمایشی', defaults: { label: 'خط جداکننده' } },
];

export const CATEGORIES = ['متنی', 'عددی', 'انتخابی', 'تاریخ', 'میدانی', 'نمایشی'];
export const DISPLAY_TYPES: FieldType[] = ['heading', 'paragraph', 'divider'];
export const OPTION_TYPES: FieldType[] = ['select', 'radio', 'checkbox'];
export const PLACEHOLDER_TYPES: FieldType[] = ['text', 'textarea', 'number'];

export const toolOf = (type: FieldType) => TOOLS.find((t) => t.type === type);

export function createField(type: FieldType): Field {
  const t = toolOf(type);
  return {
    id: uid(),
    type,
    label: t?.defaults.label ?? type,
    required: false,
    width: 'full',
    ...(t?.defaults ?? {}),
    options: t?.defaults.options ? [...t.defaults.options] : undefined,
  };
}

export function createForm(title = 'فرم جدید'): FormDef {
  const now = Date.now();
  return {
    id: uid(),
    title,
    description: '',
    pages: [{ id: uid(), title: 'صفحه ۱', fields: [] }],
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
}

/** کپی فرم با شناسه‌های جدید */
export function cloneForm(f: FormDef, title: string): FormDef {
  const now = Date.now();
  return {
    ...f,
    id: uid(),
    title,
    createdAt: now,
    updatedAt: now,
    pages: f.pages.map((p) => ({ ...p, id: uid(), fields: p.fields.map((x) => ({ ...x, id: uid() })) })),
  };
}
