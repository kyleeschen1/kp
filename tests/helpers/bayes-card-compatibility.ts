// Only these two KaTeX layout classes changed in the accepted Bayes fixtures.
// Callers pin current bytes too, so a future rename must be reviewed explicitly.
export function beforeKatex018(html: string) {
  return html.replaceAll('class="katex-base"', 'class="base"')
    .replaceAll('class="katex-strut"', 'class="strut"');
}
