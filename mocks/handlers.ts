import { http, HttpResponse } from 'msw'

// The default answers of the fake API, shaped like the real Express API. A test that needs
// another answer replaces one with server.use(...) for that test only. "*/health" matches the
// path on any origin. The app calls the API directly, so the paths have no /api in front, unlike
// the browser in medical-web
export const handlers = [
  http.get('*/health', () =>
    HttpResponse.json({
      status: 'ok',
      database: 'up',
      uptime: 120,
      timestamp: '2026-11-18T10:00:00.000Z',
    }),
  ),
]
