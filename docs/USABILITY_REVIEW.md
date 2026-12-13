# Usability and compatibility review

Reviewed 2026-12-13 against the local working version.

The home screen and everyday editing workflows are more consistent after this
pass. Officewrite is still not a one-to-one replacement for every Word feature.
Scores below are qualitative review judgments, not measured user-study results
or a promise that every possible document works.

## Improvements completed

- A quieter home screen, document search, persistent Recent entries for pinned
  files, accurate timestamp labels, explicit removal actions, and visible
  preview buttons that do not cover template content.
- Original template refinements: distinct report, newsletter and creative
  styling; a graduate resume; usable cover-letter prompts; aligned invoice
  amounts and totals; correctly spaced and indented academic essays.
- Keyboard containment, Escape and focus restoration across shared dialogs,
  File, template previews, custom document dialogs and confirmation prompts.
- Viewing mode enforced at the document transaction layer, with unavailable
  editing actions disabled and notes protected from edits.
- Find selects its first match and repeated shortcuts refocus the bar. New
  footnotes receive focus without opening Find. Fit zoom respects paper size.
- Save As keeps Ctrl+Shift+S without also applying strikethrough.
- DOCX and HTML preserve left, right, first-line and hanging indents; HTML
  retains zero paragraph spacing, border sides and supported physical units.

## Remaining areas below 9/10

The final light/dark home screen and template discovery each received 9/10 in
the visual review after fixing title overlap, contrast and card alignment.

| Area | Review score | Remaining issue | What would raise the score |
| --- | --- | --- | --- |
| Template visual variety | 8.5/10 | Templates are readable and useful, but many share similar text-and-table compositions. | Add more distinct original editorial compositions while preserving reliable editing and export. |
| Live page layout | 6/10 | The editing canvas is continuous; printed pages reflow separately. On-screen page navigation is approximate. | Reflow real pages while editing and use the same layout for navigation, print and PDF. |
| Complex DOCX compatibility | 6/10 | Multi-section documents flatten to one page setup; advanced objects lose editable structure. | Preserve sections and unsupported package content, then compare representative documents in Word and LibreOffice. |
| Equations and rich objects | 7/10 | Equations are linear text; there is no picture crop; some text boxes, ink and reference blocks become plain content in DOCX. | Add typeset equations, nondestructive crop and structured object round trips. |
| Narrow-window ribbon | 8/10 | Dense Review and Mailings tabs can still require horizontal scrolling at small widths. | Collapse whole groups into keyboard-accessible menus without hiding command names. |
| Advanced review | 7/10 | Compare operates on paragraphs rather than individual words. | Word-level comparison with predictable navigation and accept/reject behavior. |
| Proofing depth | 7/10 | Grammar rules and the offline thesaurus cover a limited range; browser spelling lacks native dictionaries. | Broader offline language coverage, clearer capability indicators and corpus-based checks. |
| Pagination-related statistics | 7/10 | Word Count's line count counts content blocks rather than rendered lines. | Count rendered lines and make page statistics agree with print layout. |
| Specialized document features | 6/10 | Macros, password protection, rich headers and section-specific layout are absent. | Prioritize the requested workflows explicitly; do not imply these features exist. |

These are product gaps, not regressions introduced by this pass. They remain
visible in the feature documentation. Familiar commands and keyboard conventions
are retained; this pass adds no third-party product artwork or copied templates.
The MIT license and independent-project attribution remain intact.

## Validation

Type checking, desktop and browser builds, the local site artifact check, and
539 unit tests passed. The native suite passed 28 checks, including real file
storage and PDF output. The production browser/site suite passed 13 checks.
All 27 visual comparisons passed after reviewing and updating only the three
deliberately changed home/gallery baselines.

The broad editor run passed 303 cases and exposed two failures: a development
reload interrupted Find, and the editor consumed Save As as strikethrough.
The reload case passed on a stable rerun, and the shortcut conflict was fixed.
Focused reruns cover the changed workflows, including 31 home, dialog and
editing checks and a clean 28-case shortcut/reworked-feature suite. Nine
optional marketing captures remained skipped. Initial
sandbox browser-path, native-launch and server-teardown problems were resolved
using the installed browser assets and normal process permissions.

The browser harness exercises renderer controls with a mock host; native and
production browser checks are separate. Physical printers, operating-system
file picker interaction, assistive-technology user testing and side-by-side
review of a large third-party document corpus require additional evidence.
The builds still report the existing large JavaScript chunk warning. No release,
installer, version bump or deployment was performed.
