import { toast } from "@workspace/ui/components/toast"

export function finish(title: string, onClose: () => void) {
  toast.add({ type: "success", title })
  onClose()
}
