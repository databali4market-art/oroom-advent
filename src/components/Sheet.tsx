import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Logo } from './Decor';

/** Okno okénka: na mobilu přes celou obrazovku, na počítači jako karta uprostřed (podle dodané grafiky). */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  /* onClose se při každém překreslení rodiče (odpočet běží po sekundách) mění. Držíme ho v ref,
     aby se zaměření a zámek posunu nastavily jen jednou při otevření a neukradly kurzor z polí. */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    addEventListener('keydown', key);
    const active = document.activeElement as HTMLElement | null;
    if (!ref.current?.contains(active)) ref.current?.focus();
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', key); };
  }, []);
  return (
    <div className="sheet-back" onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} ref={ref} tabIndex={-1}>
        <div className="sheet-top">
          <span className="sheet-day">{label}</span>
          <Logo city={false} />
          <button className="sheet-x" onClick={() => closeRef.current()} aria-label="Zavřít"><X size={16} /></button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
