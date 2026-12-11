# Visor astronómico · primera versión

Galería de fotos nocturnas del cielo tomadas con el móvil, con los objetos identificados encima: estrellas, figuras del cielo, cúmulos, galaxias y planetas. Cada toma se abre en un visor con zoom, arrastre y enlaces a Wikipedia.

Es un sitio estático (HTML, CSS y JavaScript sin dependencias), exportado desde un artefacto de Claude.

## Verlo en local

```sh
python3 -m http.server 8000
```

y abrir http://localhost:8000.

## Despliegue

El flujo `.github/workflows/pages.yml` publica el sitio en GitHub Pages en cada push a `main`. Requiere que el repo sea público y que Pages esté configurado con **Source: GitHub Actions** (Settings → Pages).
