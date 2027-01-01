import { PlainText } from "@workspace/ui/components/plain-text"

import { m } from "@/paraglide/messages"
import type { SettingKey, Settings } from "../schemas"

const vnd = new Intl.NumberFormat("vi-VN")

export function SettingSummary({
  settingKey,
  value,
}: {
  settingKey: SettingKey
  value: Settings[SettingKey]
}) {
  if (settingKey === "policy" && "depositPercent" in value) {
    const lines = [
      `${m.settings_deposit_percent()}: ${value.depositPercent}%`,
      `${m.settings_free_shipping_from()}: ${vnd.format(value.freeShippingFrom)} đ`,
      `${m.settings_shipping_fee()}: ${vnd.format(value.shippingFee)} đ`,
      `${m.settings_city_range()}: ${value.cityDays[0]}–${value.cityDays[1]}`,
      `${m.settings_far_range()}: ${value.farDays[0]}–${value.farDays[1]}`,
      `${m.settings_cutoff_hour()}: ${value.cutoffHour}:00`,
      `${m.settings_holidays()}: ${value.holidays.join(", ") || "—"}`,
      `${m.settings_frame_warranty()}: ${value.frameWarrantyMonths}`,
      `${m.settings_other_warranty()}: ${value.otherWarrantyMonths}`,
      `${m.settings_return_days()}: ${value.returnDays}`,
      `${m.settings_hours_range()}: ${value.opensAt} – ${value.closesAt}`,
    ]
    return (
      <div className="flex flex-col gap-1">
        {lines.map((line) => (
          <PlainText key={line}>{line}</PlainText>
        ))}
      </div>
    )
  }

  if (settingKey === "seller" && "zalo" in value) {
    const lines = [
      `${m.settings_seller_name()}: ${value.name}`,
      `${m.settings_seller_address()}: ${value.address || "—"}`,
      `${m.settings_seller_tax_code()}: ${value.taxCode || "—"}`,
      `${m.settings_seller_phone()}: ${value.phone}`,
      `${m.settings_seller_email()}: ${value.email}`,
      `${m.settings_seller_zalo()}: ${value.zalo}`,
    ]
    return (
      <div className="flex flex-col gap-1">
        {lines.map((line) => (
          <PlainText key={line}>{line}</PlainText>
        ))}
      </div>
    )
  }

  if ("privacy" in value) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <PlainText weight="medium">{m.settings_legal_privacy()}</PlainText>
          <PlainText>{value.privacy}</PlainText>
        </div>
        <div className="flex flex-col gap-1">
          <PlainText weight="medium">{m.settings_legal_complaints()}</PlainText>
          <PlainText>{value.complaints}</PlainText>
        </div>
      </div>
    )
  }

  return null
}
