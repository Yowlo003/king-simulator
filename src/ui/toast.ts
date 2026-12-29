import { h, render } from 'preact';
let timer: ReturnType<typeof setTimeout> | null = null;
let current = '';
let kind: 'info' | 'warn' = 'info';

export function showToast(text: string, level: 'info' | 'warn' = 'info') {
  current = text; kind = level;
  drawToast();
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { current = ''; drawToast(); }, 4000);
}

function drawToast() {
  let root = document.getElementById('toast');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast';
    document.body.appendChild(root);
  }
  render(current ? h('div', { class: `toast-box ${kind}`, role: 'status' }, current) : null, root);
}
