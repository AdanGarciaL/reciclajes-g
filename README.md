# ECO LÓGICA García

Sitio web público oficial de **ECO LÓGICA García**: compra de lógica de celular, RAM, laptop, tablet y componentes electrónicos para reciclaje responsable en México.

## Arquitectura del proyecto

El sitio está diseñado con arquitectura estática modular (HTML + CSS por capas + ES modules/scripts por componente), optimizada para carga rápida en móvil y escritorio, animaciones fluidas con GSAP/ScrollTrigger y despliegue directo en **Vercel** desde la rama `main`.

> **Administración directa por código:** Toda la información comercial (precios generales, tarifas por GB, sucursales, galería, cobertura, equipo y preguntas frecuentes) se actualiza directamente editando los archivos JSON dentro de `data/` y ejecutando los scripts de respaldo.

## Estructura principal

- `index.html`: portada principal con sliders interactivos, precios (Clasificación General y Detallado por GB), cotizador multi-lote, comparador de modalidades, mapa de cobertura, galería con visor fullscreen, FAQ y vista previa en vivo del Detector IC.
- `nosotros.html`: página "Quiénes somos" alimentada desde `data/team.json`.
- `aviso-privacidad.html`, `terminos.html`, `legal.css`, `legal.js`: páginas legales y sincronización de tema claro/oscuro.
- **Estilos modulares (`css/`):**
  - `css/base.css`: tokens oficiales de marca, tipografías, paleta claro/oscuro y utilidades base.
  - `css/layout.css`: navegación fija, barra de progreso superior, riel lateral de scroll, ticker de noticias, footer y barra sticky móvil.
  - `css/hero.css`: portada de alto impacto y slider hero interactivo con barra de progreso.
  - `css/sliders.css`: slider horizontal arrastrable de materiales, comparador interactivo General vs. por GB y carrusel con miniaturas.
  - `css/sections.css`: tarjetas de precios, pestañas por GB, calculadora multi-lote, línea de tiempo en 3 pasos, sucursales, mapa Leaflet, galería, FAQ y showcase 3D de la App Detector IC.
  - `css/kit.css`: superficies de vidrio, bordes reactivos al puntero, botones magnéticos y auroras.
  - `css/motion.css`: coreografía de animaciones de scroll, revelados direccionales y soporte `prefers-reduced-motion`.
  - `css/temporada.css` + `js/temporada.js`: decoración estacional.
  - `css/iconos.css` + `fonts/iconos.woff2`: recorte optimizado de Bootstrap Icons generado con `scripts/generar-iconos.js`.
- **Lógica modular (`js/`):**
  - `js/utils.js`: utilidades compartidas, formateadores, sanitización (`esc`) y animación numérica.
  - `js/data-store.js`: carga de `data/*.json` con timeout, validación y respaldo automático.
  - `js/fallbacks.js`: respaldo generado por `scripts/generar-fallbacks.js` (no editar a mano).
  - `js/components/navigation.js`: tema claro/oscuro, menú móvil, riel lateral de scroll, header compacto y aviso de almacenamiento local.
  - `js/components/sliders.js`: slider de portada, slider horizontal de materiales, comparador interactivo General vs. Por GB y carrusel de detalle con miniaturas.
  - `js/components/pricing-calc.js`: pestañas de precios General / Por GB, selector modal, ficha de material y cotizador express con constructor de lote multi-material.
  - `js/components/branches-map.js`: sucursales, filtros por estado y mapa interactivo Leaflet con enfoque por estado.
  - `js/components/gallery-faq.js`: galería filtrable, visor fullscreen `<dialog>`, acordeón FAQ, equipo y redes sociales.
  - `js/components/detector-preview.js`: probador interactivo del Detector IC y sincronización en nube.
  - `js/main.js`: orquestador principal y fallback `IntersectionObserver` para móvil.
  - `js/motion.js` y `js/ui.js`: animaciones GSAP/ScrollTrigger y efectos de puntero en escritorio.
- `logica/`: PWA independiente **Detector IC & Clasificador de Memorias** (`/logica/`).

## Cómo editar precios, sucursales o galería

1. Edita el archivo JSON correspondiente en `data/` (`prices.json`, `branches.json`, `gallery.json`, `coverage.json`, `faq.json`, `team.json`, `social.json`).
2. Regenera el respaldo estático y miniaturas/iconos cuando aplique:
   ```bash
   node scripts/generar-fallbacks.js
   node scripts/generar-miniaturas.js
   node scripts/generar-iconos.js
   ```
3. Para probar en local sin restricciones de `file://`:
   ```bash
   python -m http.server 8080
   # o
   npx serve .
   ```
4. Haz commit y push a `main` para publicar automáticamente en Vercel.
