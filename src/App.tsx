import { APP_VERSION } from './version';
import { useEffect, useRef, useState } from 'react';
import type { FormDef } from './types';
import { deleteForm, listForms, saveForm } from './db';
import { cloneForm, createForm, uid } from './tools';
import Home from './Home';
import Builder from './Builder';
import Help from './Help';

type View = 'home' | 'builder' | 'help';

export default function App() {
  const [forms, setForms] = useState<FormDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>('home');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    listForms()
      .then((list) => setForms(list.sort((a, b) => b.updatedAt - a.updatedAt)))
      .catch(() => setError('ذخیره‌سازی مرورگر در دسترس نیست (حالت خصوصی؟). تغییرات ماندگار نخواهد بود.'))
      .finally(() => setLoading(false));
    navigator.storage?.persist?.().catch(() => undefined);
  }, []);

  const persist = (f: FormDef) =>
    saveForm(f)
      .then(() => setSaved(true))
      .catch(() => setError('ذخیره‌سازی ناموفق بود.'));

  const update = (f: FormDef) => {
    const nf = { ...f, updatedAt: Date.now() };
    setForms((fs) => fs.map((x) => (x.id === nf.id ? nf : x)));
    setSaved(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void persist(nf), 400);
  };

  const open = (id: string) => {
    setCurrentId(id);
    setView('builder');
  };

  const newForm = () => {
    const f = createForm();
    setForms((fs) => [f, ...fs]);
    void persist(f);
    open(f.id);
  };

  const duplicate = (id: string) => {
    const src = forms.find((f) => f.id === id);
    if (!src) return;
    const c = cloneForm(src, `${src.title} (کپی)`);
    setForms((fs) => [c, ...fs]);
    void persist(c);
  };

  const remove = (id: string) => {
    setForms((fs) => fs.filter((f) => f.id !== id));
    void deleteForm(id);
  };

  const importForms = (list: FormDef[]) => {
    const existing = new Set(forms.map((f) => f.id));
    const prepared = list.map((f) => (existing.has(f.id) ? { ...f, id: uid(), title: `${f.title} (وارد شده)` } : f));
    setForms((fs) => [...prepared, ...fs]);
    prepared.forEach((f) => void persist(f));
  };

  const current = forms.find((f) => f.id === currentId) ?? null;

  return (
    <div className="app">
      <header className="top">
        <div className="brand" onClick={() => setView('home')}>
          <span className="logo"><img src="./icon-48x48.png" alt="" /></span><span>پایش فرم</span><small className="app-version">نسخه {APP_VERSION}</small>
        </div>
        <nav>
          <button className={view !== 'help' ? 'active' : ''} onClick={() => setView('home')}>
            فرم‌ها
          </button>
          <button className={view === 'help' ? 'active' : ''} onClick={() => setView('help')}>
            راهنما
          </button>
        </nav>
      </header>
      {error && <div className="notice bad">{error}</div>}
      <div className="content">
        {loading ? (
          <p className="muted center">در حال بارگذاری...</p>
        ) : view === 'help' ? (
          <Help />
        ) : view === 'builder' && current ? (
          <Builder form={current} onChange={update} onBack={() => setView('home')} saved={saved} />
        ) : (
          <Home
            forms={forms}
            onNew={newForm}
            onOpen={open}
            onDuplicate={duplicate}
            onDelete={remove}
            onImport={importForms}
          />
        )}
      </div>
    </div>
  );
}
