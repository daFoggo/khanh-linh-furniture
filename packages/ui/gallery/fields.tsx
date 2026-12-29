import { IconEye, IconSearch } from "@tabler/icons-react"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"

import { Block } from "./block"

const roles = [
  { value: "staff", label: "Nhân viên" },
  { value: "owner", label: "Chủ shop" },
]

const answer =
  "Trong nội thành: 2 đến 4 ngày.\nTỉnh khác: 5 đến 9 ngày.\nShop gọi trước khi giao."

function Kinds({
  id,
  isWrong = false,
  disabled = false,
}: {
  id: string
  isWrong?: boolean
  disabled?: boolean
}) {
  const state = { disabled, "aria-invalid": isWrong }
  return (
    <div data-testid={id} className="w-full max-w-sm">
      <FieldGroup>
        <Field data-invalid={isWrong}>
          <FieldLabel htmlFor={`${id}-ten`}>Tên</FieldLabel>
          <Input id={`${id}-ten`} defaultValue="Lan" {...state} />
          {isWrong && <FieldError>Chưa có tên.</FieldError>}
          <FieldDescription>Khách không thấy tên này.</FieldDescription>
        </Field>
        <Field data-invalid={isWrong}>
          <FieldLabel htmlFor={`${id}-khoa`}>Mã khóa</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id={`${id}-khoa`}
              type="password"
              defaultValue="12345678"
              {...state}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label="Xem mã khóa"
                disabled={disabled}
              >
                <IconEye aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Field data-invalid={isWrong}>
          <FieldLabel htmlFor={`${id}-vai`}>Vai trò</FieldLabel>
          <Select items={roles} defaultValue="staff">
            <SelectTrigger id={`${id}-vai`} {...state}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {roles.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={isWrong}>
          <FieldLabel htmlFor={`${id}-loi`}>Lời đáp</FieldLabel>
          <Textarea id={`${id}-loi`} defaultValue={answer} {...state} />
        </Field>
      </FieldGroup>
    </div>
  )
}

export function Fields() {
  return (
    <Block id="o-nhap" title="Ô nhập">
      <div className="flex flex-wrap gap-10">
        <Kinds id="o-thuong" />
        <Kinds id="o-sai" isWrong />
        <Kinds id="o-tat" disabled />
      </div>
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Tìm" placeholder="Tìm món" />
      </InputGroup>
    </Block>
  )
}
