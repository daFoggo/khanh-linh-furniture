const known: [name: string, pattern: RegExp][] = [
  ["Gemini", /^(gemini|gemini\.google\.com)$/],
  [
    "Google",
    /^(google|google\.(com?\.)?[a-z]{2,3}|com\.google\.android\.googlequicksearchbox)$/,
  ],
  ["Facebook", /^(facebook|fb|(.+\.)?(facebook\.com|fb\.com|fb\.me))$/],
  ["Zalo", /^(zalo|(.+\.)?zalo\.me)$/],
  ["TikTok", /^(tiktok|(.+\.)?tiktok\.com)$/],
  ["Cốc Cốc", /^(coccoc|(.+\.)?coccoc\.com)$/],
  ["Bing", /^(bing|(.+\.)?bing\.com)$/],
  ["YouTube", /^(youtube|(.+\.)?(youtube\.com|youtu\.be))$/],
  ["Instagram", /^(instagram|ig|(.+\.)?instagram\.com)$/],
  ["ChatGPT", /^(chatgpt|(.+\.)?(chatgpt\.com|chat\.openai\.com))$/],
  ["Perplexity", /^(perplexity|(.+\.)?perplexity\.ai)$/],
  ["Copilot", /^(copilot|copilot\.microsoft\.com|(.+\.)?copilot\.com)$/],
  ["Claude", /^(claude|(.+\.)?claude\.(ai|com))$/],
]

export function visitSource(address: string) {
  const host = address
    .toLowerCase()
    .replace(/^((www|m|l|lm|mobile|amp)\.)+(?=[^.]+\.)/, "")
  return known.find(([, pattern]) => pattern.test(host))?.[0] ?? host
}
