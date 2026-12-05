// src/modules/search.js
// 로컬에서 bookshelves-server를 띄워 볼 때는 VITE_SERVER=http://127.0.0.1:3123 처럼 지정한다.
const SERVER =
  (import.meta.env && import.meta.env.VITE_SERVER) || 'https://bookshelves-server.onrender.com'

/**
 * 카카오 책 검색(서버 프록시 경유).
 * apiKey는 브라우저에 저장된 카카오 REST API 키이며, 없으면 서버 환경변수 키를 쓴다.
 * 실패하면 Error를 던진다(메시지는 서버가 준 이유를 그대로 보여주기 위함).
 */
export async function searchBooks(query, apiKey) {
  if (!query.trim()) return []
  const key = (apiKey || '').trim()
  const url = `${SERVER}/api/search?q=${encodeURIComponent(query)}` +
    (key ? `&k=${encodeURIComponent(key)}` : '')

  let res
  try {
    res = await fetch(url, key ? { headers: { 'X-Kakao-Key': key } } : undefined)
  } catch {
    throw new Error('검색 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.')
  }

  if (!res.ok) {
    let message = `검색 서버 오류 (${res.status})`
    try {
      const data = await res.json()
      if (data && data.error) message = data.error
    } catch { /* 본문이 JSON이 아니면 기본 메시지 유지 */ }
    throw new Error(message)
  }

  const data = await res.json()
  return Array.isArray(data) ? data : []
}

/**
 * 표지 이미지를 서버 프록시 경로로 바꾼다.
 * 카카오 CDN은 CORS 헤더를 주지 않아서, 카드 PNG로 내보낼 때(html-to-image)
 * crossorigin 이미지가 캔버스를 오염시키거나 아예 로드되지 않는다.
 */
export function proxiedCover(url) {
  if (!url) return ''
  if (!/^https?:/i.test(url)) return url
  return `${SERVER}/api/img?url=${encodeURIComponent(url)}`
}
