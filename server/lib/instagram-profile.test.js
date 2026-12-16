import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createInstagramProfileReader,
  instagramUsername,
  parseInstagramProfile,
} from './instagram-profile.js'

function embed(context) {
  return `<script>${JSON.stringify({ contextJSON: JSON.stringify({ context }) })}</script>`
}

const image = (id) => ({
  id,
  display_url: `https://scontent.cdninstagram.com/${id}.jpg`,
  dimensions: { width: 1080, height: 1350 },
})
const fixture = () => ({
  username: 'page.soobin',
  full_name: 'SOOBIN Of TXT',
  is_verified: true,
  profile_pic_url: 'https://scontent.cdninstagram.com/avatar.jpg',
  followers_count: 14000000,
  posts_count: 117,
  graphql_media: [
    {
      shortcode_media: {
        ...image('one'),
        shortcode: 'A_B-123',
        owner: { username: 'page.soobin', is_private: false },
        edge_media_to_caption: { edges: [{ node: { text: 'Hello <script>world</script> ✨' } }] },
        edge_sidecar_to_children: {
          edges: [{ node: image('two') }, { node: { ...image('three'), is_video: true } }],
        },
        taken_at_timestamp: 1700000000,
      },
    },
  ],
})

test('profile input accepts usernames and profile links, rejects other targets before fetching', async () => {
  for (const input of [
    'page.soobin',
    '@page.soobin',
    'https://www.instagram.com/page.soobin/',
    'instagram.com/page.soobin/?igsh=share',
    'https://m.instagram.com/PAGE.SOOBIN/',
  ]) {
    assert.equal(instagramUsername(input), 'page.soobin')
  }
  let requests = 0
  const read = createInstagramProfileReader({
    fetchImpl: () => {
      requests++
      throw new Error('must not fetch')
    },
  })
  for (const input of [
    '',
    null,
    [],
    'https://example.com/page.soobin/',
    'https://instagram.com.evil.test/page.soobin/',
    'https://www.instagram.com/p/abc/',
    'https://user:pass@instagram.com/page.soobin/',
    'https://instagram.com:444/page.soobin/',
    '../page.soobin',
    'a'.repeat(31),
    '@a..b',
    'accounts',
    'file:///etc/passwd',
  ]) {
    await assert.rejects(read(input), (error) => error.status === 400)
  }
  assert.equal(requests, 0)
})

test('public profile embed preserves carousels and captions, validates identity and media URLs', () => {
  const context = fixture()
  context.graphql_media.push(context.graphql_media[0])
  const result = parseInstagramProfile(embed(context), 'page.soobin')
  assert.equal(result.fullName, 'SOOBIN Of TXT')
  assert.equal(result.posts.length, 1, 'duplicate posts should not appear twice')
  assert.equal(result.posts[0].media.length, 2)
  assert.equal(result.posts[0].media[1].type, 'video')
  assert.equal(
    result.posts[0].media[1].src,
    null,
    'a video thumbnail must not become a playable video URL'
  )
  assert.equal(result.posts[0].caption, 'Hello <script>world</script> ✨')
  assert.match(result.posts[0].thumbnail, /^\/api\/media\?src=/)
  assert.equal(result.postCount, 117)
  assert.equal(result.previewOnly, true)
  assert.throws(() => parseInstagramProfile(embed(context), 'another.user'), /public preview/)
  assert.throws(
    () => parseInstagramProfile('<html>Login required</html>', 'page.soobin'),
    /public preview/
  )
  context.graphql_media[0].shortcode_media.owner.is_private = true
  assert.throws(
    () => parseInstagramProfile(embed(context), 'page.soobin'),
    (error) => error.code === 'PRIVATE_PROFILE'
  )
  context.graphql_media = [
    {
      shortcode_media: {
        ...image('unsafe'),
        shortcode: 'valid',
        display_url: 'http://127.0.0.1/private',
      },
    },
  ]
  assert.equal(parseInstagramProfile(embed(context), 'page.soobin').posts[0].thumbnail, null)
})

test('profile fetch is anonymous, bounded, deduplicated, and cached briefly', async () => {
  let calls = 0
  let clock = 0
  const read = createInstagramProfileReader({
    now: () => clock,
    fetchImpl: async (url, options) => {
      calls++
      assert.equal(url, 'https://www.instagram.com/page.soobin/embed/')
      assert.equal(options.redirect, 'manual')
      assert.equal(options.headers.cookie, undefined)
      assert.equal(options.headers.authorization, undefined)
      return new Response(embed(fixture()))
    },
  })
  const [first, second] = await Promise.all([
    read('@page.soobin'),
    read('https://instagram.com/page.soobin/'),
  ])
  assert.deepEqual(first, second)
  assert.equal(calls, 1)
  await read('page.soobin')
  assert.equal(calls, 1)
  clock = 61_000
  await read('page.soobin')
  assert.equal(calls, 2)
})

test('upstream rate limits, login redirects, missing profiles, and oversized responses stay explicit', async () => {
  for (const [response, code] of [
    [new Response('', { status: 429 }), 'RATE_LIMITED'],
    [new Response('', { status: 404 }), 'PROFILE_NOT_FOUND'],
    [
      new Response('', { status: 302, headers: { location: '/accounts/login/' } }),
      'LOGIN_REQUIRED',
    ],
    [
      new Response('', { status: 302, headers: { location: 'https://evil.test/profile' } }),
      'LOGIN_REQUIRED',
    ],
    [new Response('x'.repeat(2 * 1024 * 1024 + 1)), 'PROFILE_UNAVAILABLE'],
  ]) {
    let requests = 0
    const read = createInstagramProfileReader({
      fetchImpl: async () => {
        requests++
        return response
      },
    })
    await assert.rejects(read('page.soobin'), (error) => error.code === code)
    assert.equal(requests, 1, 'do not retry or follow authentication redirects')
  }
})
