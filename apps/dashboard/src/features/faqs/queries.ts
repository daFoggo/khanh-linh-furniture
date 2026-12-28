import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { Faq } from "@workspace/db/content"

import { readAgain } from "@/lib/read-again"
import {
  createFaq,
  getFaqHistory,
  getFaqs,
  getOldFaq,
  moveFaq,
  restoreFaq,
  setFaqHidden,
  updateFaq,
} from "./functions"
import type {
  FaqChange,
  FaqHidden,
  FaqMove,
  FaqRestore,
  FaqVersion,
} from "./schemas"

export const faqsQuery = queryOptions({
  queryKey: ["faqs"],
  queryFn: () => getFaqs(),
})

export const faqHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["faqs", id, "history"],
    queryFn: () => getFaqHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldFaqQuery = ({ id, version }: FaqVersion) =>
  queryOptions({
    queryKey: ["faqs", id, "history", version],
    queryFn: () => getOldFaq({ data: { id, version } }),
  })

export const createFaqMutation = mutationOptions({
  mutationFn: (data: Faq) => createFaq({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateFaqMutation = mutationOptions({
  mutationFn: (data: FaqChange) => updateFaq({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hideFaqMutation = mutationOptions({
  mutationFn: (data: FaqHidden) => setFaqHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restoreFaqMutation = mutationOptions({
  mutationFn: (data: FaqRestore) => restoreFaq({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const moveFaqMutation = mutationOptions({
  mutationFn: (data: FaqMove) => moveFaq({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
