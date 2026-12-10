import type { ReactNode } from 'react';
import { Box } from '@mui/material';

const estilosEncabezado = {
  marginBottom: 3,
  '& h1': {
    overflowWrap: 'anywhere',
    marginBottom: 0.75,
  },
  '& > p:last-child': {
    color: 'text.secondary',
    marginBottom: 0,
    maxWidth: '68ch',
  },
};

export default function EncabezadoPagina({ children }: { children: ReactNode }) {
  return <Box component="header" sx={estilosEncabezado}>{children}</Box>;
}
