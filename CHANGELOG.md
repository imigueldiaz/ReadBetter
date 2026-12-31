# Changelog

All notable changes to ReadBetter are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.21.0] - 2026-12-31

### Added

- 20 new themes: GitHub (light, dark, dimmed, both high-contrast ones and the colour-blind ones, which use the same reading colours as light and dark) and themes inspired by One Light and One Dark, Gruvbox, Catppuccin, Darcula, Dracula, Monokai, Tokyo Night and Solarized Dark. All keep WCAG AA text contrast.
- Custom theme: links can be left without underline, and be given a background colour.

### Changed

- Settings panel: the appearance section is collapsed by default, and themes are split into two collapsible groups, light and dark, each in alphabetical order.
- Custom theme: it starts from the colours of the theme in use instead of a fixed light palette. Your own colours are kept if you switch away and come back from that same theme.

### Fixed

- An ISSN written after its label (“ISSN 2045-2322”) is no longer turned into a year range with an en dash.
- Citations with many authors: APA lists the first 19 and the last one when there are more than 20, and Chicago lists the first three and “et al.” when there are more than six.

## [0.20.1] - 2026-12-29

### Fixed

- BibTeX citation: a brace in the article’s address no longer breaks the entry.

## [0.20.0] - 2026-12-28

### Added

- Sources: the panel below the article lists the links and DOIs it cites, grouped by domain, and exports them as BibTeX or RIS (for Zotero). Links to the article’s own site are left out, also from “copy links”, and so are references with neither a link nor a DOI.
- Price index: under an article with a bibliography, the share of its dated references that are five years old or less. It counts from the publication date of an academic paper and, on other pages, from their last update when they give it. References are found and dated heuristically.

### Fixed

- Publication dates that spell out the month in Spanish or English, as PLOS does, are now read, also in citations.
- Wikipedia and other MediaWiki sites no longer lose section headings such as “References”.

## [0.19.0] - 2026-12-28

### Added

- Footnotes pop up next to their reference: on hover or keyboard focus, or with a tap on touch screens, with a link to jump to the note and a button to copy it. The popup widens to fit long notes without scrollbars. A mouse click or Enter still jumps to the note.

### Fixed

- Substack and LaTeXML footnotes are no longer lost or garbled when extracting an article.

- Table copy (CSV and TSV): text starting with `+` or `-` followed by digits, such as `+1+2`, now gets an apostrophe too. A cell that is just a number is left alone.
- Typography: a dash pair is no longer split by an abbreviation such as «Sr.» or «Dr.» inside it.
- Typography: the space before the colon of a ratio such as «3 : 1» is kept.
- French typography: punctuation right after inline code now gets its narrow space.
- Citation: a title or role after a comma, such as «PhD», «Jr.» or «redactora», is no longer read as another author.
- Copying a fragment no longer includes the copy icons of tables and equations.

## [0.18.0] - 2026-12-28

### Added

- Copy icons next to each data table: CSV, CSV with semicolons (for spreadsheets set to Spanish) or TSV. Merged cells repeat as empty cells, as in Markdown. Text starting with `=`, `@`, `+` or `-` followed by a letter gets an apostrophe, so a spreadsheet reads it as text and does not run it as a formula.
- Copy icons next to each equation: LaTeX or Markdown formula. This includes the equations that arXiv's HTML lays out as tables, and display formulas from other sites.
- A panel under the article lists its tables, equations and links, with each link's host. The links can be copied as a Markdown list. Notes inside the article and non-web links are left out.

### Changed

- Typography: a non-breaking space joins nouns such as «siglo», «año», «tomo» or «capítulo» to their number or Roman numeral («siglo XX»), and Chapter, Page or Table in English.
- Typography: more abbreviations stay with the word that follows them, such as «Ud.», «Lic.», «Ing.» and «ed.» in Spanish, and «Jr.», «Gen.» and «Vol.» in English.
- In print, paragraphs avoid leaving a single line at the top or bottom of a page. Hyphenation stops after two consecutive hyphenated lines.

## [0.17.0] - 2026-12-27

### Added

- Displayed formulas are centred with room around them; the equation tables of arXiv HTML show as formulas with their number on the right, not as data tables.
- On arXiv HTML pages (and other LaTeXML output, such as ar5iv), authorship and date come from the paper itself instead of the affiliation address.
- Citations read the academic metadata of journals and repositories (`citation_*` tags): authors, journal, volume, issue, pages, date and DOI. The Markdown export includes the journal and the DOI.
- Estimated reading time and difficulty under the byline (INFLESZ for Spanish, Flesch for English, LIX for other European languages), with a tooltip explaining that it is an estimate. Computed on your device.

### Fixed

- Tables that arXiv's HTML lays out inside a paragraph are no longer flattened into running text.
- Tables with a header row are no longer dropped from arXiv's HTML, leaving only their caption.
- Figures that are SVG files, as in arXiv's HTML, are no longer lost.
- Tables narrower than the text column are centred.

## [0.16.0] - 2026-12-27

### Added

- Settings → Advanced can show, read-only, the built-in site rules and the reader's own CSS.

## [0.15.0] - 2026-12-27

### Changed

- New icon: an open book with Spanish quotation marks.

## [0.14.0] - 2026-12-27

### Added

- Firefox and LibreWolf now update ReadBetter from GitHub releases. Install this version by hand once; later ones arrive on their own if the browser allows it. Chrome is not affected.

## [0.13.2] - 2026-12-27

### Fixed

- On Xataka and its sister sites, "Images" now hides the article pictures and their captions, and menus and sign-in forms no longer slip into the text.

## [0.13.1] - 2026-12-27

### Fixed

- "Reset settings" no longer erases your tags.
- A note is no longer lost when copying it fails: the dialog opens again with the text.
- A page with a box styled like Firefox's blocked-content notice no longer fails to open in the reader.

## [0.13.0] - 2026-12-27

### Changed

- Long article titles use the full width of the text column instead of being split into lines of similar length.
- The author line is set in small caps, with more space around it.
- A line with only asterisks or bullets (`***`, `• • •`) is shown as a section divider.

### Fixed

- Embeds blocked by Firefox or LibreWolf (X, Instagram, TikTok…) no longer leave a "blocked content" notice in the article; their text is kept as a quote.
- In Chrome, the last line of a justified paragraph is no longer stretched across the whole column.

## [0.12.0] - 2026-12-26

### Added

- An optional setting, off by default, shows up to five keywords from the article as badges below the title, most relevant first, and adds them to the exported `tags`. It works for Spanish and English and runs entirely in the browser.

### Fixed

- Birth and death years in library catalogue names, such as those from Project Gutenberg ("Hobbes, Thomas, 1588-1679"), are no longer taken for authors.
- Repeated tags are exported only once, even if their capitalisation differs.

## [0.11.0] - 2026-12-26

### Added

- An Images button in the toolbar hides the article's images and videos, with their captions. Hidden images are left out when you copy, export or print. Images inside a sentence, such as formulas or icons, stay. Every article opens with its images shown.
- Exported Markdown includes `displayName`, the title as shown in the reader, which SilverBullet uses when searching for the page and in some links.

### Changed

- Toolbar buttons show icons instead of text on every screen size. Their names remain as tooltips and for screen readers.

## [0.10.0] - 2026-12-26

### Added

- Firefox for Android (142 or later) is declared as supported.

### Changed

- On narrow screens the toolbar fits on one line, so menus no longer cover it.
- On touch screens the excerpt buttons sit further from the selection, clear of its handles.

## [0.9.1] - 2026-12-25

### Fixed

- Formulas no longer show their TeX source next to them, and are exported to Markdown as TeX when the page provides it.
- Changing a setting no longer freezes other open readers with long articles: they only recompose the text when the setting affects it.
- Spanish dialogue that opens with an ellipsis ("- ...") gets its dash.
- A middle initial is no longer taken for a surname in citations ("Silvia R. Pontevedra").
- The toolbar button closes a reader that has no history, such as a duplicated tab, by opening the original page.
- Line breaks in the site name no longer reach the citation.

## [0.9.0] - 2026-12-25

### Added

- An "Advanced" dialog, opened from the settings, with your own CSS for the reader and your own site rules. Invalid rules are reported and not saved. Adding `#safe` to the reader's address loads it without your CSS. "Reset settings" keeps both.

### Fixed

- Closing the reader after following a footnote or any other link within the article now returns to the original page.
- BibTeX citations escape `^` and `~`.

## [0.8.0] - 2026-12-25

### Added

- Per-site clean-up rules, applied by domain before the article is extracted.

### Changed

- Image captions are centred below the image, and images have more space around them.

### Fixed

- Highlights made by other readers on Medium no longer appear as yellow text, including on publications with their own domain. The reading time, the author's photo and the "Press enter or click to view image" hints are removed too.
- Video titles and durations no longer appear as loose text in El País articles.

## [0.7.0] - 2026-12-25

### Added

- Line width, line height and paragraph spacing can be set as the default for the language of the text. Other languages keep the general values or their own.

### Fixed

- The paragraph spacing slider showed a wrong value on opening when the spacing was automatic.

## [0.6.0] - 2026-12-25

### Added

- Matte versions of the five light themes, with a dimmer background and WCAG AA text contrast.

## [0.5.0] - 2026-12-25

### Added

- Copy an excerpt with frontmatter, your own note and the citation, ready for Obsidian, SilverBullet and similar apps.
- Frontmatter includes the license declared by the page, whether the text is complete or an excerpt, whether its typography was corrected, and the tags you choose in Settings.
- Changelog, contributing guide, code of conduct, security and privacy policies, and issue and pull request templates.

### Changed

- Pages that declare themselves as paid content can only be copied as excerpts.
- Unit tests use jsdom instead of linkedom, whose `domutils` dependency had known vulnerabilities. The extension itself is unaffected.
- Development now requires Node 22.12 or later.

### Security

- Exported Markdown neutralizes `${…}`, which SilverBullet would run as code.

## [0.4.1] - 2026-12-25

### Fixed

- Embedded videos with protocol-relative addresses were dropped; they now become links. A malformed address no longer leaves the reader blank.
- When in-memory storage is full, older articles are discarded and, if that is not enough, the toolbar button shows a warning instead of doing nothing.
- `<data>`, `<ruby>` and `<nobr>` no longer split a paragraph and create false dialogue dashes.
- A byline containing the site name is no longer turned into "Surname, Name".
- A reader in the background now picks up settings changed in another one instead of overwriting them.
- A hyphen between years becomes a range dash only if the second year is greater.
- The space before `:)` and `;)` is kept.

## [0.4.0] - 2026-12-24

### Added

- Export the article to Markdown (copy or download).
- Copy an excerpt together with its citation.

## [0.3.0] - 2026-12-24

### Added

- Remember the language of a site.
- Warning when the text does not seem to be in its declared language.
- Highlight every correction or show the original text.

## [0.2.0] - 2026-12-24

### Added

- Citation of the article in APA 7, MLA 9, Chicago, ISO 690 or BibTeX.

## [0.1.2] - 2026-12-24

### Added

- GPL-3.0-or-later license and ethical source statement, both shipped with the extension.

### Changed

- The signing script reads credentials from the environment, `~/.readbetter.env` or `.env`.

## [0.1.1] - 2026-12-24

### Added

- Store listing metadata and a guided signing script.
- Project home page in the manifest.

### Changed

- Minimum Firefox version raised to 142.

## [0.1.0] - 2026-12-24

### Added

- Reader mode for Firefox, LibreWolf and Chrome with themes, bundled typefaces and language-aware typography.
- Paragraph spacing setting.
