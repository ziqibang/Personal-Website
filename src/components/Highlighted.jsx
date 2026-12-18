// Text from the data files, with **phrases in double asterisks** shown as highlighted
export default function Highlighted({ text }) {
  // Splitting on a pattern with a group keeps the phrases, at every odd position
  return text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}
