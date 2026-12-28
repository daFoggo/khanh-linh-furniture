import { randomUUID } from "node:crypto"

import { createDb } from "@workspace/db/client"
import { createFaq, listFaqs, saveFaq } from "@workspace/db/faqs"

import { appUrl } from "./database"

const db = createDb(appUrl)

export async function newFaq(answer = "Three days.") {
  const question = `How long, ${randomUUID().slice(0, 8)}?`
  await createFaq(db, { question, answer }, null)
  return question
}

export async function answerFaq(question: string, answer: string) {
  const found = (await listFaqs(db)).find((faq) => faq.question === question)
  if (!found) throw new Error(`no question "${question}"`)
  await saveFaq(db, found, { question, answer }, null)
}
