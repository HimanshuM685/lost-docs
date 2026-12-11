'use client';
import { useEffect } from 'react';

export function CopyButtons() {
  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.prose pre:not([data-copy])').forEach((pre) => {
      pre.dataset.copy = '1';
      const b = document.createElement('button');
      b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
      b.onclick = () => navigator.clipboard.writeText(pre.querySelector('code')?.innerText ?? '').then(() => {
        b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1500);
      });
      pre.appendChild(b);
    });
  }, []);
  return null;
}
