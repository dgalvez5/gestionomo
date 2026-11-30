<div align="center">

<!-- Sustituye por tu logo cuando lo tengas -->
<img src="docs/assets/logo.svg" alt="Gestionomo, el gnomo de las cuentas" width="120" />

# Gestionomo

**Español** · [English](README.en.md)

**La gestión del autónomo, en tu ordenador.**
Gastos, ingresos y trimestres hoy; clientes mañana.
Haz foto al ticket, importa el banco y llega al 20 de abril sabiendo cuánto vas a pagar.
Sin cuentas. Sin suscripciones. Sin mandar tus datos a la nube de nadie.

[![Tests](https://github.com/dgalvez5/gestionomo/actions/workflows/ci.yml/badge.svg)](https://github.com/dgalvez5/gestionomo/actions/workflows/ci.yml)
[![Licencia: AGPL v3](https://img.shields.io/badge/licencia-AGPL--3.0-blue.svg)](LICENSE)
[![Estado](https://img.shields.io/badge/estado-en%20desarrollo-orange.svg)](#️-hoja-de-ruta)
[![PRs bienvenidas](https://img.shields.io/badge/PRs-bienvenidas-brightgreen.svg)](CONTRIBUTING.md)
[![Plataformas](https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Docker-555)](#-instalación)
[![Stars](https://img.shields.io/github/stars/dgalvez5/gestionomo?style=social)](https://github.com/dgalvez5/gestionomo)

[Instalación](#-instalación) · [Funciones](#-qué-hace) · [Qué no es](#️-qué-no-es-gestionomo) · [Hoja de ruta](#️-hoja-de-ruta) · [Contribuir](#-contribuir)

<!-- Cuando puedas, sustitúyelo por un GIF de 5-10 segundos: arrastrar un ticket → aparece el gasto → el resumen se actualiza -->
<img src="docs/assets/screenshot.png" alt="Pantalla principal de Gestionomo" width="760" />

</div>

---

## ¿Por qué?

Ser autónomo en España es una carrera de obstáculos trimestral: tickets perdidos en el bolso, extractos del banco que nadie entiende, el gestor pidiéndote "todo lo del trimestre" y la sorpresa del 303 cuando ya es tarde.

**Gestionomo pone orden sin quitarte el control:**

- 🏠 **Local de verdad.** Tus datos viven en un único archivo en tu ordenador. Haz copia de seguridad con copiar y pegar.
- 🧾 **Del ticket al gasto en segundos.** Lectura automática de tickets y facturas recibidas, sin salir de tu máquina.
- 🏦 **Tu banco, importado.** Norma 43 y CSV de los principales bancos.
- 🧮 **Sin sorpresas.** Estimación en tiempo real de lo que vas a pagar en el 303 y el 130.
- 📦 **Tu gestor, encantado.** Exporta el trimestre en un ZIP con el Excel y todos los justificantes.
- 💸 **Gratis y de código abierto.** Para siempre. Sin funciones "premium".

## ✨ Qué hace

| | Función | Estado |
|---|---|---|
| 🧾 | Registro de gastos y facturas recibidas, con adjuntos | ✅ Primera versión |
| 💶 | Registro de ingresos con IVA y retención de IRPF | ✅ Primera versión |
| 🧮 | Estimación trimestral de los modelos **303** (IVA) y **130** (IRPF) | ✅ Primera versión |
| 📅 | Plazo de presentación del trimestre | ✅ Primera versión |
| 📷 | Lectura automática de tickets y PDF (OCR local) | 📋 Planificado |
| 💶 | Importar ingresos desde CSV de tu programa de facturación | 📋 Planificado |
| 🏦 | Importar extractos bancarios y conciliar movimientos | 📋 Planificado |
| 🏷️ | Reglas automáticas ("todo lo de Repsol es combustible") | 📋 Planificado |
| 🖥️ | Aplicación de escritorio con instalador | 📋 Planificado |
| 📦 | Exportación para tu gestor (Excel + justificantes en ZIP) | ✅ Primera versión |
| ✏️ | Edición de apuntes y de sus adjuntos | ✅ Primera versión |
| 🔍 | Búsqueda y filtros por tipo y categoría | ✅ Primera versión |
| 💾 | Copia de seguridad en un clic | ✅ Primera versión |
| 🐳 | Versión self-hosted con Docker para tu servidor o NAS | 📋 Planificado |

> Este proyecto está en sus primeras fases. Dale a ⭐ y a **Watch → Releases** para enterarte cuando salga la primera versión.

## ⚠️ Qué no es Gestionomo

- **No emite facturas.** Gestionomo registra y organiza tus ingresos y gastos, pero no es un programa de facturación ni un sistema informático de facturación (SIF) en el sentido del RD 1007/2023 (Verifactu). Para emitir tus facturas usa un programa que cumpla la normativa y luego importa los datos a Gestionomo.
- **No presenta impuestos.** Las cifras del 303 y el 130 son **estimaciones orientativas** para que no te lleves sorpresas. La presentación la haces tú o tu gestor.
- **No es asesoramiento fiscal.** Se ofrece tal cual, sin garantía. Ante cualquier duda, consulta a un profesional.

## 📦 Instalación

> ⏳ Todavía no hay versiones publicadas. Cuando las haya, aparecerán en [Releases](https://github.com/dgalvez5/gestionomo/releases).

**Escritorio** (Windows, macOS, Linux): descarga el instalador de tu sistema desde Releases y ábrelo. Nada más.

**Self-hosted** (servidor, NAS, Raspberry Pi):

```bash
docker run -d -p 8080:8080 -v ./datos:/data ghcr.io/dgalvez5/gestionomo
```

**Desde el código** (necesitas [Node.js](https://nodejs.org) 22.13 o superior y [pnpm](https://pnpm.io)):

```bash
git clone https://github.com/dgalvez5/gestionomo.git
cd gestionomo
pnpm install
pnpm dev        # abre http://localhost:5173
```

Para usarlo sin modo desarrollo: `pnpm build && pnpm start` y abre http://127.0.0.1:3210.
Tus datos se guardan en la carpeta `data/` (base de datos SQLite y adjuntos). Para cambiarla, usa la variable `GESTIONOMO_DATA`.

### 💾 Copia de seguridad

Pulsa **Descargar copia de seguridad** al pie de la app: obtendrás un ZIP con la base de datos y todos tus adjuntos.

Para **restaurarla**: cierra Gestionomo, borra de la carpeta `data/` los archivos `gestionomo.db-wal` y `gestionomo.db-shm` si existen, descomprime el ZIP dentro de `data/` (sustituyendo lo que haya) y vuelve a abrirlo.

## 🧱 Arquitectura

Monorepo en TypeScript. Cada pieza es un paquete independiente que puedes reutilizar en tus propios proyectos.

```
gestionomo/
├─ apps/
│  ├─ server/         → servidor local (Node + Hono + SQLite nativo de Node)
│  └─ web/            → interfaz (Svelte 5 + Vite)
└─ packages/
   ├─ core/           → dominio: apuntes, trimestres, estimaciones 303/130. Sin dependencias.
   └─ export/         → paquete para el gestor: Excel + justificantes en ZIP
```

Próximos paquetes: `ocr` (lectura de tickets), `bancos` (importadores, ¡añade el tuyo!) y `apps/desktop` (Electron).

**Regla de oro:** `core` no depende de nadie, y el resto solo depende de `core`.

## 🗺️ Hoja de ruta

- [x] **v0.1 — Registrar:** gastos, ingresos, categorías, adjuntos y estimación 303/130
- [x] **v0.2 — Día a día:** exportación para el gestor, edición de apuntes, búsqueda y filtros, copia de seguridad
- [ ] **v0.3 — Bancos:** importación de extractos y conciliación
- [ ] **v0.4 — Tickets:** OCR local y reglas automáticas
- [ ] **v1.0 — Estable:** instaladores firmados e imagen Docker oficial

**Más adelante, en estudio:** clientes y oportunidades (mini CRM) y emisión de facturas. Este último punto solo llegará cuando pueda hacerse cumpliendo la normativa Verifactu con todas las garantías.

¿Echas algo en falta? [Abre una propuesta](https://github.com/dgalvez5/gestionomo/issues/new).

## 🤝 Contribuir

¡Toda ayuda cuenta, programes o no!

- 🐛 **¿Has encontrado un error?** Abre un issue.
- 🏦 **¿Tu banco no está soportado?** Envíanos un extracto de ejemplo *anonimizado* o escribe el importador; es la mejor forma de empezar.
- 📚 **¿Eres gestor o asesor fiscal?** Tu revisión de los cálculos vale oro.
- 🎨 **¿Diseñas?** La interfaz necesita cariño.

Busca las etiquetas [`good first issue`](https://github.com/dgalvez5/gestionomo/labels/good%20first%20issue) y lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de empezar.

## 📄 Licencia

[AGPL-3.0](LICENSE). Puedes usarlo, modificarlo y compartirlo libremente. Si ofreces una versión modificada como servicio, debes publicar también tus cambios.

---

<div align="center">

Hecho en España 🇪🇸 por y para autónomos.
Si te ahorra un disgusto en el próximo trimestre, dale una ⭐

</div>
