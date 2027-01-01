const samplePhone = "0900000000"
const sampleAddresses = new Set([
  "45 Xuân Thủy, Cầu Giấy",
  "123 Nguyễn Văn Linh, Quận 7",
])

export function isSampleValue(text: string) {
  const value = text.replaceAll(/\s+/g, " ").trim()
  return (
    value.replaceAll(/[ .]/g, "") === samplePhone ||
    value.endsWith(".example") ||
    value.startsWith("Bản mẫu") ||
    sampleAddresses.has(value)
  )
}
