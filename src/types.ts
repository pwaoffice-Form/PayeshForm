export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file'
  | 'image'
  | 'signature'
  | 'gps'
  | 'heading'
  | 'paragraph'
  | 'divider';

export type FieldWidth = 'full' | 'half' | 'third';

export interface Field {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  help?: string;
  required?: boolean;
  options?: string[];
  width: FieldWidth;
}

export interface Page {
  id: string;
  title: string;
  fields: Field[];
}

export interface FormDef {
  id: string;
  title: string;
  description: string;
  pages: Page[];
  version: number;
  createdAt: number;
  updatedAt: number;
}
