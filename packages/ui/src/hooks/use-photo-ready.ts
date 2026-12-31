import * as React from "react"
import { photoReady, type Source } from "@workspace/ui/lib/photo-ready"

/* Gives `value` once its photo can be drawn, and the value before it until then, so that no photo blinks. An answer that comes late changes nothing. */
export function usePhotoReady<Value extends string | number | undefined>(
  value: Value,
  { src, srcSet, sizes }: Partial<Source>
) {
  const [shown, setShown] = React.useState(value)
  React.useEffect(() => {
    let isCurrent = true
    const show = () => {
      if (isCurrent) setShown(value)
    }
    if (src) void photoReady({ src, srcSet, sizes }).then(show)
    else show()
    return () => {
      isCurrent = false
    }
  }, [value, src, srcSet, sizes])
  return shown
}
