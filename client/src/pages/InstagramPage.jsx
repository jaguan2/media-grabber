import { useEffect, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  ButtonBase,
  Dialog,
  IconButton,
  InputBase,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material'
import InstagramIcon from '@mui/icons-material/Instagram'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import CollectionsRoundedIcon from '@mui/icons-material/CollectionsRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import ViewStreamRoundedIcon from '@mui/icons-material/ViewStreamRounded'
import ImageNotSupportedOutlinedIcon from '@mui/icons-material/ImageNotSupportedOutlined'
import { Button } from '../components/common/Button'
import { SegmentedControl } from '../components/common/SegmentedControl'
import { getInstagramProfile, imageDownloadUrl } from '../utils/api'
import { downloadUrl } from '../utils/download'
import { navigate } from '../utils/navigation'

const compact = (value) =>
  new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
const dateLabel = (timestamp) =>
  timestamp
    ? new Date(timestamp * 1000).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''

function PreviewImage({ src, alt, sx }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  return src && !failed ? (
    <Box
      component="img"
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', ...sx }}
    />
  ) : (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        minHeight: 160,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        bgcolor: '#efeeeb',
        color: 'text.secondary',
      }}
    >
      <ImageNotSupportedOutlinedIcon sx={{ fontSize: 30 }} />
      <Typography sx={{ fontSize: 12 }}>Preview unavailable</Typography>
    </Box>
  )
}

function PostViewer({ profile, index, onClose, onChange, onDownload }) {
  const [slide, setSlide] = useState(0)
  const post = profile.posts[index]
  const item = post.media[slide]
  useEffect(() => setSlide(0), [index])
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
      if (
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        event.target.tagName !== 'VIDEO'
      ) {
        event.preventDefault()
        const step = event.key === 'ArrowLeft' ? -1 : 1
        setSlide((current) => Math.max(0, Math.min(post.media.length - 1, current + step)))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [post.media.length, onClose])
  const move = (step) =>
    setSlide((current) => Math.max(0, Math.min(post.media.length - 1, current + step)))
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="instagram-post-title"
      slotProps={{
        paper: {
          sx: {
            borderRadius: '18px',
            m: { xs: 1.5, sm: 4 },
            width: { xs: 'calc(100% - 24px)', sm: '100%' },
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 2.5, py: 1.4 }}>
        <Avatar
          src={profile.avatar ?? undefined}
          alt=""
          sx={{ width: 34, height: 34, bgcolor: '#ffe5ed', color: '#b92b57' }}
        >
          {profile.username[0]}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            id="instagram-post-title"
            component="h2"
            sx={{ fontSize: 14, fontWeight: 600, overflowWrap: 'anywhere' }}
          >
            @{profile.username}
          </Typography>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
            {dateLabel(post.timestamp)}
          </Typography>
        </Box>
        <IconButton aria-label="Close post" onClick={onClose}>
          <CloseRoundedIcon />
        </IconButton>
      </Box>
      <Box
        sx={{
          position: 'relative',
          minHeight: 260,
          height: { xs: '48dvh', sm: '58dvh' },
          maxHeight: 680,
          bgcolor: '#17171c',
        }}
      >
        {item?.type === 'video' && item.src ? (
          <Box
            component="video"
            key={item.id}
            controls
            playsInline
            preload="none"
            poster={item.thumbnail ?? undefined}
            src={item.src}
            sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        ) : (
          <PreviewImage
            src={item?.type === 'image' ? item.src : item?.thumbnail}
            alt={`Post ${index + 1}, item ${slide + 1} from ${profile.username}`}
            sx={{ objectFit: 'contain' }}
          />
        )}
        {post.media.length > 1 && (
          <>
            <IconButton
              aria-label="Previous photo"
              disabled={slide === 0}
              onClick={() => move(-1)}
              sx={{
                position: 'absolute',
                left: 10,
                top: '45%',
                bgcolor: '#ffffffed',
                '&:hover': { bgcolor: '#fff' },
                '&.Mui-disabled': { bgcolor: '#ffffff50' },
              }}
            >
              <ChevronLeftRoundedIcon />
            </IconButton>
            <IconButton
              aria-label="Next photo"
              disabled={slide === post.media.length - 1}
              onClick={() => move(1)}
              sx={{
                position: 'absolute',
                right: 10,
                top: '45%',
                bgcolor: '#ffffffed',
                '&:hover': { bgcolor: '#fff' },
                '&.Mui-disabled': { bgcolor: '#ffffff50' },
              }}
            >
              <ChevronRightRoundedIcon />
            </IconButton>
            <Typography
              role="status"
              sx={{
                position: 'absolute',
                bottom: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                color: '#fff',
                bgcolor: '#0009',
                borderRadius: '20px',
                px: 1.5,
                py: 0.4,
                fontSize: 11,
              }}
            >
              {slide + 1} / {post.media.length}
            </Typography>
          </>
        )}
      </Box>
      <Box sx={{ px: 2.5, py: 2 }}>
        {item?.type === 'video' && !item.src && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Instagram only shared this video's thumbnail. Open the original post or try the
            downloader.
          </Alert>
        )}
        {post.caption && (
          <Typography
            sx={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              fontSize: 13,
              lineHeight: 1.8,
              mb: 2,
            }}
          >
            {post.caption}
          </Typography>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.2 }}>
          {item?.type === 'image' && item.src && (
            <Button
              variant="accent"
              size="small"
              onClick={() =>
                downloadUrl(
                  imageDownloadUrl(item.src, {
                    format: 'jpg',
                    filename: `${profile.username}-${post.id}-${slide + 1}.jpg`,
                  })
                )
              }
            >
              Save photo
            </Button>
          )}
          <Button
            variant={item?.type === 'image' ? 'outline' : 'accent'}
            size="small"
            onClick={() => onDownload(post.url)}
          >
            Download options
          </Button>
          <Box
            component="a"
            href={post.url}
            target="_blank"
            rel="noreferrer"
            sx={{
              fontSize: 12,
              color: 'text.secondary',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.4,
            }}
          >
            Original post <ArrowOutwardRoundedIcon sx={{ fontSize: 14 }} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 'auto' }}>
            <IconButton
              aria-label="Previous post"
              disabled={index === 0}
              onClick={() => onChange(index - 1)}
            >
              <ChevronLeftRoundedIcon />
            </IconButton>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
              Post {index + 1} of {profile.posts.length}
            </Typography>
            <IconButton
              aria-label="Next post"
              disabled={index === profile.posts.length - 1}
              onClick={() => onChange(index + 1)}
            >
              <ChevronRightRoundedIcon />
            </IconButton>
          </Box>
        </Box>
      </Box>
    </Dialog>
  )
}

export function InstagramPage({ search, onDownload }) {
  const query = new URLSearchParams(search).get('profile') ?? ''
  const [input, setInput] = useState(query)
  const [state, setState] = useState({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState('grid')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setInput(query)
    setSelected(null)
    if (!query) {
      setState({ status: 'idle' })
      return
    }
    const controller = new AbortController()
    setState({ status: 'loading' })
    getInstagramProfile(query, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: 'done', data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: 'error', error: error.message })
      })
    return () => controller.abort()
  }, [query, attempt])

  const lookUp = (value) => {
    const next = value.trim()
    if (!next) return
    if (next === query) setAttempt((current) => current + 1)
    else navigate(`/instagram?profile=${encodeURIComponent(next)}`)
  }
  const profile = state.data
  const busy = state.status === 'loading'

  return (
    <Box sx={{ py: { xs: 4, md: 6 }, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
      <Box>
        <Typography
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            color: '#b92b57',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '1.2px',
            mb: 1.5,
          }}
        >
          <InstagramIcon sx={{ fontSize: 17 }} />
          PUBLIC PROFILE VIEWER
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 34, md: 48 },
            fontWeight: 600,
            lineHeight: 1.15,
            letterSpacing: '-1.5px',
          }}
        >
          A profile. A closer look.
        </Typography>
        <Typography
          sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.8, mt: 1.5, maxWidth: 630 }}
        >
          Look up an Instagram username or profile link, then browse the posts Instagram makes
          available without a login.
        </Typography>
      </Box>

      <Paper
        component="form"
        onSubmit={(event) => {
          event.preventDefault()
          lookUp(input)
        }}
        sx={{ p: { xs: 2, sm: 3 }, borderRadius: '18px' }}
      >
        <Typography
          component="label"
          htmlFor="instagram-profile"
          sx={{ display: 'block', fontSize: 13, fontWeight: 500, mb: 1.2 }}
        >
          Instagram profile
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.2, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flex: 1,
              minWidth: 0,
              bgcolor: '#fafaf7',
              px: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '10px',
              '&:focus-within': { borderColor: 'secondary.main' },
            }}
          >
            <InstagramIcon sx={{ color: 'text.secondary', fontSize: 21 }} />
            <InputBase
              id="instagram-profile"
              fullWidth
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="@username or instagram.com/username/"
              inputProps={{ maxLength: 500, spellCheck: false, autoCapitalize: 'none' }}
              sx={{ py: 1.7, fontSize: 14 }}
            />
          </Box>
          <Button
            type="submit"
            variant="accent"
            disabled={busy || !input.trim()}
            startIcon={<SearchRoundedIcon sx={{ fontSize: 20 }} />}
            sx={{ minHeight: 52, px: 3, borderRadius: '10px' }}
          >
            {busy ? 'Looking up…' : 'Look up profile'}
          </Button>
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 0.5,
            mt: 1.2,
            color: 'text.secondary',
            fontSize: 11,
          }}
        >
          Try{' '}
          <ButtonBase
            disabled={busy}
            onClick={() => lookUp('page.soobin')}
            sx={{
              minHeight: 32,
              px: 0.6,
              borderRadius: '5px',
              color: '#ae244d',
              fontSize: 11,
              '&:focus-visible': { outline: '2px solid #ff004f' },
            }}
          >
            @page.soobin
          </ButtonBase>
          <span>· Public previews only. No Instagram login is used.</span>
        </Box>
      </Paper>

      {busy && (
        <Box role="status" aria-label="Loading Instagram profile">
          <Skeleton variant="circular" width={84} height={84} />
          <Skeleton width="40%" height={36} sx={{ my: 1 }} />
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5 }}>
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} variant="rounded" sx={{ height: { xs: 130, sm: 270 } }} />
            ))}
          </Box>
        </Box>
      )}

      {state.status === 'error' && (
        <Alert
          severity="info"
          action={
            <Button
              size="small"
              variant="outline"
              onClick={() => setAttempt((current) => current + 1)}
            >
              Retry
            </Button>
          }
          sx={{ borderRadius: '12px', alignItems: 'center' }}
        >
          {state.error}
        </Alert>
      )}

      {state.status === 'idle' && (
        <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
          <CollectionsRoundedIcon sx={{ fontSize: 40, mb: 1.5, opacity: 0.45 }} />
          <Typography sx={{ fontSize: 14, color: 'text.primary', mb: 0.75 }}>
            Start with a profile you're curious about.
          </Typography>
          <Typography sx={{ fontSize: 12 }}>
            Open photos, browse carousels, or send a post to the downloader.
          </Typography>
        </Box>
      )}

      {profile && (
        <>
          <Box
            sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: { xs: 2, sm: 3 } }}
          >
            <Avatar
              src={profile.avatar ?? undefined}
              alt={`${profile.username} profile photo`}
              sx={{
                width: { xs: 76, sm: 100 },
                height: { xs: 76, sm: 100 },
                bgcolor: '#ffe5ed',
                color: '#b92b57',
                fontSize: 34,
              }}
            >
              {profile.username[0]}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 160 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Typography
                  component="h2"
                  sx={{ fontSize: { xs: 20, sm: 25 }, fontWeight: 600, overflowWrap: 'anywhere' }}
                >
                  {profile.fullName}
                </Typography>
                {profile.verified && (
                  <VerifiedRoundedIcon
                    sx={{ color: '#3575b9', fontSize: 19 }}
                    aria-label="Verified account"
                  />
                )}
              </Box>
              <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.35 }}>
                @{profile.username}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, mt: 1.2 }}>
                {profile.postCount != null && (
                  <Typography sx={{ fontSize: 12 }}>
                    <strong>{compact(profile.postCount)}</strong> posts
                  </Typography>
                )}
                {profile.followerCount != null && (
                  <Typography sx={{ fontSize: 12 }}>
                    <strong>{compact(profile.followerCount)}</strong> followers
                  </Typography>
                )}
              </Box>
              {profile.biography && (
                <Typography
                  sx={{ fontSize: 12, mt: 1.3, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                >
                  {profile.biography}
                </Typography>
              )}
            </Box>
            <Box
              component="a"
              href={profile.sourceUrl}
              target="_blank"
              rel="noreferrer"
              sx={{
                color: 'text.secondary',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                fontSize: 12,
              }}
            >
              Original profile <ArrowOutwardRoundedIcon sx={{ fontSize: 15 }} />
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              pt: 2,
              borderTop: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Box>
              <Typography component="h3" sx={{ fontSize: 18, fontWeight: 600 }}>
                Public preview
              </Typography>
              <Typography role="status" sx={{ fontSize: 12, color: 'text.secondary', mt: 0.4 }}>
                {profile.posts.length} {profile.posts.length === 1 ? 'post' : 'posts'} available
                without a login
              </Typography>
            </Box>
            <SegmentedControl
              ariaLabel="Post layout"
              value={view}
              onChange={setView}
              size="small"
              options={[
                {
                  value: 'grid',
                  label: 'Grid',
                  icon: <GridViewRoundedIcon sx={{ fontSize: 16 }} />,
                },
                {
                  value: 'feed',
                  label: 'Feed',
                  icon: <ViewStreamRoundedIcon sx={{ fontSize: 16 }} />,
                },
              ]}
            />
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                view === 'grid'
                  ? { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' }
                  : 'minmax(0, 680px)',
              justifyContent: 'center',
              gap: view === 'grid' ? { xs: 1.2, sm: 2 } : 3,
            }}
          >
            {profile.posts.map((post, index) => (
              <Paper key={post.id} sx={{ overflow: 'hidden', borderRadius: '12px' }}>
                {view === 'feed' && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      px: 2,
                      py: 1.3,
                    }}
                  >
                    <Typography sx={{ fontSize: 12, fontWeight: 500 }}>
                      @{profile.username}
                    </Typography>
                    <Typography sx={{ fontSize: 10, color: 'text.secondary' }}>
                      {dateLabel(post.timestamp)}
                    </Typography>
                  </Box>
                )}
                <ButtonBase
                  onClick={() => setSelected(index)}
                  aria-label={`Open post ${index + 1}`}
                  sx={{
                    display: 'block',
                    width: '100%',
                    position: 'relative',
                    aspectRatio: view === 'grid' ? '4 / 5' : '1 / 1',
                    bgcolor: '#eeeae8',
                    '&:focus-visible': { outline: '3px solid #ff004f', outlineOffset: -3 },
                  }}
                >
                  <PreviewImage
                    src={post.thumbnail}
                    alt={
                      post.caption
                        ? post.caption.slice(0, 120)
                        : `Post ${index + 1} from ${profile.username}`
                    }
                  />
                  {post.type !== 'image' && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        px: 0.8,
                        py: 0.5,
                        borderRadius: '7px',
                        color: '#fff',
                        bgcolor: '#0008',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.4,
                      }}
                    >
                      {post.type === 'carousel' ? (
                        <>
                          <CollectionsRoundedIcon sx={{ fontSize: 17 }} />
                          <Box component="span" sx={{ fontSize: 10 }}>
                            {post.media.length}
                          </Box>
                        </>
                      ) : (
                        <PlayArrowRoundedIcon sx={{ fontSize: 20 }} />
                      )}
                    </Box>
                  )}
                </ButtonBase>
                {view === 'feed' && (
                  <Box sx={{ p: 2 }}>
                    {post.caption && (
                      <Typography
                        sx={{
                          fontSize: 13,
                          whiteSpace: 'pre-wrap',
                          overflowWrap: 'anywhere',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          mb: 1.5,
                        }}
                      >
                        {post.caption}
                      </Typography>
                    )}
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      <Button size="small" variant="outline" onClick={() => setSelected(index)}>
                        View post{post.media.length > 1 ? ` · ${post.media.length} items` : ''}
                      </Button>
                      <Button size="small" variant="accent" onClick={() => onDownload(post.url)}>
                        Download options
                      </Button>
                    </Box>
                  </Box>
                )}
              </Paper>
            ))}
          </Box>

          <Paper sx={{ p: 2.5, borderRadius: '12px', bgcolor: '#f2f1ec', textAlign: 'center' }}>
            <Typography sx={{ fontSize: 13, fontWeight: 500, mb: 0.7 }}>
              {profile.posts.length
                ? "That's the available public preview."
                : 'No posts are available in this public preview.'}
            </Typography>
            <Typography
              sx={{
                fontSize: 12,
                color: 'text.secondary',
                lineHeight: 1.8,
                maxWidth: 620,
                mx: 'auto',
              }}
            >
              Instagram may expose only a few recent posts, even when a profile has more. This
              viewer doesn't use an Instagram login, so older posts, private content, and stories
              may be unavailable.
            </Typography>
          </Paper>
        </>
      )}

      {profile && selected != null && profile.posts[selected] && (
        <PostViewer
          key={profile.username}
          profile={profile}
          index={selected}
          onClose={() => setSelected(null)}
          onChange={setSelected}
          onDownload={onDownload}
        />
      )}
    </Box>
  )
}
