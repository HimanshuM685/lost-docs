// Inserts a mid-article ad marker before the h2 nearest the middle. Never inside code.
export default function rehypeAd() {
  return (tree) => {
    const h2s = tree.children
      .map((n, i) => (n.type === 'element' && n.tagName === 'h2' ? i : -1))
      .filter((i) => i > 0);
    if (h2s.length < 2) return;
    const at = h2s[Math.floor(h2s.length / 2)];
    tree.children.splice(at, 0, {
      type: 'element',
      tagName: 'aside',
      properties: { className: ['ad'], dataAd: 'mid' },
      children: [],
    });
  };
}
