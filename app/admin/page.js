'use client';
import { useEffect, useState } from 'react';

export default function AdminPage() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    (async () => {
      const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/uploads?select=*&order=created_at.desc`;
      const res = await fetch(url, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` } });
      if (res.ok) setItems(await res.json());
    })();
  }, []);

  return (
    <main className="space-y-3">
      <h2 className="font-semibold">Admin</h2>
      <p className="text-sm text-gray-600">Demo-only admin list. Add auth later.</p>
      {items.map(it => (
        <div key={it.id} className="card">
          <div className="text-sm font-medium">{it.crop} · {it.disease_label}</div>
          <div className="text-xs text-gray-500">{new Date(it.created_at).toLocaleString()}</div>
        </div>
      ))}
    </main>
  );
}
