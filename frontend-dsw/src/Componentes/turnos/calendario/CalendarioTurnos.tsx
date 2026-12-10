// Los días disponibles tienen borde; los deshabilitados quedan atenuados.
import type { SxProps, Theme } from "@mui/material/styles";
import { useEffect, useMemo } from "react";
import dayjs, { type Dayjs } from "dayjs";
import { StaticDatePicker } from "@mui/x-date-pickers/StaticDatePicker";
import { PickerDay, type PickerDayProps } from "@mui/x-date-pickers/PickerDay";

const estilos = {
  grilla: {
    width: '100%',
    minWidth: 0,
    '& .MuiDateCalendar-root': {
      width: '100%',
      maxWidth: 340,
    },
    '& .MuiPickersSlideTransition-root': {
      minHeight: 260,
    },
    '& .MuiDayCalendar-weekDayLabel': {
      width: 'calc(100% / 7)',
      margin: 0,
    },
    '& [role="rowgroup"]': {
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      overflow: 'hidden',
      backgroundImage: theme => `linear-gradient(to right, transparent calc(100% - 1px), ${theme.palette.divider} 0)`,
      backgroundSize: 'calc(100% / 7) 100%',
    },
    '& .MuiDayCalendar-weekContainer': {
      justifyContent: 'space-around',
      margin: 0,
      minHeight: 42,
      '&:not(:first-of-type)': {
        borderTop: '1px solid',
        borderColor: 'divider',
      },
    },
    '& .MuiPickerDay-root': {
      width: 'min(40px, 12%)',
      height: 40,
      margin: 0,
    },
    '& .MuiPickerDay-today:not(.Mui-selected)': {
      backgroundColor: 'primary.light',
      borderColor: 'primary.dark',
      fontWeight: 700,
      '&.Mui-disabled': {
        backgroundColor: 'primary.light',
        color: 'primary.dark',
      },
    },
  },
  grillaCompacta: {
    '& .MuiDateCalendar-root': {
      height: 'auto',
      margin: 0,
      maxWidth: 316,
    },
    '& .MuiPickersCalendarHeader-root': {
      margin: 0,
      paddingInline: 1,
    },
    '& .MuiPickersCalendarHeader-label': {
      fontSize: '0.875rem',
      fontWeight: 700,
      textTransform: 'capitalize',
    },
    '& .MuiPickersArrowSwitcher-spacer': {
      width: 4,
    },
    '& .MuiPickersCalendarHeader-root .MuiIconButton-root': {
      minWidth: 36,
      minHeight: 36,
      margin: 0,
      padding: 0.5,
    },
    '& .MuiDayCalendar-weekDayLabel': {
      height: 26,
    },
    '& .MuiDayCalendar-weekContainer': {
      minHeight: 34,
    },
    '& .MuiPickerDay-root': {
      width: 'min(36px, 12%)',
      height: 32,
    },
    '& .MuiPickersSlideTransition-root': {
      minHeight: 0,
    },
  },
  diaDeshabilitado: {
    '&.Mui-disabled': {
      backgroundColor: 'transparent',
      color: 'text.disabled',
    },
  },
  diaDisponible: {
    border: 2,
    borderRadius: 0,
    borderColor: "primary.main",
    color: "primary.main",
    "&:hover": {
      backgroundColor: "primary.main",
      color: "primary.contrastText",
      borderRadius: 0, },
  },
} satisfies Record<string, SxProps<Theme>>;

// El estado seleccionado conserva el relleno del color principal del tema.
function DiaCalendario(props: PickerDayProps) {
  const esDiaDisponible = !props.disabled && !props.selected && !props.outsideCurrentMonth;

  let estiloDia: SxProps<Theme> | undefined;
  if (props.disabled && !props.outsideCurrentMonth) {
    estiloDia = estilos.diaDeshabilitado;
  } else if (esDiaDisponible) {
    estiloDia = estilos.diaDisponible;
  }

  return (
    <PickerDay
      {...props}
      sx={estiloDia}
    />
  );
}

interface Props {
  fecha: string; // YYYY-MM-DD
  compacto?: boolean;
  onCambiarFecha: (fecha: string) => void;
  fechasConTurnos: Set<string>;
  onCambiarMes: (anio: number, mes: number) => void;
}

export default function CalendarioTurnos({
  fecha,
  compacto = false,
  onCambiarFecha,
  fechasConTurnos,
  onCambiarMes,
}: Props) {
  const hoy = dayjs().startOf("day");
  // MUI vuelve al mes seleccionado cuando cambia la referencia de value.
  const valor = useMemo(() => dayjs(fecha), [fecha]);

  useEffect(() => {
    onCambiarMes(valor.year(), valor.month() + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <StaticDatePicker
      sx={[estilos.grilla, compacto && estilos.grillaCompacta]}
      reduceAnimations={compacto || undefined}
      value={valor}
      views={["day"]}
      onChange={(nuevaFecha: Dayjs | null) => {
        if (nuevaFecha) onCambiarFecha(nuevaFecha.format("YYYY-MM-DD"));
      }}
      onMonthChange={(mes: Dayjs) => onCambiarMes(mes.year(), mes.month() + 1)}
      displayStaticWrapperAs="desktop"
      minDate={hoy}
      shouldDisableDate={(dia: Dayjs) =>
        dia.isBefore(hoy, "day") || !fechasConTurnos.has(dia.format("YYYY-MM-DD"))
      }
      slots={{ day: DiaCalendario }}
      slotProps={{ actionBar: { actions: [] } }}
    />
  );
}
