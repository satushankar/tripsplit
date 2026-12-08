# TripSplit Design System

Source: "Splitwise Redesign" reference shots (Dribbble). This file is the single source of truth for UI. No colour, radius or font outside it.

## Mood
Soft, friendly, playful fintech. Light lavender-grey canvas, white rounded screens, sunflower yellow as the only loud colour, pastel icon circles. Calm type, no heavy weights.

## Colour tokens (`src/index.css` `@theme`)
| token | hex | use |
|---|---|---|
| `bg` | `#EDEFF5` | page canvas |
| `card` | `#FFFFFF` | screens, rows, pills |
| `surface` | `#F5F6FA` | inner tiles, inputs, grab handle |
| `ink` | `#1C1C22` | text, dark circle buttons, selected chip |
| `muted` | `#8B8D98` | secondary text, chart labels |
| `line` | `#ECEDF2` | hairlines |
| `accent` | `#F7D54A` | yellow tiles, bars, big panel, active nav dot |
| `accent-soft` | `#FAE89A` | CTA pill body |
| `pos` | `#2BB673` | "owed to you", "gets back" |
| `neg` | `#F0507A` | "you owe", "owes" |
| `teal` `orange` `purple` `yellow` `pink` `grey` | `#5ECFCB` `#F28C4E` `#9D7BEF` `#F7D54A` `#F58BB0` `#B8BCC8` | icon circles |

Category → colour: stay purple · food orange · transport teal · activities yellow · shopping pink · other grey.
Travel mode → colour: car orange · bus yellow · train teal · flight purple · bike pink · walk grey.

## Type
Poppins 400 / 500 / 600 only. Never 700+.
| role | size / weight |
|---|---|
| screen title (centered) | 18 / 500 |
| section title | 18 / 500 |
| big amount | 30 / 600, tabular numbers |
| tile amount | 22 / 600 |
| row name, row amount | 15 / 500 |
| body | 14 / 400 |
| micro label (coloured pos/neg) | 11 / 400 |

## Shape and spacing
- Screen card / big panel radius **28**. Tiles and rows radius **18**. Pills and circles full.
- Icon circle **36** (dense rows **28**, stacked with −6 overlap and 2px white ring).
- Page gutter 16–20, gap 12. Cards have **no border**; separation by bg contrast + shadow `0 1px 2px rgb(0 0 0 / .04)`.

## Icons
lucide-react line icons, stroke 1.75. Glyph white (on pastel) or ink (on yellow / white). No emojis in UI.

## Components
- **Header** — round back button left, title centered, optional action right.
- **Pill button (New Expense)** — surface pill, yellow 28 circle with ink `+`, label 14/500.
- **Primary button** — ink pill, white label. **Accent button** — yellow pill, ink label.
- **Balance hero** — "Total balance" label + big amount; below, two yellow tiles side by side: "You owe" / "Owed to you" (label 14/400, amount 22/600).
- **Mini tile (recent)** — surface bg, radius 18, title 12/400, coloured micro label, amount 14/500, icon circle top-right.
- **List row (group cost)** — white row, avatar 40, name 15/500, amount right 15/500, stacked category circles under name.
- **Chip** — white pill, pastel icon circle left, label 14. Selected = ink bg + white text.
- **Yellow panel** — accent block radius 28 holding a form; inner white cards for inputs.
- **CTA (Next step)** — accent-soft pill full width, ink 52 circle with white arrow at left, label centered 16/500.
- **Bar chart** — accent bars radius 12, value label above each bar (11 muted), no grid, no y-axis, x labels muted.
- **Bottom nav** — white bar, line icons only, active = yellow filled circle behind icon. Labels for screen readers.
- **Sheet** — white, radius 28 top, grab handle 40×4 surface.
- **Avatar** — circle, pastel bg from name hash, white initial 500.

## Motion
150–250 ms ease-out. Press = scale .97. Sheets: slide up 24px + fade. All motion off under `prefers-reduced-motion`.
