import { type ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getAuthenticatedUserRole } from "@store";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ButtonBase from "@mui/material/ButtonBase";

import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import AssignmentRoundedIcon from "@mui/icons-material/AssignmentRounded";
import GroupRoundedIcon from "@mui/icons-material/GroupRounded";
import AssignmentIndRoundedIcon from "@mui/icons-material/AssignmentIndRounded";
import SwitchAccountRoundedIcon from "@mui/icons-material/SwitchAccountRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import EditCalendarRoundedIcon from "@mui/icons-material/EditCalendarRounded";
import PaymentRoundedIcon from "@mui/icons-material/PaymentRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import { useAvisos } from "@/observer/AvisosContext";

interface MenuContentProps {
  onNavigate?: () => void;
}

type NavItem = { text: string; route: string; icon: ReactNode };

const adminListItems: NavItem[] = [
  { text: "Vista General", route: "/dashboard", icon: <HomeRoundedIcon /> },
  { text: "Usuarios", route: "/usuarios", icon: <GroupRoundedIcon /> },
  { text: "Servicios", route: "/servicios", icon: <AssignmentRoundedIcon /> },
  { text: "Citas", route: "/citas", icon: <CalendarMonthRoundedIcon /> },
  { text: "Pagos", route: "/pagos", icon: <PaymentRoundedIcon /> },
  {
    text: "Datos bancarios",
    route: "/datos-bancarios",
    icon: <AccountBalanceRoundedIcon />,
  },
];

const staffListItems: NavItem[] = [
  { text: "Vista General", route: "/dashboard", icon: <HomeRoundedIcon /> },
  {
    text: "Profesionales",
    route: "/profesionales",
    icon: <SwitchAccountRoundedIcon />,
  },
  {
    text: "Pacientes",
    route: "/pacientes",
    icon: <AssignmentIndRoundedIcon />,
  },
  { text: "Citas", route: "/citas", icon: <CalendarMonthRoundedIcon /> },
  { text: "Recibos", route: "/recibos", icon: <ReceiptLongRoundedIcon /> },
  { text: "Pagos", route: "/pagos", icon: <PaymentRoundedIcon /> },
  { text: "Servicios", route: "/servicios", icon: <AssignmentRoundedIcon /> },
];

// Los cuatro roles tienen "Avisos" justo después de la Vista General, con el contador de lo que falta atender
const avisosItem: NavItem = { text: "Avisos", route: "/avisos", icon: <NotificationsRoundedIcon /> };

// Secretaría y el Admin aprueban los horarios que crean los profesionales y revisan su modalidad: siempre lo
// tienen en el menú. (Crear o quitar horarios por otra persona sí depende del ajuste `horario_secretaria`.)
const horariosDelPersonal: NavItem = { text: "Horarios", route: "/horarios", icon: <EditCalendarRoundedIcon /> };

const professionalListItems: NavItem[] = [
  { text: "Vista General", route: "/dashboard", icon: <HomeRoundedIcon /> },
  {
    text: "Pacientes",
    route: "/pacientes",
    icon: <AssignmentIndRoundedIcon />,
  },
  { text: "Citas", route: "/citas", icon: <CalendarMonthRoundedIcon /> },
  {
    text: "Crear Horarios",
    route: "/seleccionar-horario",
    icon: <EditCalendarRoundedIcon />,
  },
];

const clientListItems: NavItem[] = [
  { text: "Vista General", route: "/dashboard", icon: <HomeRoundedIcon /> },
  {
    text: "Nueva cita",
    route: "/agendar-cita",
    icon: <CalendarMonthRoundedIcon />,
  },
  { text: "Recibos", route: "/recibos", icon: <ReceiptLongRoundedIcon /> },
  {
    text: "Servicios",
    route: "/consultarServicios",
    icon: <AssignmentRoundedIcon />,
  },
  { text: "Reportes", route: "/reportes", icon: <ArticleRoundedIcon /> },
];

const ROLE_MAP: Record<string, NavItem[]> = {
  Admin: adminListItems,
  Staff: staffListItems,
  Professional: professionalListItems,
  Client: clientListItems,
};

export default function MenuContent({ onNavigate }: MenuContentProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const role = getAuthenticatedUserRole();
  const { porAtender } = useAvisos();

  const base: NavItem[] =
    typeof role === 'string' && role in ROLE_MAP ? ROLE_MAP[role as keyof typeof ROLE_MAP] : [];
  // "Avisos" va después de la Vista General y "Horarios", justo después de "Citas"
  const conHorarios = role === "Staff" || role === "Admin";
  const items: NavItem[] = base.flatMap((item) =>
    item.route === "/dashboard" ? [item, avisosItem] : item.route === "/citas" && conHorarios ? [item, horariosDelPersonal] : [item],
  );

  const handleNav = (route: string) => {
    navigate(route.trim());
    onNavigate?.(); // cierra el drawer móvil si se pasa el callback
  };

  return (
    <Box sx={{ p: 1, display: "flex", flexDirection: "column", gap: 0.25 }}>
      <Typography
        sx={{
          fontSize: 9,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.3)",
          px: 1,
          pt: 1,
          pb: 0.5,
        }}
      >
        Menú principal
      </Typography>

      {items.map((item: NavItem, index: number) => {
        const isActive =
          item.route === "/"
            ? pathname === "/"
            : pathname.startsWith(item.route.trim());
        const contador = item.route === "/avisos" && porAtender > 0 ? (porAtender > 99 ? "99+" : String(porAtender)) : null;

        return (
          <ButtonBase
            key={index}
            onClick={() => handleNav(item.route)}
            aria-label={contador ? `${item.text}: ${contador} por atender` : undefined}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              px: 1.25,
              py: 0.875,
              borderRadius: 2,
              width: "100%",
              textAlign: "left",
              justifyContent: "flex-start",
              bgcolor: isActive ? "rgba(75,163,211,0.18)" : "transparent",
              transition: "background 0.15s",
              "&:hover": {
                bgcolor: isActive
                  ? "rgba(75,163,211,0.22)"
                  : "rgba(255,255,255,0.06)",
              },
            }}
          >
            {/* Icono */}
            <Box
              sx={{
                width: 28,
                height: 28,
                borderRadius: "7px",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: isActive ? "rgba(75,163,211,0.25)" : "transparent",
                color: isActive ? "#4BA3D3" : "rgba(255,255,255,0.4)",
                "& svg": { fontSize: 16 },
              }}
            >
              {item.icon}
            </Box>

            {/* Label */}
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 500,
                flex: 1,
                color: isActive ? "#fff" : "rgba(255,255,255,0.55)",
              }}
            >
              {item.text}
            </Typography>

            {/* Contador de avisos por atender */}
            {contador && (
              <Box
                component="span"
                sx={{
                  flexShrink: 0,
                  minWidth: 20,
                  height: 20,
                  px: 0.75,
                  borderRadius: "999px",
                  display: "grid",
                  placeItems: "center",
                  bgcolor: "#F0919E",
                  color: "#1D2D44",
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {contador}
              </Box>
            )}

            {/* Barra activa */}
            {isActive && (
              <Box
                sx={{
                  width: 3,
                  height: 16,
                  borderRadius: "2px",
                  bgcolor: "#4BA3D3",
                  flexShrink: 0,
                }}
              />
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
