# Chile: zonas de sacrificio y el derrame del Mapocho

[![Recorrido por los mapas 3D: la galería, Quintero con su cronología y el río Mapocho](docs/demo.gif)](https://theguaz.com/zonas-de-sacrificio/)

Mapas 3D para recorrer en el tiempo las zonas de sacrificio de Chile y el derrame de 2026 en el río Mapocho, con las fuentes a la vista. En vivo: **https://theguaz.com/zonas-de-sacrificio/**

Lo hice desde Holanda, con ayuda de IA. Si ves un error, avísame: abre un *issue* o manda un *pull request*.

*English below.*

## Correrlo en tu equipo

Necesitas Python 3.9 o más. No hay dependencias que instalar.

```bash
python3 -I tools/get_data.py
```

```bash
python3 -m http.server 8821 --directory site
```

Abre http://localhost:8821/ (con `?lang=en` queda en inglés).

## La data

Este repo tiene el código, las herramientas y las guías. **La data no está aquí.** `tools/get_data.py` baja la misma que usa el sitio publicado (unos 5 MB: relieve, líneas del mapa, cronologías y textos) a `site/assets/`, que git ignora.

- No pisa lo que ya tienes. Para volver a la versión publicada: `python3 -I tools/get_data.py --force`.
- Para sumar o corregir hitos: `contrib/`, explicado en [CONTRIBUTING.md](CONTRIBUTING.md).

## Qué hay

| Carpeta o archivo | Qué es |
|---|---|
| `site/` | El sitio: HTML, CSS y JavaScript, con Three.js incluido |
| `contrib/` | Hitos y correcciones que la gente aporta |
| `tools/get_data.py` | Baja la data publicada |
| `tools/apply_contrib.py` | Valida `contrib/` y lo suma a tu data |
| `tools/fetch_zones.py`, `tools/build_zones.py` | Rehacen el relieve de cada zona desde OpenStreetMap y AWS Terrain Tiles |
| `tools/build.py` | Cómo se armó el mapa del Mapocho (sus insumos crudos no se bajan) |
| `tools/build_chronology.py` | Arma la cronología del Mapocho |
| `tools/build_guide.py` | Convierte las guías en páginas |
| `GUIA-DE-ACCION.md`, `ACTION-GUIDE.md` | Qué hacer frente al derrame |
| `DENUNCIAR.md`, `REPORT.md` | Cómo denunciar contaminación |

## Límites

- El color y el avance del río ilustran las fases informadas. No son una pluma medida.
- El humo y los halos muestran que una fuente está funcionando. No miden contaminación ni viento.
- Algunos puntos son referenciales (una comuna o un tramo de río, no el lugar exacto).
- Las fuentes se juntaron con búsqueda automatizada y no todas las ha leído una persona. Abre cada una antes de citarla.
- La data tiene fecha de corte; aparece en cada ficha.

## Créditos y licencia

- El código está bajo licencia [MIT](LICENSE).
- La estética sigue a [Paper Terrain](https://github.com/alexanderchen/paper-terrain) de Alexander Chen (MIT, en `site/vendor/`).
- [Three.js](https://threejs.org) (MIT).
- Tipografía [Fraunces](https://fonts.google.com/specimen/Fraunces) (SIL OFL), cargada desde Google Fonts.
- Mapa © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL). Relieve: AWS Terrain Tiles.
- La data que baja `get_data.py` no forma parte de este repo ni de su licencia.

---

## English

3D maps to move through time across Chile's "sacrifice zones" and the 2026 spill into Santiago's Mapocho river, with every source in view.

```bash
python3 -I tools/get_data.py
python3 -m http.server 8821 --directory site
```

The repository holds code, tools and guides, not data: the first command downloads the data of the published site into `site/assets/`. To add or correct milestones, see [CONTRIBUTING.md](CONTRIBUTING.md). Code is MIT licensed.
