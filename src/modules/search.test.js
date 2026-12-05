// src/modules/search.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { searchBooks, proxiedCover } from './search.js'

const SERVER = 'https://bookshelves-server.onrender.com'

describe('searchBooks', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    vi.stubGlobal('fetch', vi.fn())
  })

  it('calls correct endpoint and returns books', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { title: '채식주의자', author: '한강', cover: 'https://img.url', publisher: '창비', genre: '소설' }
      ]
    })

    const results = await searchBooks('채식주의자')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`${SERVER}/api/search`),
      undefined
    )
    expect(results).toHaveLength(1)
    expect(results[0].title).toBe('채식주의자')
  })

  it('sends the Kakao key both as header and query for older servers', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => [] })
    const key = 'a'.repeat(32)

    await searchBooks('한강', key)

    const [url, init] = fetch.mock.calls[0]
    expect(url).toContain(`${SERVER}/api/search?q=`)
    expect(url).toContain(`k=${key}`)
    expect(init.headers['X-Kakao-Key']).toBe(key)
  })

  it('throws with the server-provided reason on non-ok response', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'KAKAO key rejected (401)' })
    })

    await expect(searchBooks('test')).rejects.toThrow('KAKAO key rejected (401)')
  })

  it('throws a friendly message on network failure', async () => {
    fetch.mockRejectedValueOnce(new Error('network error'))
    await expect(searchBooks('test')).rejects.toThrow('검색 서버에 연결하지 못했습니다')
  })

  it('returns an empty array for an empty query without fetching', async () => {
    const results = await searchBooks('   ')
    expect(results).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('proxiedCover', () => {
  it('wraps remote covers in the image proxy', () => {
    expect(proxiedCover('https://t1.daumcdn.net/book/1?a=1')).toBe(
      `${SERVER}/api/img?url=${encodeURIComponent('https://t1.daumcdn.net/book/1?a=1')}`
    )
  })

  it('leaves data URLs and empty values alone', () => {
    expect(proxiedCover('data:image/png;base64,AAA')).toBe('data:image/png;base64,AAA')
    expect(proxiedCover('')).toBe('')
  })
})
