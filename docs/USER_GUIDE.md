# Ereader Studio: user guide

Words in **bold** are written on the screen exactly like this. Folders and file names look like `/Books`.

## Contents

- [The page at a glance](#the-page-at-a-glance)
- [Choose your reader](#choose-your-reader)
- [Convert files](#convert-files)
  - [Steps](#convert-files-step-by-step)
  - [Look at a page](#look-at-a-page)
  - [Choose and arrange pages](#choose-and-arrange-pages)
  - [Text books](#text-books)
  - [Settings: Save as](#settings-save-as)
  - [Settings: Pages](#settings-pages)
  - [Settings: Picture](#settings-picture)
  - [Settings: Title](#settings-title)
  - [Which settings for which book](#which-settings-for-which-book)
- [Wallpaper](#wallpaper)
  - [Steps](#wallpaper-step-by-step)
  - [Settings: Framing](#settings-framing)
  - [Settings: Grays](#settings-grays)
  - [Settings: Text](#settings-text)
  - [Settings: Save as, for wallpapers](#settings-save-as-for-wallpapers)
- [Font pack](#font-pack)
  - [Do you need one?](#do-you-need-one)
  - [Steps](#font-pack-step-by-step)
  - [Letters](#letters)
  - [Chinese, Japanese and Korean: watch the memory](#chinese-japanese-and-korean-watch-the-memory)
- [Copy the result to the reader](#copy-the-result-to-the-reader)
- [Problems and answers](#problems-and-answers)
- [Use with the keyboard](#use-with-the-keyboard)

## The page at a glance

![The start page: what the tool does, the button for choosing files, and a picture of the result](images/start.png)

Each tool starts with a page like this. Press its button, or drop files anywhere on the page. As soon as there is a file, you see this:

- Top: the three tools, **Convert files**, **Wallpaper** and **Font pack**, then the **Reader**, then a button for the light or dark theme.
- Left: your files or pictures.
- Middle: the page or picture you work on.
- Right: settings, in groups. The usual ones show first. Rare ones are folded behind a line with an arrow, such as **More page settings**.
- Bottom: what will be made, and the main button.

You can still drop more files anywhere on the page. On a phone or in a narrow window the parts stand below each other, the tools are called **Files**, **Wallpaper** and **Font**, and the buttons above the page show only signs.

![The page on a phone: the page picture on top, its settings below](images/phone.png)

The page does not keep your files. If you close or reload it, the list is empty again. Only the choice of the light or dark theme is remembered.

![The same page in the dark theme](images/dark-theme.png)

## Choose your reader

Choose the reader at the top first. Pages and wallpapers are then made with the exact number of pixels of its screen. The choice also switches on the file type that suits it. Nothing else changes the file type: adding files does not.

| In the list | Screen, upright | File type switched on |
| :--- | :--- | :--- |
| **Metalio E-Ink 4 Plus, Skelfih Reader** | 684 × 1216 | EPUB |
| **Metalio E-Ink 4 Plus, stock firmware** | 684 × 1216 | `.xtch` |
| **Xteink X4, 480×800** | 480 × 800 | `.xtch` |
| **Xteink X3, 528×792** | 528 × 792 | `.xtch` |
| **Boox Palma / Palma 2, 824×1648** | 824 × 1648 | EPUB |
| **Kindle Paperwhite, 1236×1648** | 1236 × 1648 | EPUB |
| **Kobo Clara / Libra, 1072×1448** | 1072 × 1448 | EPUB |
| **Other screen** | you type it | EPUB |

**Which firmware is on my Metalio?** The firmware is the software of the reader.

- Choose **Skelfih Reader** if you installed Skelfih Reader. It opens EPUB and shows these pages pixel for pixel, in 16 grays. It cannot open `.xtch` or `.xtc`.
- Choose **Stock firmware** if you never changed anything: it is the software the reader came with. It opens `.xtch`, in 4 grays.

You find the same choice under **Save as**, with a short explanation.

For **Other screen**, type **Width, pixels**, **Height, pixels** (each 120 to 4096) and **Pixels per inch** (72 to 600) on the left. The size is the one of the reader held upright.

## Convert files

Makes comics, scans and picture files fit the screen of your reader.

![Convert files: the list on the left, a page with original and reader side by side, settings on the right](images/convert-files.png)

**What goes in:** PDF, CBZ, ZIP with pictures, EPUB, XTC, XTCH, and loose pictures (PNG, JPG, WebP, GIF, BMP, AVIF). Loose pictures that you add together become one comic, in the order of their names. Folders inside a CBZ or ZIP become chapters.

**What comes out:** EPUB with fixed pages, `.xtch` (4 grays) or `.xtc` (black and white).

### Convert files, step by step

1. Choose your **Reader** at the top.
2. Press **Choose files**, or drop your files on the page. More files: **Add files**.
3. Wait until the pages are read. The list on the left then shows how many pages the file has.
4. Look at a few pages in the middle. Under **Pages**, check **Reading direction**. The start value is **Right to left**, for manga.
5. If the picture is too light, too dark or has a gray background, open **Picture**.
6. Press **Convert 1 file**. The number is the number of files that are ready.
7. When you read **Your file is ready**, press **Download**. For several files you can press **Download all as one .zip** and unpack that file on your computer.
8. [Copy the result to the reader](#copy-the-result-to-the-reader).

![The finished file at the bottom of the page, with its download button](images/convert-finished.png)

While files are being converted you see the page in work and how far it is. **Cancel** stops. Files that are already finished stay ready for download. If one file fails, the others are still made.

### Look at a page

- **One page** shows a single page. The arrows go to the page before or after it; the small pictures on the left open any page.
- **Compare** puts the original on the left (**Original**) and the finished page on the right (**Reader**), with a line between them. Drag the line.
- **Real size** shows one pixel of the reader as one pixel of your screen. Use it to judge fine dots. Otherwise the page is made smaller to fit, and dots can look like stripes.
- **Frame** draws the reader around the page.
- If a page is cut in parts, you choose the part below it, for example **Right half** or **Left half**.
- If both file types are on, you choose there which of the two files you see.

If you hold the reader on its side, the page is shown the way you read it. In the file it may be stored turned; see **Turn the pages in the file** below.

### Choose and arrange pages

![All pages of a comic in a grid; a double page shows where it will be cut](images/convert-all-pages.png)

1. Press **All pages** above the page.
2. Take away the tick under a page to leave it out. Or type page numbers such as `1-10, 15` under **Keep only pages** and press **Apply**. **Keep all** and **Keep none** change all pages at once.
3. To move a page, drag it, or use its arrow buttons.
4. The round arrow turns a page by a quarter turn. The bookmark makes it the cover. The cover always becomes the first page.
5. Dashed lines show where a page will be cut. The numbers show the reading order.
6. **Show the reader** only changes how the pages are shown here: **Upright** or **On its side**.
7. Press **One page** to go back.

### Text books

An EPUB with running text (a novel, not a comic) is opened as a text book. Its letters and layout stay as they are. You can change its title and details, the reading direction, and which chapters it has, in which order. It can only be saved as EPUB.

Check the reading direction. It starts with **Right to left**, also for text books. Then you see the note **This book will open from right to left, like manga.** Press **Read left to right** for books in English and most other languages. This changes the direction for all files in the list.

### Settings: Save as

All settings count for all files in the list. Only the title, the details and the choice of pages belong to one file. **Reset all settings** brings back the start values.

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Firmware on your Metalio** | **Skelfih Reader** | Only for the Metalio. See [Choose your reader](#choose-your-reader). |
| **File type** | the one of your reader | **EPUB**, `.xtch`, or both. Change it only if you need the file for another reader too. |
| **Pictures in the EPUB** | **16 grays, usual for e-ink** | Fewer grays make smaller files. **Full color** keeps the colors, for color screens; the tone settings then do nothing. |
| **Grays in the .xtch file** | **4 grays** | **Black and white** makes an `.xtc` file. It is smaller, but gray areas become dots of black and white. |
| **Copy .xtc and .xtch pages exactly** | on | Shows only if you add an XTC or XTCH file and save as EPUB. Keeps every pixel. Turn it off to fit the pages to another screen. |

Under **More about the file**:

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Picture format in the EPUB** | **PNG** | **JPEG** can be smaller for photos in full color, but it is not exact. |
| **JPEG quality** | 90% | Shows only with JPEG. 60% to 100%. Lower is smaller and less clear. |
| **Show the pages while converting** | on | Turn it off if you do not want to see each page. |

### Settings: Pages

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **How you hold the reader** | **Upright** | **On its side** makes pages for a wide screen. Good for small print, together with cutting the pages. |
| **Turn the pages in the file** | **Clockwise** | Shows only on its side. Pages are stored turned, so that a reader that only shows upright pages can show them. Choose **Counter-clockwise** if the text is upside down for you, **Do not turn** if your reader turns pages by itself. |
| **Keep the cover upright** | on | Shows only on its side. The cover stays one whole upright page. |
| **Reading direction** | **Right to left** | **Left to right** for western comics and most books. It sets the order of cut pages and the direction in the file. |
| **Split double pages** | on | A page that is wider than high becomes two pages. |
| **Also keep the whole double page** | off | Puts the whole double page before its two halves. |

Under **More page settings**:

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Cut every page, for larger text** | **No** | **In 2 parts** or **In 3 parts** makes the text larger. You turn pages more often. |
| **Overlap between the parts** | 12% | Shows only if pages are cut. 0% to 30%. More overlap keeps lines and speech bubbles whole in one of the parts. |
| **Webtoon or long strip** | off | Turn it on for very tall pictures that you scroll on a phone. They are cut into pages as high as the screen. |
| **Fit on the screen** | **Whole page** | **Fill the screen** uses the whole screen, but can cut the edges. |
| **Empty space around the page** | **White** | **Black** suits comics with black page edges. |

### Settings: Picture

These settings change only the reader side of the picture, so you can compare.

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Contrast** | +12 | More makes dark parts darker and light parts lighter. Less if details in dark parts are lost. |
| **Brightness** | 0 | More if the whole page is too dark on your reader. |
| **Clean the paper** | on | Makes gray or yellow paper white and blacks darker. Turn it off for soft drawings and photos that lose their light tones. |
| **Cut off empty margins** | on | Cuts white or black margins, so the drawing or text becomes as large as possible. Turn it off if you want the margins. |

Under **Fine tuning**:

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Sharpen lines** | 15% | More for soft scans. Too much makes gray areas noisy. |
| **Middle grays (gamma)** | 1.00 | Above 1 makes middle grays lighter, below 1 darker. Black and white stay. |
| **Dots for in-between grays (dithering)** | **Atkinson: clean lines, best for comics** | How grays that the file cannot hold are made of dots. **Floyd-Steinberg: smooth, best for photos** for photos. **None: hard edges** for pages with only black text. |
| **How much counts as an empty margin** | 20 | 5 to 60. Higher if gray or dirty margins are not cut off. Lower if parts of the page are cut off. |
| **White on black** | off | Swaps black and white. |

### Settings: Title

The title and details of the open file. They are saved inside the new file; your own file does not change.

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Title** | from the file, or its name | Also becomes the name of the new file. |
| **Author** | from the file, or empty | You can leave it empty. |
| **Publisher**, under **More details** | from the file, or Ereader Studio | Rarely needed. |
| **Language**, under **More details** | from the file, or en-US | A language code such as `en` or `ja`. |

### Which settings for which book

- Manga: the start values are made for it.
- Western comic: **Reading direction**: **Left to right**.
- Webtoon: **Left to right**, and **Webtoon or long strip** on.
- Scanned book in PDF: **Left to right**, and **Split double pages** on if one PDF page shows two book pages.
- Small print: **On its side**, and **In 2 parts** or **In 3 parts**.

A PDF becomes pictures of its pages. The letters cannot be made larger on the reader, and you cannot search in them.

## Wallpaper

Makes a picture for the sleep screen of your reader.

![Wallpaper: three pictures on the left, the picture on the reader in gray, the framing settings on the right](images/wallpaper.png)

**What goes in:** PNG, JPG, WebP, BMP, GIF, AVIF, one or many. **What comes out:** BMP or PNG with the exact size of the screen.

### Wallpaper, step by step

1. Choose your **Reader** at the top.
2. Press **Choose pictures**, or drop your pictures on the page. More pictures: **Add pictures**.
3. Drag the picture in the middle until the right part shows, with the mouse or your finger. Change its size with **Zoom**.
4. Each picture has its own framing. To use the same for all, press **Use this framing for all 3** (the number is the number of your pictures).
5. Look at the grays. **Real size** shows the exact pixels. **Like paper** makes black and white softer, as on paper; it changes only this view, not the file.
6. Press **Save as .bmp**. With several pictures the button is called **Save 3 pictures (.zip)**, and you get one ZIP file.
7. [Copy the result to the reader](#copy-the-result-to-the-reader).

### Settings: Framing

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Size** | **Fill** | **Whole picture** shows everything, with empty space beside it. **Stretch** changes the shape of the picture to fit. |
| **Turn left**, **Turn right** | not turned | A quarter turn. |
| **Zoom** | 100% | 25% to 400%. Ctrl and the mouse wheel do the same on the picture. |
| **Move the picture** | in the middle | Four arrow buttons, 10 pixels each. Or drag the picture. |
| **Reset the framing** | | Turn, zoom, position and crop of this picture as at the start. |

Under **Crop, edges, color behind**:

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Crop the top**, **Crop the bottom**, **Crop the left side**, **Crop the right side** | 0% | Cuts up to 45% from each side before the picture is fitted. |
| **Hold the picture at** | center | At which edge or corner of the screen the picture sits. |
| **Color behind the picture** | **White** | Shows where the picture does not cover the screen. **Other** opens all colors. With **Whole picture** this setting stands higher up. |

### Settings: Grays

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Grays** | 16 | 2, 4, 16 or 256. Take the number your reader can show; 16 is usual for e-ink. |
| **Keep the original light and dark** | on | Turn it off to get **Contrast**, **Brightness** and **Middle grays (gamma)**, which start at 0, 0 and 1.00. |

Under **Dots, white on black, color screen**:

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Dots for in-between grays (dithering)** | **Atkinson: clean lines, best for comics** | Try **Floyd-Steinberg: smooth, best for photos** if a photo loses soft tones. |
| **White on black** | off | Swaps light and dark. |
| **Screen of the reader** | **Black and white** | **Color** only for a reader with a color screen. |

### Settings: Text

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Write a line of text on the picture** | off | For example your phone number for the finder. |
| **Text** | empty | One line. Without text there is no bar. |
| **Place** | **Bottom** | **Bottom** or **Top**. |
| **Bar behind the text** | **White** | **White** or **Black**. |

### Settings: Save as, for wallpapers

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **How the reader is held** | **Upright** | **On its side** makes a wide picture. |
| **File type** | **BMP** | **PNG** is smaller. Take the type your reader accepts. |
| **Colors in the BMP** | **24-bit** | Shows only with BMP. **8-bit** is a smaller gray file. **1-bit** has only black and white; then also set **Grays** to 2, so that the preview is right. |
| **Start of the file names** | empty | Shows only with several pictures. With `wallpaper_` the files are called `wallpaper_01.bmp`, `wallpaper_02.bmp` and so on. |

## Font pack

Turns a font into a file for Skelfih Reader in which every letter is already drawn at the nine reading sizes. Pages then open and turn without any font work on the reader. Other readers and the stock firmware of the Metalio cannot use this file.

![Font pack: the finished font shown as sample text, with the steps for copying it to the card](images/font-pack.png)

### Do you need one?

- For English, Russian, Greek, Georgian or Armenian: no. Copy the `.ttf` or `.otf` file to `/Fonts` on the card and choose it on the reader in **Settings → Reading font**.
- For Chinese, Japanese, Korean and other large sets of letters: yes.

### Font pack, step by step

1. Open **Font pack** and press **Choose a font**. It can be a TTF, OTF or WOFF file. Use only fonts whose license allows it.
2. Under **Letters**, tick only the languages you read.
3. Look at the table **Sizes and memory**. If a size is marked **large**, read [the part about memory](#chinese-japanese-and-korean-watch-the-memory).
4. Change **Name on the e-reader** if you like. This is the name you will see on the reader.
5. Press **Build font pack**. **Cancel** stops.
6. Look at **Sample text** in the size you read with. A light box is a letter that the font does not have.
7. Press the download button. It shows the name and the size of the file, which ends in `.sfont`.
8. Follow the steps under **Copy to the card**.

![Font pack before building: a table with letters and memory for each size](images/font-pack-sizes.png)

### Letters

| Setting | Start value | What it does and when to change it |
| :--- | :--- | :--- |
| **Latin, Greek, Cyrillic, Georgian, Armenian** | always in | As far as the font has them, with punctuation, currency signs and arrows. |
| **More symbols** | off | Lines, blocks and small pictures. |
| **Japanese kana** | off | Hiragana and katakana. Take it for every Japanese book. |
| **Japanese kanji — common** | off | 2,965 kanji. Take it for every Japanese book. |
| **Japanese kanji — more** | off | 3,390 rarer kanji. Only if you see missing letters. |
| **Chinese (Simplified) — common** | off | 3,755 characters. |
| **Chinese (Simplified) — more** | off | 3,008 rarer characters. Only if you see missing letters. |
| **Chinese (Traditional) — common** | off | 5,401 characters. |
| **Korean** | off | 2,350 syllables and the single letters. |
| **Extra Unicode ranges**, under **More letters by Unicode number** | empty | For single signs. Type their numbers, such as `U+266A` or `U+1F00-1FFF`, with commas or spaces between them. |

If the font lacks letters, the table says how many. The reader draws missing Latin and Greek letters and symbols with its own font. Vietnamese text then needs the Vietnamese language pack on the reader. Other letters need a font that has them.

### Chinese, Japanese and Korean: watch the memory

The reader loads one size at a time, the one you read with. Many letters at a large size need much memory. The app marks every size over 3 MB:

- Up to 3 MB: fine.
- Over 3 MB: pages turn more slowly.
- Much larger (6 MB in our measurement): the size does not open. The reader says so and uses its own font.

Only the size you read with matters. If 44 px is marked, but you read at 30 px, you can ignore the mark. Otherwise:

1. Tick fewer sets. The rarer sets need the most memory for the least use.
2. Or read at a smaller size.

As an example: a test font with the basic letters, **Japanese kana**, **Japanese kanji — common** and **Chinese (Simplified) — common** had 7,999 letters. It needed 2.4 MB at 30 px, 3.0 MB at 34 px and 4.8 MB at 44 px. Your font will differ; the table shows the values before you build.

## Copy the result to the reader

Unpack a ZIP file on your computer first.

**Skelfih Reader on the Metalio.** Put the microSD card into your computer and copy:

| What | Folder on the card | Then |
| :--- | :--- | :--- |
| Books (`.epub`) | `/Books` | Open the book on the reader. |
| Wallpapers (`.bmp`, `.png`) | `/Wallpapers` | Choose the picture on the reader in **Settings › Sleep screen**. The reader also opens JPG and GIF pictures. |
| Fonts (`.sfont`, `.ttf`, `.otf`) | `/Fonts` | **Settings → Reading font**. A font pack is marked PACK. |

**Kindle.** The app's list of readers names Send to Kindle and Calibre as ways to bring an EPUB to a Kindle.

**All other readers, and the stock firmware.** Copy the file the way you copy other books or pictures. The manual of your reader says which folder it wants. This guide does not name one, because we have not tried them.

## Problems and answers

### Messages when you add files

| Message | What it means and what to do |
| :--- | :--- |
| This kind of file cannot be converted. Use PDF, CBZ, ZIP, EPUB, XTC, XTCH, PNG or JPG. | Another type of file, for example DOCX or MOBI. Save it as PDF or EPUB in another program first. |
| This file is damaged, or it is not a real .cbz file. | The file is broken, or it has the wrong ending. (The ending in the message is the one of your file.) Get it again. A `.cbr` file that was only renamed does not work: unpack it and pack the pictures as ZIP. |
| This PDF is protected with a password. Remove the password first. | Open the PDF in a PDF program and save it without a password. |
| No comic images found inside "…". | The ZIP or CBZ has no pictures of a known type. |
| Failed to decode CBZ page image | One picture in the file, or a loose picture, is broken or of a type your browser cannot read. The whole file is left out. Unpack it, take the broken picture away and pack it again. |
| Encrypted zip are not supported | The ZIP has a password. Pack it again without one. |
| Multi-volumes zip are not supported | The ZIP is split into several files. Pack it again as one file. |
| Invalid EPUB: could not locate package .opf file. / Invalid EPUB: missing OPF at "…". | The EPUB is damaged or incomplete. Get it again. |
| No chapters or images found inside "…". / No readable image pages found inside "…". | The EPUB opens, but there is nothing in it that can be shown. |
| No pages found inside "…". | The XTC or XTCH file is empty. |
| Invalid XTC/XTCH file: smaller than 56-byte header. / Invalid XTC/XTCH file: page index table exceeds file bounds. / Invalid XTC/XTCH page …: payload exceeds file bounds. / Truncated XTC page blob (< 22 bytes) | The XTC or XTCH file is damaged or was not copied completely. |
| No supported image files found. | None of the pictures can be used. Use PNG or JPG. |
| This file could not be read. | No reason is known. Try the file in another program. |

### Messages about settings

| Message | What it means and what to do |
| :--- | :--- |
| Choose at least one file type. | Nothing can be made. Switch on **EPUB** or `.xtch` under **Save as**. |
| Skelfih Reader cannot open .xtch or .xtc files. Choose EPUB. | Press **Use EPUB only**. Or choose **Stock firmware** if you use that. |
| .xtch and .xtc files are made for Metalio (stock firmware) and Xteink readers. For …, choose EPUB. | Your reader does not suit this file type. Press **Use EPUB only**. |
| Text books can only be saved as EPUB, so it is left out. | Press **Also save EPUB**. (With several text books: so they are left out.) |
| 1 file left out | At the bottom. A damaged file, or a text book without EPUB. The list on the left or **Save as** gives the reason. |
| Type page numbers from 1 to 8, such as 1-3, 5. | The numbers you typed are not in the book. The second number is the last page of your book. |

### Messages while converting

| Message | What it means and what to do |
| :--- | :--- |
| "…" could not be converted. | This file failed; the reason stands behind it. The other files are still made. |
| Failed to decode "…" | The named picture inside the file is broken. Leave that page out under **All pages** and convert again. |
| Nothing could be converted | All files failed. Read the reasons below this line. |
| Stopped. No file was finished. | You pressed **Cancel** before the first file was ready. |
| This page could not be shown. | The page cannot be drawn. The reason stands behind it. Try another page; leave this one out if it is broken. |
| Failed to create 2D canvas context / Could not initialize 2D canvas context / Missing final 2D canvas context / Canvas encoding failed | The browser has no memory left for pictures. Close other tabs, reload the page, and convert fewer files at a time. |
| Missing CBZ entry index … / Missing image index … / Missing XTC page index … / Missing EPUB page index … / Missing EPUB image "…" / Missing OPF at "…" / Document "…" has no active loader handle. | The file is no longer complete in the page. Remove it, add it again, and convert. |

### Messages for wallpapers

| Message | What it means and what to do |
| :--- | :--- |
| … this file is not a picture this browser can read. Use PNG, JPG, WebP, BMP, GIF or AVIF. | The named file was not added. The others were. |
| This picture could not be read. / This picture could not be shown. | Remove the picture and add it again, or save it as PNG or JPG first. |
| Could not be saved: … | The named pictures failed; the others are in your download. Close other tabs and try again. |

### Messages for fonts

| Message | What it means and what to do |
| :--- | :--- |
| WOFF2 fonts cannot be read here. Use the .ttf or .otf version of the font. | Look for the TTF or OTF file of the font; most fonts have one. |
| Font collections (.ttc / .otc) cannot be read here. Use a single .ttf or .otf font. | The file holds several fonts. Take one single font file. |
| Could not read this font: … | The file is damaged or not a font. Get it again. |
| This font has no character map, so its letters cannot be found. | The font does not say which letter is which. Use another font. |
| Could not read the letters of this font. | The font is damaged. Use another one. |
| Not understood (ignored): … | A number under **Extra Unicode ranges** is written wrong. Write it like `U+266A`. |
| Sizes over 3.0 MB leave the e-reader little memory | See [the part about memory](#chinese-japanese-and-korean-watch-the-memory). |
| … very large letters (over 255 px) are left out at the largest size. | Normal for a few long signs. |
| Stopped. Nothing was built. | You pressed **Cancel**. |
| Could not build the font pack. / … px: more than 200000 letters / Font pack is too large | Choose fewer letters. |
| This browser cannot draw on a canvas. | Use another or a newer browser. |

Any other text about sizes or the pack, such as "Size 30 px is damaged" or "Not a font pack", means that the built file did not pass its own check. Nothing is offered for download then. Please report it with the name of the font.

### Other questions

**A book opens at the wrong end.** Change **Reading direction** and convert again.

**The page on the reader has stripes or a rough pattern.** The file was made for another screen size, so the reader changes its size. Choose the right **Reader** and convert again.

**The page looks striped here, but not on the reader.** The picture is made smaller to fit your window. Use **Real size**.

**The file is very large.** Choose fewer grays under **Pictures in the EPUB**, or leave out pages.

**Converting takes long.** All work is done by your own computer. 200 comic pages took about 25 seconds on the computer we used for testing. You can go on using the page meanwhile.

**The download does not start.** Allow downloads for this page in your browser.

## Use with the keyboard

- Tab goes to the next control, Shift and Tab to the one before. A blue line shows where you are.
- Enter or Space presses a button. Space sets a tick.
- The arrow keys choose between joined boxes, such as **Upright** and **On its side**, and move sliders.
- The line between **Original** and **Reader** is a slider too: go to it with Tab, then use the arrow keys.
- Pages, chapters and wallpapers are moved with their arrow buttons; you never have to drag.
- When converting starts or ends, the keyboard goes to the news at the bottom, so the next Tab reaches **Cancel** or **Download**.
