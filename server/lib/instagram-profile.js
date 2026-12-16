import { proxied } from './normalize.js'

const INSTAGRAM = 'https://www.instagram.com'
const HOSTS = new Set(['instagram.com', 'www.instagram.com', 'm.instagram.com'])
const RESERVED = new Set([
  'p',
  'reel',
  'reels',
  'tv',
  'stories',
  'explore',
  'accounts',
  'direct',
  'about',
  'api',
  'challenge',
  'oauth',
  'legal',
  'privacy',
  'web',
])
const MAX_HTML_BYTES = 2 * 1024 * 1024

export class InstagramProfileError extends Error {
  constructor(message, status = 502, code = 'PROFILE_UNAVAILABLE') {
    super(message)
    this.status = status
    this.code = code
  }
}

export function instagramUsername(input) {
  if (typeof input !== 'string' || input.length > 500) {
    throw new InstagramProfileError(
      'Enter an Instagram username or profile link.',
      400,
      'INVALID_PROFILE'
    )
  }
  let username = input.trim()
  if (/^(?:https?:\/\/|(?:www\.|m\.)?instagram\.com\/)/i.test(username)) {
    let url
    try {
      url = new URL(/^https?:\/\//i.test(username) ? username : `https://${username}`)
    } catch {}
    const parts = url?.pathname.split('/').filter(Boolean) ?? []
    if (
      !url ||
      !HOSTS.has(url.hostname.toLowerCase()) ||
      url.username ||
      url.password ||
      url.port ||
      parts.length !== 1 ||
      !['http:', 'https:'].includes(url.protocol)
    ) {
      throw new InstagramProfileError(
        'Use an Instagram profile link, such as instagram.com/page.soobin/.',
        400,
        'INVALID_PROFILE'
      )
    }
    username = parts[0]
  } else username = username.replace(/^@/, '')
  if (
    !/^[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/i.test(username) ||
    username.includes('..') ||
    RESERVED.has(username.toLowerCase())
  ) {
    throw new InstagramProfileError(
      'Enter a valid Instagram username or profile link, rather than a post link.',
      400,
      'INVALID_PROFILE'
    )
  }
  return username.toLowerCase()
}

function mediaUrl(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' &&
      /(^|\.)(cdninstagram\.com|fbcdn\.net|instagram\.com)$/.test(url.hostname)
      ? proxied(url.href, `${INSTAGRAM}/`)
      : null
  } catch {
    return null
  }
}

const count = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null)
const text = (value, max = 10000) => (typeof value === 'string' ? value.slice(0, max) : '')

function previewUrl(node) {
  const resources = Array.isArray(node.display_resources) ? node.display_resources : []
  const resource = resources.find((item) => item.config_width >= 640)
  return mediaUrl(resource?.src) ?? mediaUrl(node.display_url)
}

export function parseInstagramProfile(html, username) {
  const match = html.match(/"contextJSON":"((?:[^"\\]|\\.)*)"/)
  let context
  try {
    const root = JSON.parse(JSON.parse(`"${match?.[1]}"`))
    context = root.context
  } catch {}
  if (
    !context ||
    typeof context !== 'object' ||
    String(context.username).toLowerCase() !== username
  ) {
    throw new InstagramProfileError(
      'Instagram did not provide a public preview for this profile. It may require a login or be unavailable.'
    )
  }
  const entries = Array.isArray(context.graphql_media) ? context.graphql_media : []
  const owner = entries.find((entry) => entry?.shortcode_media?.owner)?.shortcode_media.owner
  if (context.is_private === true || owner?.is_private === true) {
    throw new InstagramProfileError(
      'This profile is private. Its posts are not available without permission.',
      403,
      'PRIVATE_PROFILE'
    )
  }
  const seen = new Set()
  const posts = []
  for (const entry of entries.slice(0, 24)) {
    const node = entry?.shortcode_media
    if (!node || !/^[A-Za-z0-9_-]{1,40}$/.test(node.shortcode) || seen.has(node.shortcode)) continue
    seen.add(node.shortcode)
    const children = Array.isArray(node.edge_sidecar_to_children?.edges)
      ? node.edge_sidecar_to_children.edges
          .slice(0, 20)
          .map((edge) => edge?.node)
          .filter(Boolean)
      : []
    const media = (children.length ? children : [node]).map((item, index) => ({
      id: String(item.id ?? index),
      type: item.is_video ? 'video' : 'image',
      src: item.is_video ? mediaUrl(item.video_url) : mediaUrl(item.display_url),
      thumbnail: previewUrl(item),
      width: count(item.dimensions?.width),
      height: count(item.dimensions?.height),
    }))
    posts.push({
      id: node.shortcode,
      url: `${INSTAGRAM}/${node.is_video ? 'reel' : 'p'}/${node.shortcode}/`,
      type: media.length > 1 ? 'carousel' : node.is_video ? 'video' : 'image',
      caption: text(node.edge_media_to_caption?.edges?.[0]?.node?.text),
      timestamp: count(node.taken_at_timestamp),
      thumbnail: previewUrl(node) ?? media[0]?.thumbnail ?? null,
      media,
    })
  }
  return {
    username,
    fullName: text(context.full_name, 200) || username,
    avatar: mediaUrl(context.profile_pic_url),
    verified: context.is_verified === true || context.verified === true,
    followerCount: count(context.followers_count),
    postCount: count(context.posts_count),
    biography: text(context.biography ?? owner?.biography, 2000),
    sourceUrl: `${INSTAGRAM}/${username}/`,
    posts,
    previewOnly: true,
  }
}

async function readInstagramProfile(input, { fetchImpl }) {
  const username = instagramUsername(input)
  const signal = AbortSignal.timeout(15000)
  let target = `${INSTAGRAM}/${username}/embed/`
  try {
    for (let hop = 0; hop < 4; hop++) {
      const response = await fetchImpl(target, {
        redirect: 'manual',
        signal,
        // This endpoint is deliberately anonymous: no session cookies or tokens.
        headers: {
          'user-agent': 'Mozilla/5.0',
          'x-ig-app-id': '936619743392459',
        },
      })
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        await response.body?.cancel()
        const next = location ? new URL(location, target) : null
        if (
          !next ||
          !HOSTS.has(next.hostname) ||
          next.protocol !== 'https:' ||
          next.port ||
          next.username ||
          next.password ||
          !/^\/[A-Za-z0-9_.]+\/embed\/?$/.test(next.pathname)
        ) {
          throw new InstagramProfileError(
            'Instagram requires a login or is not sharing this public profile preview.',
            502,
            'LOGIN_REQUIRED'
          )
        }
        target = next.href
        continue
      }
      if (response.status === 404) {
        await response.body?.cancel()
        throw new InstagramProfileError(
          'That Instagram profile could not be found. Check the username.',
          404,
          'PROFILE_NOT_FOUND'
        )
      }
      if (response.status === 429) {
        await response.body?.cancel()
        throw new InstagramProfileError(
          'Instagram is limiting profile requests. Wait a few minutes and try again.',
          429,
          'RATE_LIMITED'
        )
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel()
        throw new InstagramProfileError(
          'Instagram is not sharing this profile preview right now. Try again later.'
        )
      }
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let size = 0
      let html = ''
      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          size += value.byteLength
          if (size > MAX_HTML_BYTES) {
            await reader.cancel()
            throw new InstagramProfileError(
              'Instagram returned an unexpectedly large profile response.'
            )
          }
          html += decoder.decode(value, { stream: true })
        }
        html += decoder.decode()
      } finally {
        reader.releaseLock()
      }
      return parseInstagramProfile(html, username)
    }
    throw new InstagramProfileError(
      'Instagram redirected this profile too many times. Try again later.'
    )
  } catch (err) {
    if (err instanceof InstagramProfileError) throw err
    throw new InstagramProfileError(
      'Could not reach Instagram. It may be temporarily blocking profile previews. Try again later.'
    )
  }
}

// A short, bounded cache avoids duplicate upstream requests (including React's
// development remount). It is only an optimization; any Vercel instance can fetch
// the profile independently, without relying on another instance's state.
export function createInstagramProfileReader({ fetchImpl = fetch, now = Date.now } = {}) {
  const cache = new Map()
  const pending = new Map()
  return async (input) => {
    const username = instagramUsername(input)
    const cached = cache.get(username)
    if (cached && cached.expiresAt > now()) return cached.data
    if (pending.has(username)) return pending.get(username)
    if (pending.size >= 8) {
      throw new InstagramProfileError(
        'Several profiles are loading. Wait a moment and try again.',
        429,
        'VIEWER_BUSY'
      )
    }
    const request = readInstagramProfile(username, { fetchImpl })
      .then((data) => {
        cache.delete(username)
        if (cache.size >= 20) cache.delete(cache.keys().next().value)
        cache.set(username, { data, expiresAt: now() + 60_000 })
        return data
      })
      .finally(() => pending.delete(username))
    pending.set(username, request)
    return request
  }
}

export const getInstagramProfile = createInstagramProfileReader()
