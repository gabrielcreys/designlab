/**
 * design-lab · markdown
 * Conversor mínimo de Markdown → HTML para ler os estudos dentro do site (sem dependência).
 * Cobre o que os estudos usam: títulos, parágrafos, listas (inclusive numeradas e aninhadas
 * por recuo), tabelas, citações, blocos de código, `código`, **negrito**, *itálico*, links, ---.
 * O conteúdo é nosso (estudos/), mas mesmo assim tudo é escapado antes de formatar.
 */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const safe = /^(https?:|#|\.\.?\/|[\w-]+\.md)/.test(u) ? u : '#';
      const ext = /^https?:/.test(safe);
      return `<a href="${safe}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
    })
    .replace(/(^|[\s(])(https?:\/\/[^\s<)|]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}

export const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

export function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [], toc = [];
  let i = 0;
  const isTable = l => /^\s*\|.*\|\s*$/.test(l);
  const isList = l => /^\s*([-*]|\d+\.)\s+/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^```/.test(l)) {
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const n = h[1].length, text = h[2].trim(), id = slug(text);
      if (n === 2 || n === 3) toc.push({ level: n, text: text.replace(/[*`]/g, ''), id });
      out.push(`<h${n} id="${id}">${inline(text)}</h${n}>`); i++; continue;
    }
    if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`); continue;
    }
    if (isTable(l) && isTable(lines[i + 1] || '') && /^[\s|:-]+$/.test(lines[i + 1])) {
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(l); i += 2;
      const rows = [];
      while (i < lines.length && isTable(lines[i])) rows.push(cells(lines[i++]));
      out.push(`<div class="md-table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
        rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (isList(l)) {
      // lista com aninhamento por recuo
      const html = []; const stack = [];
      while (i < lines.length && (isList(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && stack.length))) {
        const line = lines[i];
        const m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (!m) { html[html.length - 1] = html[html.length - 1].replace(/<\/li>$/, ' ' + inline(line.trim()) + '</li>'); i++; continue; }
        const depth = Math.floor(m[1].length / 2), tag = /\d/.test(m[2]) ? 'ol' : 'ul';
        while (stack.length > depth + 1) html.push(`</${stack.pop()}></li>`);
        if (stack.length < depth + 1) {
          if (stack.length && html.length) html[html.length - 1] = html[html.length - 1].replace(/<\/li>$/, '');
          html.push(`<${tag}>`); stack.push(tag);
        }
        html.push(`<li>${inline(m[3])}</li>`); i++;
      }
      while (stack.length) { html.push(`</${stack.pop()}>`); if (stack.length) html.push('</li>'); }
      out.push(html.join('')); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|---+\s*$)/.test(lines[i]) && !isList(lines[i]) && !isTable(lines[i])) buf.push(lines[i++].trim());
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc };
}
