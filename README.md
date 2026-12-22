# Alex Zevin

[alexzevin.com](https://www.alexzevin.com/) is my personal site. I built it so visitors can skim my experience and education without a LinkedIn login, then head to GitHub or get in touch.

## Design details

The Profile and GitHub cards expand from their buttons and fold back into place when closed. Email unfolds into a letter. My favorite detail is the Austin, Texas postmark on the envelope.

- Native HTML dialogs return keyboard focus to the button that opened them.
- Visitors can reduce motion on the site or through their system settings.
- Profile and GitHub still work as direct links when JavaScript is unavailable.

## Run locally

GitHub Pages serves the HTML, CSS, and vanilla JavaScript directly. To preview the site, run this from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [localhost:8000](http://127.0.0.1:8000/).
