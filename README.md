# Banana themes

Color themes for [Banana](https://github.com/banana-music/banana). Banana lists them under Settings > Appearance > Theme gallery. The gallery comes with the next Banana version.

<p><img src="themes/harbor/preview.svg" width="240" alt="Harbor"> <img src="themes/grove/preview.svg" width="240" alt="Grove"> <img src="themes/porcelain/preview.svg" width="240" alt="Porcelain"></p>

## Add your theme

1. Make and try the theme on your PC first. [How to make a color theme](https://github.com/banana-music/banana/blob/main/docs/themes.md) lists every color.
2. Fork this repository and copy your folder to `themes/<id>/`. It holds your `theme.json`.
3. With [Node.js](https://nodejs.org) 22 or later, run `node tools/previews.mjs` to draw `preview.svg`, then `node tools/check.mjs`.
4. Open a pull request. A maintainer looks at it, and once it is merged the theme is in the gallery.

The check refuses a theme Banana would refuse, such as one with text that is hard to read or a switch that can't be seen, and says which color to change. On top of that:

- The folder holds `theme.json` and `preview.svg`, nothing else.
- `version` is numbers with dots, such as `1.0.0`. Raise it whenever you change the theme, so people are offered the update.
- The name is not already taken.

## License

Everything here is [CC0 1.0](LICENSE). By opening a pull request you give your theme to everyone: anyone may use, copy and change it, for any purpose, without asking or naming you. Banana still shows the `author` you wrote. Only send colors you are free to give away, and do not use a company's or a product's name for a theme.

## Releases

A merge to `main` that changes a theme publishes `themes.json`, every theme in one file, as the latest release. Banana reads only that file. It can give colors to a fixed list of variables and nothing more, and Banana checks every theme again before it writes it.
