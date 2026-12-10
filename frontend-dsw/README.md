# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Organización del frontend

```text
src/
├── App.tsx          Rutas y permisos de cada pantalla
├── Paginas/         Pantallas agrupadas por área
├── Componentes/     Piezas de interfaz agrupadas por función
├── Servicios/       Acceso a la API y operaciones de sesión y reserva
├── Contextos/       Estado compartido, como la sesión
├── Tipos/           Modelos usados en el frontend
├── Utilidades/      Formato de fechas y nombres de catálogo
└── tema.ts          Paleta y estilos compartidos de Material UI
```

Buscá la ruta en [App.tsx](src/App.tsx) para encontrar la pantalla que la renderiza. Dentro de una pantalla o componente, los bloques de estilos con nombre están cerca del inicio del archivo. Los ajustes simples, como el margen de un aviso, pueden estar junto al elemento en su atributo `sx`.

| Qué querés cambiar | Dónde editarlo |
| --- | --- |
| Fondo, borde o línea de un encabezado de página | [EncabezadoPagina.tsx](src/Componentes/comunes/EncabezadoPagina.tsx) |
| Fondo o imagen del banner de inicio | [Inicio.tsx](src/Paginas/publicas/Inicio.tsx), en `estilos.portada` o `estilos.imagenPortada` |
| Fondo, descripción o botón de una tarjeta del listado de doctores | [TarjetaDoctorCatalogo.tsx](src/Componentes/doctores/TarjetaDoctorCatalogo.tsx) |
| Grilla para elegir una fecha de reserva | [CalendarioTurnos.tsx](src/Componentes/turnos/calendario/CalendarioTurnos.tsx), en `estilos.grilla` |
| Bordes y colores de los calendarios de turnos reservados | [calendario.css](src/Componentes/turnos/calendario/calendario.css) y [coloresEstadoTurno.ts](src/Componentes/turnos/calendario/coloresEstadoTurno.ts) |

Las pruebas unitarias están junto al módulo que cubren y se ejecutan con `pnpm test`. Las pruebas de navegador están en `e2e/` y se ejecutan con `pnpm test:e2e`.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
