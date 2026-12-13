import type { Theme } from '@mui/material/styles';

export const estilosFilaCatalogo = {
  borderBottom: 1,
  borderColor: 'divider',
  gap: { xs: 0.5, sm: 1 },
  paddingInline: { xs: 0, sm: 2 },
  '& .MuiListItemText-root': {
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
};

export const estilosNombreCatalogo = {
  display: { xs: '-webkit-box', sm: 'block' },
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: { xs: 'hidden', sm: 'visible' },
};

export const estilosAccionesCatalogo = (theme: Theme) => ({
  flexShrink: 0,
  marginLeft: 'auto',
  '& .MuiButton-root': {
    whiteSpace: 'nowrap',
    [theme.breakpoints.down('sm')]: {
      minWidth: 44,
      paddingInline: theme.spacing(0.75),
    },
  },
});
