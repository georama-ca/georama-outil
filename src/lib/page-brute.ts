// Découpe une page HTML complète en langue, contenu de <head>, classe de <body> et contenu de <body>.
export interface PageBrute { lang: string; tete: string; classe: string; corps: string }

export function decouper(html: string): PageBrute {
  const m = html.match(/<html([^>]*)>\s*<head>([\s\S]*?)<\/head>\s*<body([^>]*)>([\s\S]*?)<\/body>\s*<\/html>/i);
  if (!m) throw new Error("Page HTML illisible : <html>, <head> ou <body> manquant");
  const attr = (s: string, n: string) => (s.match(new RegExp(`${n}="([^"]*)"`)) || [])[1] || "";
  const resteBody = m[3].replace(/class="[^"]*"/, "").trim();
  if (resteBody) throw new Error(`Attributs de <body> non pris en charge : ${resteBody}`);
  return { lang: attr(m[1], "lang") || "fr-CA", tete: m[2], classe: attr(m[3], "class"), corps: m[4] };
}
