# X Demo

[Versión en español](#version-en-espanol)

<p align="center">
  <img src="docs/images/x-demo.png" alt="X Demo" width="290">
</p>

**Your ideas, on stage.** X Demo is an installable presentation editor that works online and offline. Its Spanish interface combines an office-style ribbon, a slide canvas, a local library and presenter notes. It follows the same approach as [X Note](https://github.com/sergioxdev1/x-note), with its own fuchsia and orange identity.

Built with React, TypeScript and Vite. Initial working release: **0.1.0**.

Try the app: **[x-demo.pixcomp.com](https://x-demo.pixcomp.com/)**.

![X Demo presentation editor](docs/images/editor.png)

## Getting started

Use an up-to-date **Node.js 22 LTS (22.13 or later)** and npm.

```sh
git clone https://github.com/sergioxdev1/x-demo.git
cd x-demo
npm ci
npm run dev
```

To test the PWA and offline use:

```sh
npm run build
npm run preview
```

Open the localhost address printed by Vite. Development mode does not register a service worker. No accounts, API keys, environment variables or backend are required.

## Features

- Named presentations, search, favorites, duplication and a recoverable trash bin. Permanent deletion requires confirmation.
- Automatic IndexedDB saving, pending/error indicators, retry and a warning before closing with unsaved changes.
- One editing tab at a time when Web Locks is available. Other tabs open read-only; close the editing tab and reload to take over. Browsers without Web Locks cannot prevent simultaneous edits.
- 16:9 slides with cover, content and blank layouts; add, duplicate, reorder and delete slides.
- Text boxes with font size, color, bold, italic and alignment; rectangles, ellipses and embedded local images.
- Drag to move, a corner resize handle, keyboard nudging, numeric position/size controls, centering and front/back ordering.
- Studio, Midnight and Sunrise themes, custom backgrounds and optional fade transitions.
- Up to 30 undo steps in the current editing session. Switching presentations clears the history.
- Speaker notes, presentation mode, keyboard navigation, timer, next-slide preview and optional fullscreen.
- HTTP/HTTPS element links, active in the presenter and HTML export.
- **Standalone HTML presentations** with embedded images, responsive slides, keyboard controls and slide fragments such as `#3`. Share the file or upload it to any static host. The viewer works without the editor or internet; external links still need connectivity.
- Basic **PPTX export** with text, shapes, images, links and notes. Print slides or save as PDF from the browser dialog.
- Editable `.xdemo` exports/imports and full-library backups including the trash. Imports use new identifiers and never overwrite existing presentations. Imported trash items become active presentations.

## Installation and offline use

1. Serve `dist/` over **HTTPS**, or use production preview on **localhost**. Double-clicking the editor's `index.html` does not run it as a PWA.
2. Open the app while connected and wait for **“Disponible offline”**. The service worker precaches the entire app, including icons and the PPTX export module.
3. Select **Instalar X Demo** or the browser's installation menu in Chrome/Edge. On iOS/iPadOS use Safari → Share → Add to Home Screen. On supported macOS Safari versions use Add to Dock. Availability depends on the browser.
4. Create, edit, present, import and export while disconnected. System fonts and local images avoid CDN dependencies.

Updates are applied only after selecting **“Guardar y actualizar”**. Pending changes are saved first; no forced reload interrupts editing.

**Presentations belong to this browser, profile, device and web origin.** There is no cloud sync. Changing domains or ports changes the storage space. Clearing site data or using a private profile may remove your work. Export `.xdemo` backups regularly and before moving to another origin or device. Persistent storage can be requested from Help; the browser decides whether to grant it.

## Compatibility and scope

This first release is independently implemented using open-source libraries. It contains no code or assets extracted from Microsoft PowerPoint and is not affiliated with Microsoft.

PPTX export is basic interchange, not full PowerPoint fidelity. Review fonts, wrapping, image placement, links and shapes in the destination application. Web fade transitions are not exported to PPTX. Formatting applies to entire text boxes; inline rich text, automatic text fitting and semantic bullets are not implemented.

PPT/PPTX import, master slides, tables, editable charts, grouping, advanced animation, embedded websites, audio/video, recording and collaboration are not included yet. Links open a separate tab. HTML export is a viewer; use `.xdemo` to continue editing.

Limits: 100 presentations per library, 200 slides per presentation and 200 elements per slide. Imports and generated `.xdemo` files have a **25 MB** limit. PNG/JPG/WebP images can be up to **5 MB** each and are normalized to PNG with a maximum side length of 1600 px. If a library backup is too large, export presentations individually or reduce their images. An oversized individual presentation must be reduced before backup. Browser storage quotas also apply.

Backup structure, colors, geometry and image sources are validated. Remote images and executable URL schemes are rejected. User text is rendered as text and escaped in exported HTML. The app does not use telemetry.

## Deployment

```sh
npm ci
npm run build
```

Publish the **contents of `dist/`** to a static HTTPS host. No Node.js server is required in production. The relative base (`./`) supports a root domain or subpath such as GitHub Pages. Do not rewrite the service worker or manifest to HTML, or cache `sw.js` indefinitely.

For DreamHost/Apache, upload all contents, including the hidden `.htaccess` file. It sets the manifest MIME type and requires revalidation of the entry point, manifest and service worker. Other hosts should configure equivalent headers. A first visit requires connectivity to prepare offline use.

Repository: [sergioxdev1/x-demo](https://github.com/sergioxdev1/x-demo). Application name: **X Demo**. This repository does not configure a production domain or a cloud data service.

The previous React 17 dashboard is preserved in Git history and [`backup/dashboard-before-x-demo`](https://github.com/sergioxdev1/x-demo/tree/backup/dashboard-before-x-demo). The editor replaces Material UI, Chart.js and Create React App. No external services or hosting settings are changed.

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Browser tests use installed Chrome locally and Playwright Chromium in CI (`CI=1`). On Linux CI install dependencies with `npx playwright install --with-deps chromium`. Tests run against production and cover editing, persistence, undo/redo, notes, presenting, favorites, trash/recovery, read-only tabs, mobile, offline reload, images, backup reimport and HTML/PPTX downloads offline. PPTX checks validate file generation; visual fidelity still needs review in PowerPoint or LibreOffice.

## Project structure

```text
src/components/    Canvas, slide rendering, presenter and formatting
src/hooks/         Persistence, tab ownership and PWA lifecycle
src/lib/           Models, validation, storage and import/export
public/            Original logo, installation icons and Apache config
docs/images/       README artwork
tests/             Browser flows against production
.github/workflows/ Quality checks
```

The PPTX module loads on demand and is precached for offline use. The supplied original artwork is kept in `public/x-demo-logo.png`. The app uses the text-free `public/x-demo.svg` alongside its name, with the same 50 × 50 px icon and 23 px name as X Note and X Grid. Installation icons are rendered from this SVG with safe padding.

## License and services

X Demo's original source is licensed under the [Mozilla Public License 2.0](LICENSE), following X Note's model. Dependencies retain their own licenses, including React, idb, Lucide, PptxGenJS and Vite (MIT). See [NOTICE.md](NOTICE.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

Optional customization, rollout, training and support can be discussed with [Pixcomp](https://pixcomp.com/contacto/).

## Pixcomp Open Suite

X Demo, [X Grid](https://github.com/sergioxdev1/x-grid) and [X Note](https://github.com/sergioxdev1/x-note) are part of **Pixcomp Open Suite**, a project to make free, open-source apps available to everyone.

<p align="center">
  <img src="docs/images/pixcomp-open-suite.png" alt="Pixcomp Open Suite" width="360">
</p>

---

<a id="version-en-espanol"></a>

## Versión en español

[English version](#x-demo)

<p align="center">
  <img src="docs/images/x-demo.png" alt="X Demo" width="290">
</p>

**Tus ideas, en escena.** X Demo es un editor de presentaciones instalable para trabajar online y offline. Su interfaz en español combina una cinta de herramientas, lienzo de diapositivas, biblioteca local y notas del presentador. Sigue la línea de [X Note](https://github.com/sergioxdev1/x-note), con identidad propia fiusha/naranja.

Desarrollado con React, TypeScript y Vite. Primera versión funcional: **0.1.0**.

Prueba la app: **[x-demo.pixcomp.com](https://x-demo.pixcomp.com/)**.

### Empezar

Usa **Node.js 22 LTS actualizado (22.13 o superior)** y npm.

```sh
git clone https://github.com/sergioxdev1/x-demo.git
cd x-demo
npm ci
npm run dev
```

Para probar la PWA y el uso sin conexión:

```sh
npm run build
npm run preview
```

Abre la dirección de localhost que imprime Vite. Desarrollo no registra el service worker. No hacen falta cuentas, API keys, variables de entorno ni backend.

### Funciones

- Presentaciones con nombre, búsqueda, favoritos, duplicación y papelera recuperable. Confirmación para eliminar definitivamente.
- Guardado automático en IndexedDB, indicadores de cambios pendientes o errores, reintento y aviso al cerrar con cambios sin guardar.
- Protección entre pestañas mediante Web Locks si está disponible. Las adicionales abren en modo lectura: cierra la que edita y recarga para tomar el control. Sin Web Locks no se impiden ediciones simultáneas.
- Diapositivas 16:9 y diseños de portada, contenido y lienzo en blanco; añadir, duplicar, reordenar y eliminar diapositivas.
- Texto con tamaño, color, negrita, cursiva y alineación; rectángulos, elipses e imágenes locales incorporadas.
- Mover arrastrando, redimensionar desde una esquina, ajustes con teclado, posición y tamaño numéricos, centrado y orden de capas.
- Temas Estudio, Medianoche y Amanecer; fondos personalizados y desvanecimiento opcional.
- Hasta 30 pasos de deshacer durante la sesión. Cambiar de presentación limpia ese historial.
- Notas, modo presentación, navegación con teclado, cronómetro, vista de la siguiente diapositiva y pantalla completa opcional.
- Enlaces HTTP/HTTPS activos en el visor y HTML exportado.
- **HTML autónomo** con imágenes incorporadas, diseño adaptable, navegación y enlaces a diapositivas como `#3`. Comparte el archivo o publícalo en alojamiento estático. No necesita el editor ni internet; los enlaces externos sí requieren conexión.
- Exportación **PPTX básica** con texto, formas, imágenes, enlaces y notas. Impresión o PDF desde el diálogo del navegador.
- Copias editables `.xdemo` y respaldo de toda la biblioteca, incluida la papelera. La importación crea IDs nuevos sin sobrescribir. Los elementos importados de papelera se recuperan como presentaciones activas.

### Instalación y uso offline

1. Publica `dist/` con **HTTPS**, o usa producción en **localhost**. Doble clic en el `index.html` del editor no ejecuta la PWA.
2. Abre con conexión y espera **“Disponible offline”**. Se precargan la app, iconos y módulo PPTX.
3. Usa **Instalar X Demo** o el menú de Chrome/Edge. En iOS/iPadOS: Safari → Compartir → Añadir a pantalla de inicio. En Safari para Mac compatible: Añadir al Dock. Depende del navegador.
4. Crea, edita, presenta, importa y exporta sin internet. Se usan fuentes del sistema e imágenes incorporadas.

Las actualizaciones se aplican al pulsar **“Guardar y actualizar”**, después de guardar. No se fuerza una recarga mientras editas.

**Las presentaciones pertenecen a este navegador, perfil, dispositivo y origen web.** No hay sincronización. Cambiar dominio o puerto cambia el espacio de almacenamiento. Borrar datos del sitio o usar modo privado puede eliminar el trabajo. Descarga copias `.xdemo` regularmente y antes de cambiar de origen o equipo. Puedes solicitar almacenamiento persistente desde Ayuda; el navegador decide si lo concede.

### Compatibilidad y alcance

Primera versión independiente sobre bibliotecas abiertas. No contiene código ni recursos extraídos de Microsoft PowerPoint ni está afiliada a Microsoft.

PPTX permite intercambio básico, sin fidelidad completa: revisa fuentes, saltos de línea, imágenes, enlaces y formas en PowerPoint o LibreOffice. Las transiciones web no se exportan a PPTX. El formato se aplica a todo el cuadro de texto; faltan formato por fragmentos, ajuste automático y viñetas semánticas.

Todavía no incluye importación PPT/PPTX, patrones, tablas, gráficas editables, agrupación, animaciones avanzadas, sitios web incrustados, audio/vídeo, grabación ni colaboración. Los enlaces abren otra pestaña. El HTML es un visor; usa `.xdemo` para seguir editando.

Límites: 100 presentaciones por biblioteca, 200 diapositivas por presentación y 200 elementos por diapositiva. Importación y copias `.xdemo`: **25 MB**. Imágenes PNG/JPG/WebP: hasta **5 MB**, normalizadas a PNG con lado máximo de 1600 px. Si una biblioteca supera el límite, exporta por presentación o reduce imágenes. Si una presentación sola lo supera, reduce sus imágenes antes de respaldarla. También se aplican cuotas del navegador.

Se validan estructura, colores, geometría e imágenes importadas. Se rechazan imágenes remotas y esquemas URL ejecutables. El texto se renderiza como texto y se escapa en HTML. No hay telemetría.

### Despliegue

```sh
npm ci
npm run build
```

Publica el **contenido de `dist/`** en un alojamiento estático con HTTPS. No necesita Node.js en el servidor. La base relativa (`./`) permite raíz o subruta, como GitHub Pages. No reemplaces service worker ni manifiesto por HTML, ni guardes `sw.js` indefinidamente en caché.

En DreamHost/Apache sube todos los archivos, incluido el oculto `.htaccess`. Configura el MIME del manifiesto y revalida entrada, manifiesto y service worker. En otros servidores configura cabeceras equivalentes. La primera visita requiere conexión para preparar el uso offline.

Repositorio: [sergioxdev1/x-demo](https://github.com/sergioxdev1/x-demo). Aplicación: **X Demo**. Este repositorio no configura un dominio de producción ni un servicio de datos en la nube.

El dashboard anterior de React 17 se conserva en el historial y [`backup/dashboard-before-x-demo`](https://github.com/sergioxdev1/x-demo/tree/backup/dashboard-before-x-demo). Se sustituyen Material UI, Chart.js y Create React App. No se modifican servicios ni despliegues externos.

### Verificación

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Las pruebas usan Chrome instalado localmente y Chromium de Playwright en CI (`CI=1`). En Linux CI: `npx playwright install --with-deps chromium`. Cubren edición, guardado, deshacer/rehacer, notas, visor, favoritos, papelera, recuperación, modo lectura, móvil, recarga offline, imágenes, copias y descargas HTML/PPTX sin conexión. PPTX se valida como archivo generado; revisa su fidelidad en la aplicación de destino.

### Estructura del proyecto

```text
src/components/    Lienzo, diapositivas, visor y formato
src/hooks/         Persistencia, bloqueo de pestañas y PWA
src/lib/           Modelo, validación, almacenamiento e importación/exportación
public/            Logo original, iconos y configuración Apache
docs/images/       Imágenes del README
tests/             Pruebas de navegador sobre producción
.github/workflows/ Verificaciones automáticas
```

PPTX carga bajo demanda y se precarga para uso offline. El original se conserva en `public/x-demo-logo.png`. La app usa el icono sin texto `public/x-demo.svg` junto al nombre, con las mismas medidas que X Note y X Grid: icono de 50 × 50 px y nombre de 23 px. Los iconos de instalación se generan desde ese SVG con margen seguro.

### Licencia y servicios

Código original bajo [Mozilla Public License 2.0](LICENSE), siguiendo el modelo de X Note. Las dependencias conservan sus licencias, incluidas React, idb, Lucide, PptxGenJS y Vite (MIT). Consulta [NOTICE.md](NOTICE.md) y [CONTRIBUTING.md](CONTRIBUTING.md).

Servicios opcionales de personalización, implementación, capacitación y soporte con [Pixcomp](https://pixcomp.com/contacto/).

### Pixcomp Open Suite

X Demo, [X Grid](https://github.com/sergioxdev1/x-grid) y [X Note](https://github.com/sergioxdev1/x-note) forman parte de **Pixcomp Open Suite**, un proyecto para ofrecer aplicaciones gratuitas y de código abierto para todos.

<p align="center">
  <img src="docs/images/pixcomp-open-suite.png" alt="Pixcomp Open Suite" width="360">
</p>

---
