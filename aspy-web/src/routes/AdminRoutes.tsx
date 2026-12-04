import { SharedRoutes } from "./SharedRoutes";
import ControlPanel from "@admin/ControlPanel";
import Profile from "@components/Profile";
import UsersList from "@/components/admin/UsersList";
import ServicesList from "@/components/admin/ServicesList";
import EditService from "@/components/EditService";
import CreateService from "@/components/CreateService";
import CreateUserAdmin from "@admin/CreateUserAdmin";
import Appointment from "@/components/admin/Appointments";
import EditUser from "@staff/EditUser";
import DatosBancarios from "@/components/admin/DatosBancarios";
import HorariosProfesionales from "@/components/staff/HorariosProfesionales";
import PaymentsList from "@/components/staff/PaymentsList";
import PaymentDetails from "@staff/PaymentDetails";

export const AdminRoutes = [
  { path: "/dashboard", element: <ControlPanel /> },
  { path: "/perfil", element: <Profile /> },
  { path: "/editarCliente/:id", element: <EditUser /> }, // <- reemplaza /editar/:id
  { path: "/editarProfesional/:id", element: <EditUser /> },
  { path: "/editarStaff/:id", element: <EditUser /> },
  { path: "/editarAdmin/:id", element: <EditUser /> },
  { path: "/usuarios", element: <UsersList /> },
  { path: "/servicios", element: <ServicesList /> },
  { path: "/servicios/:id", element: <EditService /> },
  { path: "/nuevo-servicio", element: <CreateService /> },
  { path: "/nuevo-usuario", element: <CreateUserAdmin /> },
  { path: "/citas", element: <Appointment /> },
  // Aprobar los horarios que crean los profesionales, revisar su modalidad y crearlos por ellos
  { path: "/horarios", element: <HorariosProfesionales /> },
  // Aprobar o rechazar comprobantes, igual que Secretaría (la tarjeta "Pagos por revisar" de los avisos lleva aquí)
  { path: "/pagos", element: <PaymentsList /> },
  { path: "/pagos/:id", element: <PaymentDetails /> },
  { path: "/datos-bancarios", element: <DatosBancarios /> },
  ...SharedRoutes,
];
