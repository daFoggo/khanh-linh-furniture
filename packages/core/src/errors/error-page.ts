const style = `
:root { color-scheme: light }
body {
  margin: 0;
  background: #fff;
  color: oklch(21% 0.006 285.885);
  font: 1rem/1.5 system-ui, sans-serif;
}
main {
  box-sizing: border-box;
  max-width: 24rem;
  margin: 18svh auto 0;
  padding: 3rem 1rem;
  text-align: center;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
h1 {
  margin: 0;
  font-size: 1.5rem;
  line-height: 1.25;
  letter-spacing: -0.025em;
}
p {
  margin: 0.5rem 0 0;
  color: oklch(44.2% 0.017 285.786);
  font-size: 0.875rem;
}
code { display: block; font-size: 0.75rem }
nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1rem;
}
a {
  box-sizing: border-box;
  min-height: 3rem;
  padding: 0.6875rem 1.4375rem;
  border: 1px solid;
  border-color: oklch(92% 0.004 286.32);
  border-radius: 1.5rem;
  color: inherit;
  font-weight: 600;
  line-height: 1.5rem;
  text-decoration: none;
}
a:hover { background: oklch(21% 0.006 285.885 / 5%) }
a:first-child {
  border-color: transparent;
  background: oklch(48.8% 0.243 264.376);
  color: #fff;
}
a:first-child:hover {
  background: oklch(42.4% 0.199 265.638);
}
a:focus-visible { outline: 2px solid; outline-color: oklch(21% 0.006 285.885); outline-offset: 2px }
@media (prefers-contrast: more) {
  p { color: inherit }
  a { border-color: currentColor }
}
@media (forced-colors: active) {
  a:focus-visible { outline-color: Highlight }
}
`

type ErrorPageTexts = {
  title: string
  text: string
  badUrlTitle: string
  badUrlText: string
  notFoundTitle: string
  notFoundText: string
  reference: string
  retry: string
  home: string
}

export const wantsPage = ({ headers }: Request) =>
  headers.get("Accept")?.includes("text/html") ?? false

export function errorPage({
  status,
  requestId,
  locale,
  homeHref,
  texts,
}: {
  status: number
  requestId?: string
  locale: string
  homeHref: string
  texts: ErrorPageTexts
}) {
  const nonce = btoa(crypto.randomUUID())
  let title = texts.title
  let text = texts.text
  if (status === 400) {
    title = texts.badUrlTitle
    text = texts.badUrlText
  }
  if (status === 404) {
    title = texts.notFoundTitle
    text = texts.notFoundText
  }
  const reference =
    requestId && `<p>${texts.reference} <code>${requestId}</code></p>`
  const retry = status >= 500 && `<a href="">${texts.retry}</a>`

  return new Response(
    `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style nonce="${nonce}">${style}</style>
</head>
<body>
<main>
<h1>${title}</h1>
<p>${text}</p>
${reference || ""}
<nav>${retry || ""}<a href="${homeHref}">${texts.home}</a></nav>
</main>
</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": `default-src 'none'; style-src 'nonce-${nonce}'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
        ...(requestId && { "X-Request-Id": requestId }),
      },
    }
  )
}
