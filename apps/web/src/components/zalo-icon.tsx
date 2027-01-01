// why: public/zalo.svg is the icon of Zalo's own chat widget with an id added, https://page.widget.zalo.me/static/images/2.0/Logo.svg
export const ZaloIcon = () => (
  <svg
    viewBox="0 0 50 50"
    aria-hidden="true"
    data-icon="inline-start"
    className="size-7"
  >
    <use href="/zalo.svg#icon" />
  </svg>
)
