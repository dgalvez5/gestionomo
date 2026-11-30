# Cómo contribuir a Calderilla

¡Gracias por querer ayudar! 🪙 *(English speakers: issues and PRs are welcome in English too.)*

## Poner el proyecto en marcha

Necesitas Node.js 22.13 o superior y pnpm.

```bash
pnpm install
pnpm dev         # servidor en :3210 + interfaz en http://localhost:5173
pnpm test        # tests
pnpm typecheck   # comprobación de tipos
```

## Reglas del proyecto

- **`packages/core` no tiene dependencias.** Toda la lógica de negocio (cálculos, validaciones, trimestres) va ahí y lleva tests.
- **Los importes siempre en céntimos** (enteros). Nunca uses decimales para dinero.
- **Nombres de código en inglés**, términos fiscales en español (`modelo303`, `irpf`, `norma43`). Los comentarios pueden ir en español.
- **Nada sale del ordenador del usuario.** No añadas analíticas, telemetría ni llamadas a servicios externos sin discutirlo antes en un issue.
- **Calderilla no emite facturas.** No aceptamos funciones que la conviertan en un sistema de facturación (Verifactu) sin un plan previo acordado.

## Antes de abrir un pull request

1. Abre un issue si el cambio es grande, para que lo hablemos antes.
2. Asegúrate de que `pnpm test` y `pnpm typecheck` pasan.
3. Explica en el PR qué cambia y por qué. Si toca cálculos fiscales, indica la fuente (BOE, AEAT…).

## Si no programas

- Revisar los cálculos si eres gestor o asesor fiscal.
- Enviar extractos bancarios **anonimizados** para crear importadores.
- Mejorar textos, traducciones o el diseño.
