# Cómo mejorar esto / How to improve this

## Sumar un hito

1. Baja la data: `python3 -I tools/get_data.py`.
2. Copia `contrib/_ejemplo.json` con otro nombre, por ejemplo `contrib/tiltil-relleno-2025.json`. Los archivos que empiezan con `_` se ignoran.
3. Aplica y mira el resultado: `python3 -I tools/apply_contrib.py`, y recarga el sitio.
4. Manda un *pull request* solo con tu archivo.

`place` es uno de: `quintero`, `huasco`, `coronel`, `tocopilla`, `mejillones`, `tiltil`, `mapocho`.

| Campo | Qué va |
|---|---|
| `date` | `AAAA`, `AAAA-MM`, `AAAA-MM-DD` o `AAAA-MM-DDTHH:MM`, según lo que diga la fuente |
| `title` | `{"es": …, "en": …}`, corto |
| `es`, `en` | Una o dos frases |
| `kind` | `industry`, `incident`, `health`, `official`, `legal`, `closure` o `community` |
| `status` | Qué tan firme es: `{"es": "Confirmado", "en": "Confirmed"}`, `Informado`, `Acusación`, `Presentado, sin fallo`… |
| `src` | `["Nombre y fecha", "https://…"]` |
| `at` (opcional) | `[longitud, latitud]`, dentro del mapa del lugar |
| `place` (opcional) | `{"es": …, "en": …}`, el nombre que acompaña al punto |

## Corregir un hito

Usa `replaces` con la fecha y el título en español que tiene hoy, y pon solo lo que cambia:

```json
{
  "place": "tiltil",
  "events": [
    { "replaces": {"date": "2025-03-15", "title": "Título que tiene hoy"},
      "es": "Texto corregido.", "en": "Corrected text." }
  ]
}
```

## Reglas

- Cada hecho lleva una fuente pública que se pueda abrir.
- Di solo lo que dice la fuente. Una denuncia o una formulación de cargos no es una condena: ponlo en `status`.
- Nada de datos personales de particulares, ni documentos privados.
- Sin etiquetas HTML en los textos.

Antes de mandar el *pull request*:

```bash
python3 -I tools/apply_contrib.py --check
```

El código y las guías (`*.md`) se mejoran con un *pull request* normal. Después de editar una guía: `python3 -I tools/build_guide.py "$PWD"`.

Lo que aportes queda bajo la misma licencia MIT del repo.

## English

Add a JSON file to `contrib/` (start from `contrib/_ejemplo.json`), run `python3 -I tools/apply_contrib.py`, check the site and open a pull request with just that file. To correct a milestone, use `replaces` with its current date and Spanish title and give only the fields that change. Every fact needs a public source; say only what the source says; no personal data about private people; no HTML. Contributions are accepted under the repository's MIT license.
