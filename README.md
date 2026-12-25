# Ereader Studio

Ereader Studio is a web page that prepares comics, scans, pictures and fonts for e-ink readers. Every page it makes has the exact number of pixels of your reader's screen, in the grays the screen can show.

Open it here: **https://dividedbyzero44.github.io/ereader-studio/**

![Ereader Studio converting a comic: the original page and the page as the reader shows it, side by side](docs/images/convert-files.png)

There is nothing to install and no account. How to use everything, step by step: [User guide](docs/USER_GUIDE.md).

## The three tools

### Convert files

Fits comics and scans to your reader. You can leave out and move pages, cut double pages in two, clean gray paper, and compare every page with the original.

- In: PDF, CBZ, ZIP with pictures, EPUB, XTC, XTCH, PNG, JPG, WebP, GIF, BMP, AVIF
- Out: EPUB with fixed pages, `.xtch` (4 grays) or `.xtc` (black and white)

EPUB books with running text keep their letters and layout; there you can change the title, the reading direction and the chapters.

![All pages of a comic in a grid; a double page shows where it will be cut](docs/images/convert-all-pages.png)

### Wallpaper

Makes sleep screen pictures. Drag, zoom, turn and crop a picture, choose the number of grays, and see the result before you save it. Many pictures can be done together.

- In: PNG, JPG, WebP, BMP, GIF, AVIF
- Out: BMP or PNG; several pictures come as one ZIP

![A color picture shown as a gray wallpaper on the reader](docs/images/wallpaper.png)

### Font pack

Draws a font at all nine reading sizes of Skelfih Reader, a firmware for the Metalio E-Ink 4 Plus. You need it only for large sets of letters, such as Chinese, Japanese and Korean. The tool shows beforehand how much memory each size needs on the reader.

- In: TTF, OTF, WOFF
- Out: `.sfont`, for Skelfih Reader only

![A finished font pack with sample text and the steps for copying it to the card](docs/images/font-pack.png)

It also works on a phone and has a dark theme:

<img src="docs/images/phone.png" alt="Ereader Studio on a phone" width="200"> <img src="docs/images/dark-theme.png" alt="Ereader Studio in the dark theme" width="600">

## Supported readers

You choose the reader once. It sets the size and switches on the file type that suits it.

| Reader | Screen, upright | File type |
| :--- | :--- | :--- |
| Metalio E-Ink 4 Plus with Skelfih Reader | 684 × 1216 | EPUB, 16 grays |
| Metalio E-Ink 4 Plus with its stock firmware | 684 × 1216 | `.xtch`, 4 grays |
| Xteink X4 | 480 × 800 | `.xtch`, 4 grays |
| Xteink X3 | 528 × 792 | `.xtch`, 4 grays |
| Boox Palma / Palma 2 | 824 × 1648 | EPUB |
| Kindle Paperwhite | 1236 × 1648 | EPUB |
| Kobo Clara / Libra | 1072 × 1448 | EPUB |
| Any other screen, 120 to 4096 pixels per side | you type it | EPUB |

## Privacy

Your files are read and converted by your own browser. The program has no code that sends them anywhere, no accounts and no tracking. It stores one thing in your browser: whether you use the light or the dark theme. The page itself is loaded from GitHub Pages, so GitHub sees that you open it, as with every website.

## Known limits

- PDF pages become pictures. You cannot change the size of the letters on the reader or search in the text.
- A broken picture inside a CBZ or ZIP makes that whole file unusable. Other files in the list are not affected.
- PDFs with a password, WOFF2 fonts and font collections (`.ttc`) cannot be read. Copy protection is not removed.
- MOBI and CBR files are not supported.
- The page does not keep your files. After closing or reloading it, you add them again.
- The settings count for all files in the list. Only the title, the details and the choice of pages belong to one file.
- It was tested in Chrome. Other browsers may work, but have not been tried.

## Run and build it yourself

You need [Node.js](https://nodejs.org/) with npm.

```bash
npm install
npm run dev              # start it on your computer
npm test -- --run        # run the tests
npm run build            # check the types and build into dist/
```

How the code is organized, the file formats, the rules for the interface and how to publish: [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
