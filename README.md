# Visor astronómico

Galería de fotos nocturnas del cielo tomadas con el móvil, con los objetos identificados encima: estrellas, figuras del cielo, cúmulos, galaxias y planetas. Cada toma se abre en un visor con zoom, arrastre y enlaces a Wikipedia.

Hay dos versiones:

- **Primera versión** (raíz del sitio): el revelado original de las fotos.
- **v2** (carpeta `v2/`, en `/v2/`): las mismas tomas con el cielo realzado aparte del primer plano.

Es un sitio estático (HTML, CSS y JavaScript sin dependencias), exportado desde un artefacto de Claude.

## Verlo en local

```sh
python3 -m http.server 8000
```

y abrir http://localhost:8000 (o http://localhost:8000/v2/ para la v2).

## Despliegue

El flujo `.github/workflows/pages.yml` publica el sitio en GitHub Pages en cada push a `main`. Requiere que el repo sea público y que Pages esté configurado con **Source: GitHub Actions** (Settings → Pages).
