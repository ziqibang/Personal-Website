// My short film, shown by components/Film.jsx.
// Anything left as '' or [] just isn't shown.
// In the description, **double asterisks** highlight a phrase.
export const film = {
  youtubeId: 'BJOxXtM4mCk',
  duration: '4:01',

  title: 'Slippages',
  year: '2025',
  role: 'Creative Technologist, Filmmaker, Editor',
  description: '',
  credits: [],   // one line each, such as 'Music by ...'

  // A 16:9 picture in public/film, such as '/film/still.jpg' (1440 by 810 is plenty).
  // Without one, a plain block in the theme's colours shows behind the play button.
  still: '',
}
