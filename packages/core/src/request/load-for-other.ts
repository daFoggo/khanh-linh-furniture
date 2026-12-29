let isLoading = false

export const isLoadingForOther = () => isLoading

export function loadForOther() {
  isLoading = true
  location.reload()
}
