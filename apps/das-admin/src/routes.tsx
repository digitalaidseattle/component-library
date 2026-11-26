import {
  Error,
  Login,
  MainLayout,
  MarkdownPage,
  MinimalLayout,
} from "@digitalaidseattle/mui";
import {
  Box
} from '@mui/material';
import { DragAndDropExample } from "./pages/DragAndDropExample";
import TicketPage from "./pages/crud/pages/TicketPage";
import TicketsGrid from "./pages/crud/pages/TicketsPage";
import ExcelPage from "./pages/excel/ExcelPage";
import MapPage from "./pages/maps/MapPage";
import StorageExamplePage from "./pages/storage/StorageExamplePage";
import { NodePage, ProgramPage, ProgramsPage } from "@digitalaidseattle/project-management";
import { GroupPage, GroupsPage, ProfilePage, ProfilesPage } from "@digitalaidseattle/profile-management";


const routes = [
  {
    path: "/",
    element: <MainLayout sx={{ p: 1 }} />,
    children: [
      {
        path: "",
        element: <div>Home</div>,
      },
      {
        path: "draganddrop",
        element: <DragAndDropExample />,
      },
      {
        path: "maps",
        element: <MapPage />,
      },
      {
        path: "privacy",
        element: <MarkdownPage filepath='privacy.md' />,
      },
      {
        path: "profile",
        element: <Box># The Applicants page is under construction.</Box>,
      },
      {
        path: "excel-example",
        element: <ExcelPage />
      },
      {
        path: "storage-example",
        element: <StorageExamplePage />,
      },
      {
        path: "crud-example",
        element: <TicketsGrid />,
      },
      {
        path: "crud-example/ticket/:id",
        element: <TicketPage />,
      },
      {
        path: "programs",
        element: <ProgramsPage />,
      },
      {
        path: "programs/:id",
        element: <ProgramPage />,
      },
      {
        path: "programs/:program_id/nodes/:node_no",
        element: <NodePage />,
      },
      {
        path: "people",
        element: <ProfilesPage />,
      },
      {
        path: "people/:id",
        element: <ProfilePage />,
      },
      {
        path: "groups",
        element: <GroupsPage />,
      },
      {
        path: "groups/:id",
        element: <GroupPage />,
      }
    ]
  },
  {
    path: "/",
    element: <MinimalLayout />,
    children: [
      {
        path: 'login',
        element: <Login />
      }
    ]
  },
  {
    path: "*",
    element: <MinimalLayout />,
    children: [
      {
        path: '*',
        element: <Error />
      }
    ]
  }
];

export { routes };
