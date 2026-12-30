import { IconTruckDelivery } from "@tabler/icons-react"
import { Button } from "@workspace/ui/components/button"
import { Cutout } from "@workspace/ui/components/cutout"
import {
  Feature,
  FeatureAmount,
  FeatureCaption,
  FeatureFigure,
  FeatureLink,
  FeatureMedia,
  FeatureNumber,
  FeaturePanel,
  FeatureRow,
  FeatureText,
  FeatureTitle,
  FeatureUnit,
} from "@workspace/ui/components/feature"
import { Photo } from "@workspace/ui/components/photo"

import { Block } from "./block"
import roomChair from "./img/ghe-trong-phong.webp"
import squareChair from "./img/ghe-vuong.webp"

const long = "Phòng sinh hoạt chung liền bếp và bàn ăn cho gia đình sáu người"

export function Features() {
  return (
    <Block id="khoi" title="Khối nổi bật">
      <h3 className="text-title text-balance">Ảnh và món</h3>
      <FeatureRow>
        {["Phòng khách", long].map((name) => (
          <Feature key={name} className="h-80">
            <FeatureMedia>
              <Photo
                src={roomChair}
                alt="Ghế bành da nâu cam trong phòng khách"
                width={640}
                height={640}
              />
            </FeatureMedia>
            <FeatureCaption>
              <FeatureTitle level={3}>
                <FeatureLink href="#khoi">{name}</FeatureLink>
              </FeatureTitle>
            </FeatureCaption>
          </Feature>
        ))}
        <Feature tone="blush" className="h-80">
          <FeatureMedia>
            <Cutout
              src={squareChair}
              alt="Ghế xoay da, chân xoay"
              width={640}
              height={640}
              frame={{ x: 188, y: 100, width: 623, height: 800 }}
            />
          </FeatureMedia>
          <FeatureCaption>
            <FeatureTitle level={3}>
              <FeatureLink href="#khoi">Ghế xoay Hạt Dẻ</FeatureLink>
            </FeatureTitle>
          </FeatureCaption>
        </Feature>
      </FeatureRow>
      <h3 className="text-title text-balance">Con số và lời hứa</h3>
      <div className="grid gap-gap md:grid-cols-3">
        <Feature tone="leaf">
          <FeatureCaption>
            <FeatureTitle level={3}>Khung và phần gỗ</FeatureTitle>
            <FeatureNumber>24 tháng</FeatureNumber>
          </FeatureCaption>
        </Feature>
        <Feature>
          <FeatureCaption>
            <FeatureTitle level={3}>Nơi khác</FeatureTitle>
            <FeatureNumber>5 đến 8 ngày</FeatureNumber>
            <FeatureText tone="default">Báo phí trước khi giao.</FeatureText>
          </FeatureCaption>
        </Feature>
        <Feature surface="plain" tone="sky">
          <FeatureFigure shape="cookie4">
            <IconTruckDelivery aria-hidden="true" />
          </FeatureFigure>
          <FeatureCaption>
            <FeatureTitle level={3}>Giao trong 2 đến 4 ngày</FeatureTitle>
            <FeatureText>Miễn phí giao và lắp ở nội thành.</FeatureText>
          </FeatureCaption>
        </Feature>
      </div>
      <div className="grid items-center gap-gap md:grid-cols-3">
        <Feature tone="sky">
          <FeatureCaption>
            <FeatureTitle size="title">Nội thành</FeatureTitle>
            <FeatureNumber size="display">
              {"2 đến 4 "}
              <FeatureUnit>ngày làm việc</FeatureUnit>
            </FeatureNumber>
            <div className="mt-3">
              <Button variant="white">Chỉ đường</Button>
            </div>
          </FeatureCaption>
        </Feature>
        <Feature tone="butter">
          <FeatureCaption>
            <FeatureFigure shape="flower" variant="strong" className="size-32">
              <FeatureAmount size="display" unit="ngày">
                7
              </FeatureAmount>
            </FeatureFigure>
          </FeatureCaption>
        </Feature>
        <FeatureFigure shape="sunny" variant="stamp" className="size-36">
          {"Đang mở\nđến 20:30"}
        </FeatureFigure>
      </div>
      <Feature surface="split" tone="blush">
        <FeatureMedia className="h-80">
          <Cutout
            src={squareChair}
            alt="Ghế xoay da, chân xoay"
            width={640}
            height={640}
            frame={{ x: 188, y: 100, width: 623, height: 800 }}
          />
        </FeatureMedia>
        <FeaturePanel>
          <FeatureTitle size="title">Ghế xoay Hạt Dẻ</FeatureTitle>
          <FeatureText>Khung trắng giữ chữ và nút bên cạnh ảnh.</FeatureText>
        </FeaturePanel>
      </Feature>
    </Block>
  )
}
