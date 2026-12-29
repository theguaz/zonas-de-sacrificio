"""Turn the Markdown guides (how to report, and the spill action guide) into pages of the site.

Usage: python3 -I tools/build_guide.py "$PWD"
Handles only what the guides use: headings, paragraphs, lists, tables, quotes, links and bold.
"""
import html
import pathlib
import re
import sys

PAGES = [
    (lang, {"source": source, "out": out, "other_url": other, **COMMON})
    for lang, source, out, other, COMMON in [
        (lang, source, out, other, {
            "es": {"home": "‹ Galería", "home_url": "./", "other": "English", "copy": "Copiar", "copied": "Copiado"},
            "en": {"home": "‹ Gallery", "home_url": "./?lang=en", "other": "Español", "copy": "Copy", "copied": "Copied"},
        }[lang])
        for lang, source, out, other in [
            ("es", "DENUNCIAR.md", "denunciar.html", "report.html"),
            ("en", "REPORT.md", "report.html", "denunciar.html"),
            ("es", "GUIA-DE-ACCION.md", "guia.html", "guide.html"),
            ("en", "ACTION-GUIDE.md", "guide.html", "guia.html"),
        ]
    ]
]

STYLE = """
body { margin: 0; background: var(--backdrop); background-attachment: fixed; color: var(--bg-ink); font: 16px/1.6 -apple-system, system-ui, sans-serif; }
nav { position: sticky; top: 0; z-index: 1; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 16px; }
nav .pal { margin-left: auto; }
nav a, button { background: var(--panel); color: var(--panel-ink); box-shadow: inset 0 0 0 1px var(--line); border: 0; border-radius: 7px; padding: 8px 12px; font: 12px ui-monospace, Menlo, monospace; text-decoration: none; cursor: pointer; }
main { max-width: 760px; margin: 0 auto 48px; background: var(--solid); color: var(--panel-ink); border: 1px solid var(--line); border-radius: 12px; padding: 28px clamp(18px, 5vw, 44px) 36px; box-shadow: 0 8px 30px rgba(40,34,26,.25); }
h1 { font: 600 34px/1.15 var(--serif); margin: 0 0 16px; }
h2 { font: 600 12px ui-monospace, Menlo, monospace; letter-spacing: .12em; text-transform: uppercase; opacity: .65; margin: 34px 0 10px; }
main a { color: var(--link); overflow-wrap: anywhere; }
.table { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 14px; }
th, td { text-align: left; vertical-align: top; border-bottom: 1px solid color-mix(in srgb, var(--panel-ink) 20%, transparent); padding: 8px 10px 8px 0; }
blockquote { margin: 12px 0; padding: 14px 18px; background: color-mix(in srgb, var(--panel-ink) 7%, transparent); border-left: 3px solid var(--accent); border-radius: 0 8px 8px 0; font-size: 15px; }
blockquote p { margin: 0 0 10px; }
li { margin: 4px 0; }
"""


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)",
                  lambda m: f'<a href="{m[2].replace(chr(34), "%22")}" target="_blank" rel="noopener">{m[1]}</a>', text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\[([^\]]+)\]\(([a-z]+\.html)\)", r'<a href="\2">\1</a>', text)
    return re.sub(r"(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])", r"<em>\1</em>", text)


def cells(row):
    return [c.strip() for c in row.strip().strip("|").split("|")]


def blocks(lines):
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
        elif m := re.match(r"(#{1,3}) (.*)", line):
            out.append(f"<h{len(m[1])}>{inline(m[2])}</h{len(m[1])}>")
            i += 1
        elif line.startswith(">"):
            quote = []
            while i < len(lines) and lines[i].startswith(">"):
                quote.append(lines[i][2:])
                i += 1
            out.append(f"<blockquote>{blocks(quote)}</blockquote>")
        elif line.startswith("|"):
            table = []
            while i < len(lines) and lines[i].startswith("|"):
                table.append(cells(lines[i]))
                i += 1
            head = "".join(f"<th>{inline(c)}</th>" for c in table[0])
            body = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in row) + "</tr>" for row in table[2:])
            out.append(f'<div class="table"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
        elif m := re.match(r"(-|\d+\.) ", line):
            tag, items = ("ul" if m[1] == "-" else "ol"), []
            while i < len(lines) and (n := re.match(r"(?:-|\d+\.) (.*)", lines[i])):
                items.append(f"<li>{inline(n[1])}</li>")
                i += 1
            out.append(f"<{tag}>{''.join(items)}</{tag}>")
        else:
            para = []
            while i < len(lines) and lines[i].strip() and not re.match(r"(#{1,3} |>|\||- |\d+\. )", lines[i]):
                para.append(lines[i])
                i += 1
            # the template headers ("To:", "Subject:") keep their own lines
            joiner = "<br>" if para[0].startswith("**") and len(para) > 1 else " "
            out.append(f"<p>{joiner.join(inline(p) for p in para)}</p>")
    return "\n".join(out)


def main(root):
    for lang, page in PAGES:
        lines = (root / page["source"]).read_text().split("\n")
        title = lines[0].lstrip("# ")
        script = ("for (const quote of document.querySelectorAll('blockquote')) {"
                  " const b = document.createElement('button'); b.textContent = '%s';"
                  " const text = quote.innerText;"
                  " b.onclick = () => navigator.clipboard.writeText(text).then(() => b.textContent = '%s');"
                  " quote.after(b); }" % (page["copy"], page["copied"]))
        (root / "site" / page["out"]).write_text(f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&display=swap">
<link rel="stylesheet" href="theme.css">
<style>{STYLE}</style>
</head>
<body>
<nav><a href="{page['home_url']}">{page['home']}</a><a href="{page['other_url']}">{page['other']}</a></nav>
<main>
{blocks(lines)}
</main>
<script>{script}</script>
<script type="module">import {{ mountPicker }} from './palette.js'; mountPicker(document.querySelector('nav'), () => '{lang}', document.querySelector('nav').lastElementChild);</script>
</body>
</html>
""")
        print(f"site/{page['out']}: from {page['source']}")


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]))
