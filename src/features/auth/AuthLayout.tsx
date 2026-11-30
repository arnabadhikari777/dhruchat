import type { ReactNode } from 'react';
import { StarMark } from '@/components/ui/Icon';
import s from './auth.module.css';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <div className={s.card}>
        <div className={s.brand}><StarMark size={32} /> Dhru</div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>{title}</h1>
        {children}
      </div>
    </div>
  );
}

