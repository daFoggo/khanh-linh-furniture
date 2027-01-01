import { IconHistory } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { settingSchemas } from "@workspace/db/settings"
import type { AdminSettings } from "@workspace/db/settings-reader"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { toast } from "@workspace/ui/components/toast"
import { useId, useState } from "react"
import type { SubmitEvent } from "react"

import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import { m } from "@/paraglide/messages"
import {
  settingsQuery,
  updateLegalMutation,
  updatePolicyMutation,
  updateSellerMutation,
} from "../queries"
import { SettingError } from "./setting-error"
import { SettingSummary } from "./setting-summary"

const parseHolidays = (raw: string) => [
  ...new Set(
    raw
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  ),
]

const parseInteger = (raw: string) => {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return -1
  return Number(trimmed)
}

type PolicyErrors = Partial<
  Record<
    | "depositPercent"
    | "freeShippingFrom"
    | "shippingFee"
    | "cityDays"
    | "farDays"
    | "cutoffHour"
    | "holidays"
    | "frameWarrantyMonths"
    | "otherWarrantyMonths"
    | "returnDays"
    | "opensAt"
    | "closesAt",
    string
  >
>

function CardHeading({
  title,
  lead,
  onHistory,
}: {
  title: string
  lead: string
  onHistory: () => void
}) {
  const hydrated = useHydrated()
  return (
    <CardHeader>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{lead}</CardDescription>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!hydrated}
          onClick={onHistory}
        >
          <IconHistory aria-hidden="true" data-icon="inline-start" />
          {m.history()}
        </Button>
      </div>
    </CardHeader>
  )
}

export function PolicySettingsCard({
  entry,
  onHistory,
}: {
  entry: AdminSettings["policy"]
  onHistory: () => void
}) {
  const hydrated = useHydrated()
  const update = useMutation(updatePolicyMutation)
  const { refetch } = useSuspenseQuery(settingsQuery)
  const idPrefix = useId()
  const [currentVersion, setCurrentVersion] = useState(entry.version)
  const [newerEntry, setNewerEntry] = useState<AdminSettings["policy"]>()
  const [isUnread, setIsUnread] = useState(false)

  const [depositPercent, setDepositPercent] = useState(
    String(entry.value.depositPercent)
  )
  const [freeShippingFrom, setFreeShippingFrom] = useState(
    String(entry.value.freeShippingFrom)
  )
  const [shippingFee, setShippingFee] = useState(
    String(entry.value.shippingFee)
  )
  const [cityFrom, setCityFrom] = useState(String(entry.value.cityDays[0]))
  const [cityTo, setCityTo] = useState(String(entry.value.cityDays[1]))
  const [farFrom, setFarFrom] = useState(String(entry.value.farDays[0]))
  const [farTo, setFarTo] = useState(String(entry.value.farDays[1]))
  const [cutoffHour, setCutoffHour] = useState(String(entry.value.cutoffHour))
  const [holidays, setHolidays] = useState(entry.value.holidays.join("\n"))
  const [frameWarrantyMonths, setFrameWarrantyMonths] = useState(
    String(entry.value.frameWarrantyMonths)
  )
  const [otherWarrantyMonths, setOtherWarrantyMonths] = useState(
    String(entry.value.otherWarrantyMonths)
  )
  const [returnDays, setReturnDays] = useState(String(entry.value.returnDays))
  const [opensAt, setOpensAt] = useState(entry.value.opensAt)
  const [closesAt, setClosesAt] = useState(entry.value.closesAt)
  const [errors, setErrors] = useState<PolicyErrors>({})

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.settings?.policy
    if (!newer || newer.version === currentVersion) {
      setIsUnread(true)
      return
    }
    setIsUnread(false)
    update.reset()
    setCurrentVersion(newer.version)
    setNewerEntry(newer)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    update.reset()
    const parsed = settingSchemas.policy.safeParse({
      depositPercent: parseInteger(depositPercent),
      freeShippingFrom: parseInteger(freeShippingFrom),
      shippingFee: parseInteger(shippingFee),
      cityDays: [parseInteger(cityFrom), parseInteger(cityTo)],
      farDays: [parseInteger(farFrom), parseInteger(farTo)],
      cutoffHour: parseInteger(cutoffHour),
      holidays: parseHolidays(holidays),
      frameWarrantyMonths: parseInteger(frameWarrantyMonths),
      otherWarrantyMonths: parseInteger(otherWarrantyMonths),
      returnDays: parseInteger(returnDays),
      opensAt: opensAt.trim(),
      closesAt: closesAt.trim(),
    })
    if (!parsed.success) {
      const next: PolicyErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "depositPercent" && !next.depositPercent) {
          next.depositPercent = m.form_invalid()
        } else if (key === "freeShippingFrom" && !next.freeShippingFrom) {
          next.freeShippingFrom = m.form_invalid()
        } else if (key === "shippingFee" && !next.shippingFee) {
          next.shippingFee = m.form_invalid()
        } else if (key === "cityDays" && !next.cityDays) {
          next.cityDays =
            issue.code === "custom" &&
            issue.params?.code === "days-out-of-order"
              ? m.form_days_out_of_order()
              : m.form_invalid()
        } else if (key === "farDays" && !next.farDays) {
          next.farDays =
            issue.code === "custom" &&
            issue.params?.code === "days-out-of-order"
              ? m.form_days_out_of_order()
              : m.form_invalid()
        } else if (key === "cutoffHour" && !next.cutoffHour) {
          next.cutoffHour = m.form_invalid()
        } else if (key === "holidays" && !next.holidays) {
          next.holidays = m.form_invalid_holiday()
        } else if (key === "frameWarrantyMonths" && !next.frameWarrantyMonths) {
          next.frameWarrantyMonths = m.form_invalid()
        } else if (key === "otherWarrantyMonths" && !next.otherWarrantyMonths) {
          next.otherWarrantyMonths = m.form_invalid()
        } else if (key === "returnDays" && !next.returnDays) {
          next.returnDays = m.form_invalid()
        } else if (key === "opensAt" && !next.opensAt) {
          next.opensAt = m.form_invalid()
        } else if (key === "closesAt" && !next.closesAt) {
          next.closesAt =
            issue.code === "custom" &&
            issue.params?.code === "hours-out-of-order"
              ? m.form_hours_out_of_order()
              : m.form_invalid()
        }
      }
      setErrors(next)
      return
    }
    setErrors({})
    update.mutate(
      { version: currentVersion, value: parsed.data },
      {
        onSuccess: () => {
          setCurrentVersion((version) => version + 1)
          setNewerEntry(undefined)
          setIsUnread(false)
          toast.add({ type: "success", title: m.save_done() })
        },
      }
    )
  }

  return (
    <Card>
      <CardHeading
        title={m.settings_policy_title()}
        lead={m.settings_policy_lead()}
        onHistory={onHistory}
      />
      <CardContent>
        <Form
          aria-label={m.settings_policy_title()}
          onSubmit={handleSubmit}
          noValidate
        >
          <FieldGroup>
            {newerEntry && (
              <NewerVersion key={newerEntry.version}>
                <SettingSummary settingKey="policy" value={newerEntry.value} />
              </NewerVersion>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field data-invalid={Boolean(errors.depositPercent) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-deposit`}>
                  {m.settings_deposit_percent()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-deposit`}
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={depositPercent}
                  aria-invalid={Boolean(errors.depositPercent) || undefined}
                  onChange={(event) => {
                    setDepositPercent(event.target.value)
                  }}
                />
                {errors.depositPercent && (
                  <FieldError>{errors.depositPercent}</FieldError>
                )}
              </Field>
              <Field
                data-invalid={Boolean(errors.freeShippingFrom) || undefined}
              >
                <FieldLabel htmlFor={`${idPrefix}-free`}>
                  {m.settings_free_shipping_from()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-free`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={freeShippingFrom}
                  aria-invalid={Boolean(errors.freeShippingFrom) || undefined}
                  onChange={(event) => {
                    setFreeShippingFrom(event.target.value)
                  }}
                />
                {errors.freeShippingFrom && (
                  <FieldError>{errors.freeShippingFrom}</FieldError>
                )}
              </Field>
              <Field data-invalid={Boolean(errors.shippingFee) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-fee`}>
                  {m.settings_shipping_fee()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-fee`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={shippingFee}
                  aria-invalid={Boolean(errors.shippingFee) || undefined}
                  onChange={(event) => {
                    setShippingFee(event.target.value)
                  }}
                />
                {errors.shippingFee && (
                  <FieldError>{errors.shippingFee}</FieldError>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-3">
                  <Field data-invalid={Boolean(errors.cityDays) || undefined}>
                    <FieldLabel htmlFor={`${idPrefix}-city-from`}>
                      {m.settings_city_from()}
                    </FieldLabel>
                    <Input
                      id={`${idPrefix}-city-from`}
                      type="number"
                      min={0}
                      max={365}
                      inputMode="numeric"
                      value={cityFrom}
                      aria-invalid={Boolean(errors.cityDays) || undefined}
                      onChange={(event) => {
                        setCityFrom(event.target.value)
                      }}
                    />
                  </Field>
                  <Field data-invalid={Boolean(errors.cityDays) || undefined}>
                    <FieldLabel htmlFor={`${idPrefix}-city-to`}>
                      {m.settings_city_to()}
                    </FieldLabel>
                    <Input
                      id={`${idPrefix}-city-to`}
                      type="number"
                      min={0}
                      max={365}
                      inputMode="numeric"
                      value={cityTo}
                      aria-invalid={Boolean(errors.cityDays) || undefined}
                      onChange={(event) => {
                        setCityTo(event.target.value)
                      }}
                    />
                  </Field>
                </div>
                {errors.cityDays && <FieldError>{errors.cityDays}</FieldError>}
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-3">
                  <Field data-invalid={Boolean(errors.farDays) || undefined}>
                    <FieldLabel htmlFor={`${idPrefix}-far-from`}>
                      {m.settings_far_from()}
                    </FieldLabel>
                    <Input
                      id={`${idPrefix}-far-from`}
                      type="number"
                      min={0}
                      max={365}
                      inputMode="numeric"
                      value={farFrom}
                      aria-invalid={Boolean(errors.farDays) || undefined}
                      onChange={(event) => {
                        setFarFrom(event.target.value)
                      }}
                    />
                  </Field>
                  <Field data-invalid={Boolean(errors.farDays) || undefined}>
                    <FieldLabel htmlFor={`${idPrefix}-far-to`}>
                      {m.settings_far_to()}
                    </FieldLabel>
                    <Input
                      id={`${idPrefix}-far-to`}
                      type="number"
                      min={0}
                      max={365}
                      inputMode="numeric"
                      value={farTo}
                      aria-invalid={Boolean(errors.farDays) || undefined}
                      onChange={(event) => {
                        setFarTo(event.target.value)
                      }}
                    />
                  </Field>
                </div>
                {errors.farDays && <FieldError>{errors.farDays}</FieldError>}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Field data-invalid={Boolean(errors.cutoffHour) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-cutoff`}>
                  {m.settings_cutoff_hour()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-cutoff`}
                  type="number"
                  min={0}
                  max={23}
                  inputMode="numeric"
                  value={cutoffHour}
                  aria-invalid={Boolean(errors.cutoffHour) || undefined}
                  onChange={(event) => {
                    setCutoffHour(event.target.value)
                  }}
                />
                {errors.cutoffHour && (
                  <FieldError>{errors.cutoffHour}</FieldError>
                )}
              </Field>
              <Field
                data-invalid={Boolean(errors.frameWarrantyMonths) || undefined}
              >
                <FieldLabel htmlFor={`${idPrefix}-frame`}>
                  {m.settings_frame_warranty()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-frame`}
                  type="number"
                  min={0}
                  max={365}
                  inputMode="numeric"
                  value={frameWarrantyMonths}
                  aria-invalid={
                    Boolean(errors.frameWarrantyMonths) || undefined
                  }
                  onChange={(event) => {
                    setFrameWarrantyMonths(event.target.value)
                  }}
                />
                {errors.frameWarrantyMonths && (
                  <FieldError>{errors.frameWarrantyMonths}</FieldError>
                )}
              </Field>
              <Field
                data-invalid={Boolean(errors.otherWarrantyMonths) || undefined}
              >
                <FieldLabel htmlFor={`${idPrefix}-other`}>
                  {m.settings_other_warranty()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-other`}
                  type="number"
                  min={0}
                  max={365}
                  inputMode="numeric"
                  value={otherWarrantyMonths}
                  aria-invalid={
                    Boolean(errors.otherWarrantyMonths) || undefined
                  }
                  onChange={(event) => {
                    setOtherWarrantyMonths(event.target.value)
                  }}
                />
                {errors.otherWarrantyMonths && (
                  <FieldError>{errors.otherWarrantyMonths}</FieldError>
                )}
              </Field>
              <Field data-invalid={Boolean(errors.returnDays) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-return`}>
                  {m.settings_return_days()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-return`}
                  type="number"
                  min={0}
                  max={365}
                  inputMode="numeric"
                  value={returnDays}
                  aria-invalid={Boolean(errors.returnDays) || undefined}
                  onChange={(event) => {
                    setReturnDays(event.target.value)
                  }}
                />
                <FieldDescription>
                  {m.settings_return_days_hint()}
                </FieldDescription>
                {errors.returnDays && (
                  <FieldError>{errors.returnDays}</FieldError>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.opensAt) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-opens`}>
                  {m.settings_opens_at()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-opens`}
                  value={opensAt}
                  aria-invalid={Boolean(errors.opensAt) || undefined}
                  onChange={(event) => {
                    setOpensAt(event.target.value)
                  }}
                  autoComplete="off"
                />
                {errors.opensAt && <FieldError>{errors.opensAt}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.closesAt) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-closes`}>
                  {m.settings_closes_at()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-closes`}
                  value={closesAt}
                  aria-invalid={Boolean(errors.closesAt) || undefined}
                  onChange={(event) => {
                    setClosesAt(event.target.value)
                  }}
                  autoComplete="off"
                />
                {errors.closesAt && <FieldError>{errors.closesAt}</FieldError>}
              </Field>
            </div>
            <Field data-invalid={Boolean(errors.holidays) || undefined}>
              <FieldLabel htmlFor={`${idPrefix}-holidays`}>
                {m.settings_holidays()}
              </FieldLabel>
              <Textarea
                id={`${idPrefix}-holidays`}
                rows={3}
                value={holidays}
                aria-invalid={Boolean(errors.holidays) || undefined}
                onChange={(event) => {
                  setHolidays(event.target.value)
                }}
              />
              <FieldDescription>{m.settings_holidays_hint()}</FieldDescription>
              {errors.holidays && <FieldError>{errors.holidays}</FieldError>}
            </Field>
            {update.isError &&
              (isStale(update.error) ? (
                <StaleNotice
                  isUnread={isUnread}
                  onShow={() => {
                    void showNewer()
                  }}
                />
              ) : (
                <SettingError error={update.error} />
              ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={!hydrated || update.isPending}>
                {m.settings_policy_save()}
              </Button>
            </div>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  )
}

type SellerErrors = Partial<
  Record<"name" | "address" | "taxCode" | "phone" | "email" | "zalo", string>
>

export function SellerSettingsCard({
  entry,
  onHistory,
}: {
  entry: AdminSettings["seller"]
  onHistory: () => void
}) {
  const hydrated = useHydrated()
  const update = useMutation(updateSellerMutation)
  const { refetch } = useSuspenseQuery(settingsQuery)
  const idPrefix = useId()
  const [currentVersion, setCurrentVersion] = useState(entry.version)
  const [newerEntry, setNewerEntry] = useState<AdminSettings["seller"]>()
  const [isUnread, setIsUnread] = useState(false)

  const [name, setName] = useState(entry.value.name)
  const [address, setAddress] = useState(entry.value.address)
  const [taxCode, setTaxCode] = useState(entry.value.taxCode)
  const [phone, setPhone] = useState(entry.value.phone)
  const [email, setEmail] = useState(entry.value.email)
  const [zalo, setZalo] = useState(entry.value.zalo)
  const [errors, setErrors] = useState<SellerErrors>({})

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.settings?.seller
    if (!newer || newer.version === currentVersion) {
      setIsUnread(true)
      return
    }
    setIsUnread(false)
    update.reset()
    setCurrentVersion(newer.version)
    setNewerEntry(newer)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    update.reset()
    const parsed = settingSchemas.seller.safeParse({
      name: name.trim(),
      address: address.trim(),
      taxCode: taxCode.trim(),
      phone: phone.trim(),
      email: email.trim(),
      zalo: zalo.trim(),
    })
    if (!parsed.success) {
      const next: SellerErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "name" && !next.name) next.name = m.form_required()
        else if (key === "address" && !next.address) {
          next.address = m.form_invalid()
        } else if (key === "taxCode" && !next.taxCode) {
          next.taxCode = m.form_invalid()
        } else if (key === "phone" && !next.phone) {
          next.phone = m.form_invalid()
        } else if (key === "email" && !next.email) {
          next.email = m.form_email()
        } else if (key === "zalo" && !next.zalo) next.zalo = m.form_invalid()
      }
      setErrors(next)
      return
    }
    setErrors({})
    update.mutate(
      { version: currentVersion, value: parsed.data },
      {
        onSuccess: () => {
          setCurrentVersion((version) => version + 1)
          setNewerEntry(undefined)
          setIsUnread(false)
          toast.add({ type: "success", title: m.save_done() })
        },
      }
    )
  }

  return (
    <Card>
      <CardHeading
        title={m.settings_seller_title()}
        lead={m.settings_seller_lead()}
        onHistory={onHistory}
      />
      <CardContent>
        <Form
          aria-label={m.settings_seller_title()}
          onSubmit={handleSubmit}
          noValidate
        >
          <FieldGroup>
            {newerEntry && (
              <NewerVersion key={newerEntry.version}>
                <SettingSummary settingKey="seller" value={newerEntry.value} />
              </NewerVersion>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.name) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-name`}>
                  {m.settings_seller_name()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-name`}
                  value={name}
                  aria-invalid={Boolean(errors.name) || undefined}
                  onChange={(event) => {
                    setName(event.target.value)
                  }}
                />
                {errors.name && <FieldError>{errors.name}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.taxCode) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-tax`}>
                  {m.settings_seller_tax_code()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-tax`}
                  value={taxCode}
                  aria-invalid={Boolean(errors.taxCode) || undefined}
                  onChange={(event) => {
                    setTaxCode(event.target.value)
                  }}
                />
                {errors.taxCode && <FieldError>{errors.taxCode}</FieldError>}
              </Field>
            </div>
            <Field data-invalid={Boolean(errors.address) || undefined}>
              <FieldLabel htmlFor={`${idPrefix}-address`}>
                {m.settings_seller_address()}
              </FieldLabel>
              <Input
                id={`${idPrefix}-address`}
                value={address}
                aria-invalid={Boolean(errors.address) || undefined}
                onChange={(event) => {
                  setAddress(event.target.value)
                }}
              />
              {errors.address && <FieldError>{errors.address}</FieldError>}
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field data-invalid={Boolean(errors.phone) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-phone`}>
                  {m.settings_seller_phone()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-phone`}
                  value={phone}
                  aria-invalid={Boolean(errors.phone) || undefined}
                  onChange={(event) => {
                    setPhone(event.target.value)
                  }}
                />
                {errors.phone && <FieldError>{errors.phone}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.email) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-email`}>
                  {m.settings_seller_email()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-email`}
                  type="email"
                  value={email}
                  aria-invalid={Boolean(errors.email) || undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                  }}
                />
                {errors.email && <FieldError>{errors.email}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(errors.zalo) || undefined}>
                <FieldLabel htmlFor={`${idPrefix}-zalo`}>
                  {m.settings_seller_zalo()}
                </FieldLabel>
                <Input
                  id={`${idPrefix}-zalo`}
                  value={zalo}
                  aria-invalid={Boolean(errors.zalo) || undefined}
                  onChange={(event) => {
                    setZalo(event.target.value)
                  }}
                />
                {errors.zalo && <FieldError>{errors.zalo}</FieldError>}
              </Field>
            </div>
            {update.isError &&
              (isStale(update.error) ? (
                <StaleNotice
                  isUnread={isUnread}
                  onShow={() => {
                    void showNewer()
                  }}
                />
              ) : (
                <SettingError error={update.error} />
              ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={!hydrated || update.isPending}>
                {m.settings_seller_save()}
              </Button>
            </div>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  )
}

type LegalErrors = Partial<Record<"privacy" | "complaints", string>>

export function LegalSettingsCard({
  entry,
  onHistory,
}: {
  entry: AdminSettings["legal"]
  onHistory: () => void
}) {
  const hydrated = useHydrated()
  const update = useMutation(updateLegalMutation)
  const { refetch } = useSuspenseQuery(settingsQuery)
  const idPrefix = useId()
  const [currentVersion, setCurrentVersion] = useState(entry.version)
  const [newerEntry, setNewerEntry] = useState<AdminSettings["legal"]>()
  const [isUnread, setIsUnread] = useState(false)

  const [privacy, setPrivacy] = useState(entry.value.privacy)
  const [complaints, setComplaints] = useState(entry.value.complaints)
  const [errors, setErrors] = useState<LegalErrors>({})

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.settings?.legal
    if (!newer || newer.version === currentVersion) {
      setIsUnread(true)
      return
    }
    setIsUnread(false)
    update.reset()
    setCurrentVersion(newer.version)
    setNewerEntry(newer)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    update.reset()
    const parsed = settingSchemas.legal.safeParse({
      privacy: privacy.trim(),
      complaints: complaints.trim(),
    })
    if (!parsed.success) {
      const next: LegalErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "privacy" && !next.privacy) next.privacy = m.form_required()
        else if (key === "complaints" && !next.complaints) {
          next.complaints = m.form_required()
        }
      }
      setErrors(next)
      return
    }
    setErrors({})
    update.mutate(
      { version: currentVersion, value: parsed.data },
      {
        onSuccess: () => {
          setCurrentVersion((version) => version + 1)
          setNewerEntry(undefined)
          setIsUnread(false)
          toast.add({ type: "success", title: m.save_done() })
        },
      }
    )
  }

  return (
    <Card>
      <CardHeading
        title={m.settings_legal_title()}
        lead={m.settings_legal_lead()}
        onHistory={onHistory}
      />
      <CardContent>
        <Form
          aria-label={m.settings_legal_title()}
          onSubmit={handleSubmit}
          noValidate
        >
          <FieldGroup>
            {newerEntry && (
              <NewerVersion key={newerEntry.version}>
                <SettingSummary settingKey="legal" value={newerEntry.value} />
              </NewerVersion>
            )}
            <Field data-invalid={Boolean(errors.privacy) || undefined}>
              <FieldLabel htmlFor={`${idPrefix}-privacy`}>
                {m.settings_legal_privacy()}
              </FieldLabel>
              <Textarea
                id={`${idPrefix}-privacy`}
                rows={4}
                value={privacy}
                aria-invalid={Boolean(errors.privacy) || undefined}
                onChange={(event) => {
                  setPrivacy(event.target.value)
                }}
              />
              {errors.privacy && <FieldError>{errors.privacy}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(errors.complaints) || undefined}>
              <FieldLabel htmlFor={`${idPrefix}-complaints`}>
                {m.settings_legal_complaints()}
              </FieldLabel>
              <Textarea
                id={`${idPrefix}-complaints`}
                rows={4}
                value={complaints}
                aria-invalid={Boolean(errors.complaints) || undefined}
                onChange={(event) => {
                  setComplaints(event.target.value)
                }}
              />
              {errors.complaints && (
                <FieldError>{errors.complaints}</FieldError>
              )}
            </Field>
            {update.isError &&
              (isStale(update.error) ? (
                <StaleNotice
                  isUnread={isUnread}
                  onShow={() => {
                    void showNewer()
                  }}
                />
              ) : (
                <SettingError error={update.error} />
              ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={!hydrated || update.isPending}>
                {m.settings_legal_save()}
              </Button>
            </div>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  )
}
