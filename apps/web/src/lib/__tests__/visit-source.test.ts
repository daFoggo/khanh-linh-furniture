import { expect, test } from "vite-plus/test"

import { visitSource } from "../visit-source"

test.each([
  [
    "Facebook",
    "www.facebook.com m.facebook.com l.facebook.com lm.facebook.com",
  ],
  ["Facebook", "facebook Facebook FB fb.com fb.me"],
  ["Google", "www.google.com google.com.vn www.google.co.uk google"],
  ["Google", "com.google.android.googlequicksearchbox"],
  ["Zalo", "zalo.me chat.zalo.me zalo"],
  ["TikTok", "www.tiktok.com vt.tiktok.com tiktok"],
  ["Cốc Cốc", "coccoc.com www.coccoc.com coccoc"],
  ["Bing", "www.bing.com cn.bing.com bing"],
  ["YouTube", "www.youtube.com m.youtube.com youtu.be youtube"],
  ["Instagram", "l.instagram.com www.instagram.com ig instagram"],
  ["ChatGPT", "chatgpt.com chat.openai.com chatgpt"],
  ["Gemini", "gemini.google.com gemini"],
  ["Perplexity", "www.perplexity.ai perplexity perplexity.ai"],
  ["Copilot", "copilot.microsoft.com copilot.com copilot"],
  ["Claude", "claude.ai claude"],
])("%s is one source, whatever its address: %s", (name, addresses) => {
  const list = addresses.split(" ")
  expect(list.map(visitSource)).toEqual(list.map(() => name))
})

test.each([
  ["www.nha-dep.vn", "nha-dep.vn"],
  ["m.nha-dep.vn", "nha-dep.vn"],
  ["Fanpage", "fanpage"],
  ["m.me", "m.me"],
  ["mail.google.com", "mail.google.com"],
  ["facebook.com.evil.example", "facebook.com.evil.example"],
  ["notfacebook.com", "notfacebook.com"],
  ["constructor", "constructor"],
])("another source %s is shown as %s", (address, name) => {
  expect(visitSource(address)).toBe(name)
})
