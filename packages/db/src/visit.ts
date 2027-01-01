export const visitKinds = ["view", "quick", "zalo"] as const
export type VisitKind = (typeof visitKinds)[number]

export const visitDevices = ["phone", "tablet", "desktop"] as const
export type VisitDevice = (typeof visitDevices)[number]

export const visitRanges = ["today", "week", "month", "year"] as const
export type VisitRange = (typeof visitRanges)[number]

export type PageKind = "product" | "category" | "room" | "post"
