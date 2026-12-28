/**
 * routes.tsx
 * 
 * @copyright 2025 Digital Aid Seattle
*/

import { RouteObject } from 'react-router-dom';
import { Typography } from "@mui/material";

import {
  Error,
  Login,
  MainLayout,
  MarkdownPage,
  MinimalLayout,
} from "@digitalaidseattle/mui";
import { ProgramsPage, ProgramPage, NodePage } from '@digitalaidseattle/project-management';
import { ProfilesPage, ProfilePage, GroupsPage, GroupPage } from '@digitalaidseattle/profile-management';


const routes: RouteObject[] = [
  {
    path: "/",
    element: <MainLayout sx={{ p: 1 }} />,
    children: [
      {
        path: "",
        element: <Typography>Home</Typography>,
      },
      {
        path: "privacy",
        element: <MarkdownPage filepath='privacy.md' />,
      },
    ]
  },
  {
    path: "/project-management",
    element: <MainLayout sx={{ p: 1 }} />,
    children: [
      {
        path: "projects",
        element: <ProgramsPage />
      }, {
        path: "projects/:id",
        element: <ProgramPage />,
      },
      {
        path: "projects/:program_id/nodes/:node_no",
        element: <NodePage />,
      }
    ]
  },
  {
    path: "/profile-management",
    element: <MainLayout sx={{ p: 1 }} />,
    children: [
      {
        path: 'profiles',
        element: <ProfilesPage />
      },
      {
        path: "profiles/:id",
        element: <ProfilePage />,
      },
      {
        path: "groups",
        element: <GroupsPage />,
      },
      {
        path: "groups/:id",
        element: <GroupPage />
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
