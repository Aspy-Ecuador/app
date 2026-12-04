// "Desarrollado por Carlos Salazar y Carlos Flores", cada nombre con el ícono de GitHub enlazado a su perfil.
// Va en el menú lateral del sistema y en el pie del sitio web; ambos tienen fondo oscuro en los dos
// modos, así que el texto es claro. El tamaño y los márgenes los pone cada lugar con `sx`.
import { Fragment } from "react";
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import GitHubIcon from "@mui/icons-material/GitHub";

const DESARROLLADORES = [
  { nombre: "Carlos Salazar", usuario: "Carlossv03" },
  { nombre: "Carlos Flores", usuario: "FloresCarlos203" },
] as const;

const enlaceSx: SxProps<Theme> = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.35em",
  whiteSpace: "nowrap", // el ícono y el nombre no se separan al pasar a la línea siguiente
  fontWeight: 600,
  color: "rgba(255,255,255,0.8)",
  textDecoration: "none",
  borderRadius: "6px",
  "&:hover": { color: "#fff", textDecoration: "underline" },
  "&:focus-visible": { outline: "2px solid #4BA3D3", outlineOffset: "2px" },
};

export default function CreditoDesarrollador({ sx }: { sx?: SxProps<Theme> }) {
  return (
    <Box
      component="p"
      sx={[{ m: 0, display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "0.4em", fontSize: "0.82rem", lineHeight: 1.4, color: "rgba(255,255,255,0.5)" }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      Desarrollado por
      {DESARROLLADORES.map((d, i) => (
        <Fragment key={d.usuario}>
          {i > 0 && <span>y</span>}
          <Box
            component="a"
            href={`https://github.com/${d.usuario}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${d.nombre} en GitHub (${d.usuario}), se abre en otra pestaña`}
            title={`GitHub: ${d.usuario}`}
            sx={enlaceSx}
          >
            <GitHubIcon sx={{ fontSize: "1.25em" }} />
            {d.nombre}
          </Box>
        </Fragment>
      ))}
    </Box>
  );
}
