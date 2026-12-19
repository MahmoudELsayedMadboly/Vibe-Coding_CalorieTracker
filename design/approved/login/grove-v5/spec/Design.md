# Grove V5 · Responsive login

## Visual contract

Use the initial Grove view of the archived prototype. The English phone at 390 × 844 is the primary target. The supplied PNGs reproduce the reviewed browser captures. They are visual comparisons, never page backgrounds. Separate foreground controls from one full-viewport photographic layer. The background has no panel boundary, separate hero, tiling, full-frame blur, additional veil, mirrored copies or blank bands. Use the original supplied photo selected for the orientation. Never crop the food arrangement or stretch the subjects out of proportion.

## Layout in CSS pixels

Width units cqw refer to the full viewport container. Height units svh refer to small viewport height. Protect controls from screen cutouts. Use the exact English visual targets below at 100% zoom. For other sizes apply the rules in the JSON and the archived preview. Allow text and notices to expand.

| Viewport | Composition | Field width × height | Button width × height |
|---|---|---|---|
| 320 × 568 | Compact, no tagline | 275 × 53 | 160 × 44 |
| 390 × 844 | Stacked with tagline | 335 × 58 | 160 × 44 |
| 768 × 900 | Brand and script left, form right above portrait photo subjects | 326 × 58 | 160 × 44 |
| 844 × 390 | Short landscape, no script | 344 × 54 | 160 × 44 |
| 1280 × 800 | Brand and script left, form right, still life below brand | 380 × 58 | 186 × 46 |

- Phone default uses 7% horizontal padding, a centered wordmark and tagline, then a centered form up to 345 px wide. Start-align the heading. Reserve 68 px at its logical end for the language action. Match the gap left by the removed demo note with spacing only. Use about 34 px at 390 × 844, 24 px at 320 × 568, 27 px in short landscape and 44 px on desktop. Do not show demo text or sample values.
- At 630 px or wider in portrait, use two equal columns with 5% side padding, a 5% gap and 6svh top padding. Center the left brand group vertically against the form. Keep the form at most 345 px wide. The entire photo remains underneath both columns.
- At 540 px or wider and aspect ratio at least 1, use landscape rules, including at exact square. Keep the brand physically left and controls physically right to protect the food. Mirror the internal form flow for RTL, keeping credential text LTR. The brand keeps English lettering.
- In short layouts, prioritize the form and reduce decorative type as specified. With zoom, a keyboard or lengthy status messages, keep the field in view and allow vertical scrolling. Recompute layout after rotation, font load and message changes. If translated content collides, let the heading wrap, keep touch areas and extend the background with the document.

## How the full photograph fits

Apply one continuous nine-slice image, filling the center as well as the edges. The center contains the entire still life. Scale its width and height by the same factor. Only the surrounding bokeh, light and tabletop absorb aspect ratio changes. Do not show the photo as a separate rectangle. The exact reference calculations are in fitScene in the prototype.

W is the full viewport width and E is the controls block height including top spacing and footer. Use a canvas height H at least the viewport height. For portrait H is at least E + min(180, W / 2). For landscape H is at least E + 12. Dimensions below use source pixels for cuts and CSS pixels for output.

| Asset | Source size | Source cuts, top / right / bottom / left | Protected center |
|---|---|---|---|
| grove-portrait.png | 846 × 1860 | 990 / 52 / 150 / 37 | 757 × 720 |
| grove-landscape.png | 1672 × 941 | 254 / 875 / 14 / 27 | 770 × 673 |

**Portrait**. Set T = E + 3. Use scale s = min(W / 846, (H − T) / 742). Left and right widths equal half the extra width (W − 846s) / 2 plus 37s and 52s respectively. Bottom depth is min(max(10, 0.087H), H − T − 720s). Top depth is H minus bottom depth minus 720s.

**Landscape**. X is the physical left edge of the right form and Y is the bottom of the left brand group, measured from the canvas top at rest. Let C = min(0.46H, max(Y + 9, 0.29H)). Scale s = min((H − C) / 687, (X − 20) / 797, W / 1520). Bottom depth is 14s. Left width is max(27s, (X − 770s) × 0.35). Right width is W minus left width minus 770s. Top depth is H minus bottom depth minus 673s.

Maintain equal scale on both axes inside each protected center. Confirm there are no visible seams at fractional sizes. The two compositions differ slightly in framing. A simple cover crop or a letterboxed photo fails acceptance.

## Type and controls

Use DM Sans 400 and 700. Wordmark line height 1.1 with −0.06em tracking. Keep Calorie #143E26 and Tracker #4D7B2A. The two-leaf SVG approximates the prototype mark at 34 × 35. Use the live preview as the reference for its edges. Tagline is bold with 0.03em tracking. Use Caveat 400 for the two-line handwritten heading, rotated −6 degrees with a curved 3 px #47833B underline at 60% width. Heading tracking −0.045em, line height 1.25. Body line height 1.4. Footer is 14 px, 13 px at the narrowest widths. Do not apply Latin negative tracking to Arabic.

Use 58 px fields with 17 px corners, 7 px blur, #FFFEFAEA fill and 1 px #31583940 edge. Start inset 14 px, then 20 px icon and 12 px gap. Persistent bold 12/15 px labels start at 47 px, 8 px down or 5 px on short screens. Regular 16 px input text has 16 px top padding. Keep a 44 × 44 px eye target. Focus outline is 2 px forest with a 2 px offset. The action follows the second field by the credentials gap plus the action top margin. On a standard phone this totals 15 px. On desktop it totals 19 px. Center the wrapping footer below it with an underlined sign-up link, 5 px internal gap and 44 px touch targets.

The button uses bold white 16 px text, a green gradient and a dark 3 px bottom edge. The decorative leaves are two clipped 46 × 25 ellipselike leaves with alternating full corner radii. Place at left 2/bottom 8, rotated −27°, and left 23/bottom 0, rotated 80°. Keep both beneath the label. Match the gradient, shadow, colors and opacity in the tokens. Use 180 ms easing, a 2 px lift on hover and a 2 px press with scale 0.98. Suppress motion when reduced motion is requested.

