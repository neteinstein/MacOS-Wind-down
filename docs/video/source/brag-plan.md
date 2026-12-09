# /brag plan: Wind-down

## The answers

- **What is it?** A free Mac menu bar app that quiets the Mac at night on a schedule you set.
- **Who is it for?** Anyone whose Mac is as bright, loud and busy at 23:40 as it was at noon.
- **What does it do for them?** At bedtime the sound mutes, the screen dims and warms, a Focus turns on, the apps that keep you up quit, and a reminder says it's time. In the morning everything comes back as it was.
- **What sets it apart?** It undoes all of it in the morning, by itself, and gives way to you (snooze, skip tonight).
- **Most impressive claim:** "In the morning, everything comes back as it was."
- **Visual hook:** the Mac's screen visibly dimming and turning candle-warm, driven by the app's own colour maths (`ScreenMath`, as ported to `site/main.js`).
- **Real UI to show:** the night demo from the website (laptop, menu bar, status panel), the app's own rendered screenshots: the evening and night menus, the "Time to wind down" card, the sleep countdown.
- **Tone:** `polished` with the warmth of `default`: calm, elegant, a little playful. A bedtime app shouldn't shout.
- **Share caption:** "Your Mac, winding down with you."

## Angle

**The video winds down too.** It opens busy and bright, then plays one night with Wind-down. At bedtime the soundtrack itself gets muffled and turned down, the same way Wind-down brings the Mac's volume down, and the sky behind the laptop goes from dusk to deep night. At lights out it's almost silent. At 07:00 the groove comes back and the sky turns to dawn: everything comes back as it was.

## Visual identity (from `site/styles.css` and `Support/AppIcon.svg`)

- Colours: `--bg #0b0a24`, `--indigo #6763ee`, `--lavender #b7b3ff`, `--moon #fff6d6`, `--moon-2 #ffd27a`, `--rose #c2569b`; the hero's dusk gradient and the closing section's gradient.
- Type: the site uses Apple's system fonts (SF Pro / SF Pro Rounded) with no web fonts. Those aren't on this Linux machine, so the stack is pointed at **Inter / Inter Display**, the closest installed match.
- Reused as-is: the site's stylesheet, the hero's crescent moon, star field (same seeded generator), hills with the lit window, the night demo's laptop/menu bar/tint/status markup and its JS maths for colour and volume, the closing section's buttons and Homebrew command, and the app's screenshots (dark).
- Screenshots show the app's own sample rules (no personal data).

## Music

90 BPM (one beat = 20 frames, one bar = 80 frames = 2.667 s), D major, chill electric piano groove. Every cut, chime and drum hit is on this grid. 8 bars = 21.33 s = 640 frames.

| Bar | Time | Chord | Arrangement |
|---|---|---|---|
| 1 | 0.00–2.67 | Dmaj9 | Busy: kick, snare, 16th hats, bass, EP, 16th pluck arp |
| 2 | 2.67–5.33 | Bm9 | Same; bell chime on the downbeat (reveal) |
| 3 | 5.33–8.00 | Gmaj9 | Hats thin to 8ths; two-note reminder chime when the card appears |
| 4 | 8.00–10.67 | Em9 → A11 | **Winding down:** low-pass closes 14 kHz → 900 Hz, volume follows the app's curve, hats/arp out, snare out mid-bar |
| 5 | 10.67–13.33 | Gmaj7 | Muffled pad and a few "star" bells; soft low thump at lights out; swell into bar 6 |
| 6 | 13.33–16.00 | Dmaj9 | **Morning:** bright bell chord, filter opens, drums back, hats back on beat 3 |
| 7 | 16.00–18.67 | Gmaj9 → A11 | Full groove, chime on the downbeat (outro) |
| 8 | 18.67–21.33 | Dmaj9 | Final chord rings out; one soft bell as the house light goes out |

## Storyboard (1920×1080, 30 fps, 21.33 s)

| # | Time | Scene | On screen | Readability |
|---|---|---|---|---|
| 1 Hook | 0.00–2.67 | Dusk sky, stars, moon | **“Just one more episode.”** then **“Just one more email.”** (the site's own quote), word by word in the moon gradient | Line 2 settled at 1.35 s, held 1.3 s |
| 2 Reveal | 2.67–5.33 | Same sky | App icon springs in, **Wind-down**, eyebrow *A menu bar app for macOS*, **Your Mac, winding down with you.** | Tagline settled 3.5 s, held 1.75 s |
| 3 Reminder | 5.33–8.00 | Laptop rises in; side panel from the site | Clock 22:12 → 22:29, pill *Reminder*; the real "Time to wind down" card fills the screen at 22:15. Caption **A gentle reminder before bedtime.** | Settled 5.9 s, held 2 s |
| 4 Bedtime | 8.00–10.67 | Night menu on the desk; sky darkens | Clock 22:30 → 23:10, pill *Bedtime → Wound down*. The screen dims 45% and warms toward 2300 K (app maths); status: sound going down → Muted, Focus Sleep on, Slack and Mail quit until 07:00. Caption **Quieter, dimmer, warmer.** | Settled 8.5 s, held 2 s |
| 5 Lights out | 10.67–13.33 | Deepest night, brightest stars | 23:29 sleep countdown card, at 12.0 s the displays go off (zzz), the house light goes out, the clock races through the night to 06:59. Caption **Then, lights out.** | Settled 11.1 s, held 2.1 s |
| 6 Morning | 13.33–16.00 | Dawn glow from the hills | 07:00 → 07:20, pill *Morning → As it was*; tint fades back, sound 70% as it was, apps open again. Caption **In the morning, everything comes back.** | Settled 13.9 s, held 2 s |
| 7 Outro | 16.00–21.33 | The site's closing section | Icon, **Make tonight a little quieter.**, Download for Mac button + `brew install neteinstein/tap/wind-down`, **Free · macOS 14 or later · wind-down.pedrovicente.pt**. At 20.0 s the house window goes dark. | Everything settled by 17.3 s, held 4 s |

Transitions: hook → reveal staggers (quotes lift out, then the icon pops in); reveal → night: title lifts away, laptop rises; inside the night the laptop stays put and only the screen, the panel values and the caption change (caption: old out, then new in); night → outro: laptop sinks, closing content rises.

Poster (frame 0 and `brag.jpg`): the reveal, settled (4.8 s): icon, **Wind-down**, *A menu bar app for macOS*, **Your Mac, winding down with you.** It names the app and says what it is, which the Bedtime frame (the first choice) did not.
