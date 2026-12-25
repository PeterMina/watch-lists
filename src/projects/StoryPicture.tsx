import type { Stories } from './stories'
import type { StoryPicture as Picture } from './storyText'
import { usePicture } from './usePicture'

export function StoryPicture({ stories, picture }: { stories: Stories; picture: Picture }) {
  const { id, alt, width, height, video } = picture
  const address = usePicture(stories, id)
  if (address === null) return <span className="no-picture">This picture didn't load{alt && `: ${alt}`}</span>
  if (address && video)
    return (
      <video src={address} width={width} height={height} aria-label={alt} controls playsInline preload="metadata" />
    )
  if (address) return <img src={address} width={width} height={height} alt={alt} />
  return (
    <span className="coming" style={width && height ? { width, aspectRatio: `${width} / ${height}` } : undefined} />
  )
}
