/** Hand-drawn marker doodles. They are decoration only, so screen readers skip them. */
const ART = {
  penguin: [130, 160, <>
      <path fill="var(--color-ink)" d="M65 8 C92 8 100 30 100 52 C112 74 116 138 65 142 C14 138 18 74 30 52 C30 30 38 8 65 8 Z"/>
      <path fill="#fff" stroke="none" d="M65 60 C90 60 98 92 92 114 C87 131 43 131 38 114 C32 92 40 60 65 60 Z"/>
      <path fill="#fff" stroke="none" d="M50 26 C60 24 64 32 64 40 C64 50 58 54 51 53 C42 52 38 46 39 38 C40 31 44 27 50 26 Z M80 26 C70 24 66 32 66 40 C66 50 72 54 79 53 C88 52 92 46 91 38 C90 31 86 27 80 26 Z"/>
      <path d="M55 40 l1 1 M81 40 l1 1" strokeWidth={9}/>
      <path fill="var(--color-pop)" strokeWidth={4} d="M53 52 C59 46 71 46 77 52 C73 62 57 62 53 52 Z"/>
      <path fill="var(--color-ink)" d="M31 70 C16 80 10 96 12 110 C22 106 30 98 34 88 Z M98 72 C112 64 120 48 119 32 C107 38 97 48 95 60 Z"/>
      <path fill="var(--color-pop)" strokeWidth={4} d="M58 142 C54 132 40 134 28 146 C36 154 52 154 58 142 Z M72 142 C76 132 90 134 102 146 C94 154 78 154 72 142 Z"/>
    </>],
  disguise: [140, 110, <>
      <path fill="var(--color-pop)" stroke="none" d="M14 22 C10 48 26 58 42 56 C58 54 64 40 60 22 Z M82 24 C78 46 92 60 108 57 C124 54 132 40 128 23 Z"/>
      <path d="M10 18 C8 44 22 54 38 52 C56 50 62 36 58 17 C42 13 24 13 10 18 Z M80 18 C77 42 90 55 106 52 C124 50 131 34 127 17 C112 12 94 13 80 18 Z M58 24 C65 19 73 19 80 24 M66 26 C60 44 52 60 60 66 C66 71 76 71 81 65 C86 58 78 44 73 26"/>
      <path fill="var(--color-ink)" d="M70 76 C56 68 42 74 34 84 C29 90 20 90 14 85 C20 102 50 106 70 88 C90 106 120 102 126 85 C120 90 111 90 106 84 C98 74 84 68 70 76 Z"/>
    </>],
  eyes: [120, 64, <>
      <path fill="#fff" d="M8 60 C4 26 18 6 33 7 C49 8 57 30 53 61 Z M65 61 C62 28 74 7 89 7 C106 8 114 30 110 60 Z"/>
      <path fill="var(--color-ink)" d="M36 60 C30 48 35 36 43 37 C51 39 52 50 50 60 Z M94 60 C88 48 92 37 100 38 C108 40 109 50 107 60 Z"/>
    </>],
  bubble: [120, 100, <>
      <path fill="var(--color-pop)" stroke="none" d="M20 20 C44 8 98 10 110 34 C120 62 92 78 58 74 L34 96 L36 70 C10 60 4 32 20 20 Z"/>
      <path d="M14 16 C40 2 94 6 106 30 C116 56 88 74 54 70 L28 92 L32 66 C6 56 0 28 14 16 Z"/>
      <path d="M35 40 l1 1 M58 39 l1 1 M81 40 l1 1" strokeWidth={10}/>
    </>],
  question: [70, 110, <>
      <path stroke="var(--color-pop)" strokeWidth={16} d="M18 34 C16 10 60 6 60 34 C60 54 38 52 39 76"/>
      <path d="M12 30 C10 6 54 2 54 30 C54 50 32 48 33 72 M33 94 l1 1" strokeWidth={7}/>
    </>],
  zip: [130, 60, <>
      <path fill="var(--color-pop)" stroke="none" d="M12 32 C34 8 54 12 66 20 C80 10 102 12 122 34 C100 60 36 62 12 32 Z"/>
      <path d="M7 28 C30 4 50 8 62 16 C76 6 98 8 118 29 C96 56 30 58 7 28 Z M12 29 C46 34 82 34 112 29 M28 25 l2 14 M42 26 l1 14 M56 27 l0 14 M70 27 l0 14 M84 26 l-1 14 M98 25 l-2 13"/>
    </>],
  star: [80, 80, <>
      <path fill="var(--color-hi)" stroke="none" d="M44 10 L54 34 L78 36 L60 52 L66 76 L44 62 L22 76 L29 51 L10 35 L35 33 Z"/>
      <path d="M39 5 L49 29 L74 31 L55 47 L61 72 L39 58 L17 71 L24 46 L5 30 L30 28 Z"/>
    </>],
  spiral: [70, 70, <>
      <path d="M36 36 C42 30 46 42 36 45 C22 47 20 26 36 22 C58 18 62 50 40 58 C12 66 0 24 26 9 C36 4 50 5 58 10"/>
    </>],
  crown: [110, 76, <>
      <path fill="var(--color-hi)" stroke="none" d="M16 72 L8 24 L36 46 L58 12 L78 46 L106 24 L98 74 Z"/>
      <path d="M12 68 L4 19 L32 41 L53 7 L73 41 L102 19 L94 69 C66 64 38 64 12 68 Z"/>
      <path d="M34 56 l1 1 M53 54 l1 1 M72 56 l1 1" strokeWidth={8}/>
    </>],
  cup: [80, 110, <>
      <path fill="var(--color-pop)" stroke="none" d="M16 34 L70 34 L60 106 L26 106 Z"/>
      <path d="M10 30 L64 30 L55 102 L20 102 Z M14 54 C30 48 46 60 60 53 M40 30 L52 4 L68 8"/>
    </>],
  heart: [60, 56, <>
      <path fill="var(--color-hi)" stroke="none" d="M34 54 C4 34 6 8 22 8 C30 8 34 16 35 20 C38 12 44 7 52 10 C66 18 56 40 34 54 Z"/>
      <path d="M29 50 C0 30 2 4 17 4 C25 4 29 12 30 16 C33 8 39 3 47 6 C61 14 51 36 29 50 Z"/>
    </>],
} satisfies Record<string, [number, number, React.ReactNode]>;

export function Doodle({ art, className }: { art: keyof typeof ART; className: string }) {
  const [w, h, shapes] = ART[art];
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} fill="none" stroke="var(--color-ink)" strokeWidth={5}
      strokeLinecap="round" strokeLinejoin="round" className={`pointer-events-none shrink-0 overflow-visible ${className}`}>
      {shapes}
    </svg>
  );
}
