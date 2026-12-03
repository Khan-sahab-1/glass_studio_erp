'use client';
import { useEffect, useRef } from 'react';

export default function Home() {
  const root = useRef(null);
  useEffect(() => {
    import('../lib/crm').then((m) => m.startCrm(root.current));
  }, []);
  return (
    <div ref={root} id="crmRoot">
      <div className="loading">Loading GlassStudio CRM…</div>
    </div>
  );
}
