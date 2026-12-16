import { profile } from '../data/content.js'

// My name across the top of the page. The end of it runs onto a second block,
// where a copy of the text (in data-text) is painted in the inverted colours.
export default function NameBlock() {
  return (
    <div className="name-block">
      <div className="name-block-inner">
        <h1 className="name" data-text={profile.name}>{profile.name}</h1>
      </div>
    </div>
  )
}
