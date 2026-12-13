import { createTheme } from '@mui/material/styles';

export const colores = {
  grafito: '#202126',
  grafitoClaro: '#D8D6DB',
  grafitoOscuro: '#16171B',
  infrarrojo: '#D72932',
  granate: '#871E29',
  rosaPalido: '#FBE9EB',
  acero: '#73717A',
  perla: '#F5F3F4',
  blanco: '#FFFFFF',
  superficieSuave: '#E8E5E8',
  textoSecundario: '#514E58',
  divisor: '#ccc6c9',
  foco: '#005EA2',
  exito: '#2E7D32',
};

export const estiloIconoMarca = {
  fontSize: 20,
  color: 'primary.contrastText',
  backgroundColor: 'secondary.main',
  borderRadius: 0.25,
};

export const interaccionEspecialidad = {
  '@media (hover: hover)': { '&&:hover': { backgroundColor: 'primary.light' } },
  '&&:active': { backgroundColor: 'primary.light' },
};

export const tema = createTheme({
  palette: {
    primary: { main: colores.grafito, dark: colores.grafitoOscuro, light: colores.superficieSuave, contrastText: colores.blanco },
    secondary: { main: colores.infrarrojo, contrastText: colores.blanco },
    background: { default: colores.perla, paper: colores.blanco },
    text: { primary: colores.grafito, secondary: colores.textoSecundario },
    divider: colores.divisor,
    // Los estados conservan colores propios, independientes de la marca.
    info: { main: colores.foco },
    success: { main: colores.exito },
    error: { main: colores.granate, light: colores.rosaPalido, contrastText: colores.blanco },
  },
  typography: {
    fontFamily: 'Arial, sans-serif',
    h4: { fontSize: '2.25rem', fontWeight: 750, lineHeight: 1.12, letterSpacing: '-0.025em', color: 'inherit', '@media (max-width:599px)': { fontSize: '1.75rem' } },
    h5: { fontSize: '1.5rem', fontWeight: 700, color: 'inherit' },
    h6: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.35 },
    body1: { lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiOutlinedInput: {
      styleOverrides: { notchedOutline: { borderColor: colores.acero } },
    },
    MuiTableHead: {
      styleOverrides: { root: { backgroundColor: colores.perla } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 48, borderRadius: 8 } },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '& .MuiTouchRipple-root': {
            color: colores.infrarrojo,
          },
          '& .MuiTouchRipple-child:not(.MuiTouchRipple-childLeaving)': {
            opacity: 0.45,
          },
          '@media (prefers-reduced-motion: reduce)': {
            '& .MuiTouchRipple-root': { display: 'none' },
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { fontSize: '1rem' },
        standard: { '&.MuiAlert-colorError': { backgroundColor: colores.rosaPalido, color: colores.granate } },
      }
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiCardActionArea: { styleOverrides: { root: { minHeight: 72, '&:hover': { backgroundColor: colores.perla } } } },
    MuiDialogTitle: { styleOverrides: { root: { color: colores.grafito, fontWeight: 700 } } },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme }) => ({
          border: `1px solid ${theme.palette.divider}`,
          boxShadow: '0 6px 20px rgb(32 33 38 / 12%)',
        }),
        list: { padding: 4 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 7,
          minHeight: 44,
          '@media (hover: hover)': { '&:hover': { backgroundColor: theme.palette.primary.light } },
          '&.Mui-selected, &.Mui-selected:hover': {
            backgroundColor: theme.palette.primary.light,
            color: theme.palette.primary.dark,
            fontWeight: 700,
          },
        }),
      },
    },
    MuiTabs: {
      defaultProps: { allowScrollButtonsMobile: true },
      styleOverrides: {
        root: ({ theme }) => ({
          borderBottom: `1px solid ${theme.palette.divider}`,
        }),
        list: { gap: 2 },
        indicator: { height: 3, backgroundColor: colores.infrarrojo },
        scrollButtons: { width: 32 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: 'none',
          fontWeight: 600,
          minHeight: 44,
          borderRadius: 7,
          '@media (hover: hover)': { '&:hover': { backgroundColor: theme.palette.primary.light, color: theme.palette.primary.dark } },
          '&.Mui-selected': {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            fontWeight: 750,
          },
          '&.Mui-focusVisible': { outline: `2px solid ${theme.palette.info.main}`, outlineOffset: -3 },
        }),
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.palette.primary.light,
          padding: 4,
          gap: 2,
          borderRadius: theme.shape.borderRadius,
          '& .MuiToggleButtonGroup-grouped': { border: 0, borderRadius: 7, margin: 0 },
        }),
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 44,
          color: theme.palette.text.secondary,
          '@media (hover: hover)': { '&:hover': { backgroundColor: theme.palette.primary.light } },
          '&.Mui-selected, &.Mui-selected:hover': {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            backgroundImage: `linear-gradient(${colores.infrarrojo}, ${colores.infrarrojo})`,
            backgroundPosition: 'bottom',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '100% 3px',
            fontWeight: 700,
          },
          '&.Mui-focusVisible': { outline: `2px solid ${theme.palette.info.main}`, outlineOffset: -3 },
        }),
      },
    },
    MuiContainer: { styleOverrides: { root: { '@media (max-width:599px)': { paddingLeft: 16, paddingRight: 16 } } } },
    MuiCssBaseline: {
      styleOverrides: {
        ':root': {
          '--color-grafito': colores.grafito,
          '--color-grafito-oscuro': colores.grafitoOscuro,
          '--color-infrarrojo': colores.infrarrojo,
          '--color-blanco': colores.blanco,
          '--color-perla': colores.perla,
          '--color-superficie-suave': colores.superficieSuave,
          '--color-texto-secundario': colores.textoSecundario,
          '--color-divisor': colores.divisor,
          '--color-foco': colores.foco,
        },
        'body': { margin: 0 },
        '*': { boxSizing: 'border-box' },
        ':focus-visible': { outline: `3px solid ${colores.foco}`, outlineOffset: 3 },
      }
    },
  },
});
