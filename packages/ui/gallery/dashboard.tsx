import {
  AlertDescription,
  AlertRegion,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { PlainText } from "@workspace/ui/components/plain-text"
import { SkeletonText } from "@workspace/ui/components/skeleton"

import { Block } from "./block"

export function Dashboard() {
  return (
    <Block id="dashboard" title="Dashboard">
      <div className="flex max-w-xl flex-col gap-4">
        <PlainText weight="medium">Bao lâu thì nhận được hàng?</PlainText>
        <PlainText>
          {"Trong nội thành: 2 đến 4 ngày.\nTỉnh khác: 5 đến 9 ngày."}
        </PlainText>
        <SkeletonText label="Đang đọc câu trả lời" />
        <AlertRegion label="Bản mới">
          <AlertTitle>Bản mới</AlertTitle>
          <AlertDescription>
            Lưu lại thì chữ của bạn thay bản này.
          </AlertDescription>
        </AlertRegion>
      </div>
    </Block>
  )
}
