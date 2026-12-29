import { errorPage as renderErrorPage } from "@workspace/core/errors/error-page"

import { m } from "@/paraglide/messages"

export const errorPage = (failure: { status: number; requestId?: string }) =>
  renderErrorPage({
    ...failure,
    homeHref: import.meta.env.BASE_URL,
    texts: {
      title: m.error_title(),
      text: m.error_text(),
      badUrlTitle: m.error_bad_url_title(),
      badUrlText: m.error_bad_url_text(),
      notFoundTitle: m.error_not_found_title(),
      notFoundText: m.error_not_found(),
      reference: m.error_reference(),
      retry: m.error_retry(),
      home: m.error_home(),
    },
  })
