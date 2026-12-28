/**
 *  App.tsx
 *
 *  @copyright 2024 Digital Aid Seattle
 *
 */
import React, { useEffect } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import { Typography } from '@mui/material';

// project import
import {
  AuthServiceProvider,
  HelpContextProvider,
  RefreshContextProvider,
  setCoreServices,
  UserContextProvider
} from "@digitalaidseattle/core";
import {
  FirebaseAuthService,
  Configuration as FirebaseConfiguration,
  FirebaseStorageService
} from "@digitalaidseattle/firebase";
import { LayoutConfigurationProvider } from "@digitalaidseattle/mui";


import {
  NodeService,
  ProfileService,
  ProgramService,
  Configuration as ProjectManagementConfiguration
} from "@digitalaidseattle/project-management";

import { Configuration as ProfileManagementConfiguration } from "@digitalaidseattle/profile-management";
import { Configuration as SuperhumanConfiguration } from "@digitalaidseattle/superhuman";

import "./App.css";
import { Config } from './Config';
import { routes } from './routes';
import { GroupDao } from './services/GroupDao';
import { FirebaseGroupService } from './services/GroupService';
import { ProfileDao } from './services/ProfileDao';
import { FirebaseProfileService } from './services/FirebaseProfileService';
import { DASProfileDao } from './services/DASProfileDao';
import { NodeDao } from './services/NodeDao';
import { ProgramDao } from './services/ProgramDao';

const App: React.FC = () => {

  const [initialized, setInitialized] = React.useState<boolean>(false);

  useEffect(() => {
    configure();
  }, [])

  function configure() {

    SuperhumanConfiguration.props({
      apiToken: import.meta.env.VITE_CODA_API_TOKEN,
      apiBase: import.meta.env.VITE_CODA_API_BASE
    });

    FirebaseConfiguration.props({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
      measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
    });

    const profileDao = ProfileDao.getInstance();
    ;
    ProjectManagementConfiguration.props(
      {
        programService: new ProgramService(ProgramDao.getInstance()),
        nodeService: new NodeService(NodeDao.getInstance()),
        profileService: new ProfileService(DASProfileDao.getInstance()),
      }
    )

    ProfileManagementConfiguration.props(
      {
        profileService: new FirebaseProfileService(profileDao),
        groupService: new FirebaseGroupService(GroupDao.getInstance()),
      }
    )

    setCoreServices({
      authService: FirebaseAuthService.getInstance(),
      storageService: FirebaseStorageService.getInstance()
    });
    setInitialized(true);

  };

  return (initialized &&
    <AuthServiceProvider authService={FirebaseAuthService.getInstance()} >
      <UserContextProvider>
        <RefreshContextProvider >
          <HelpContextProvider>
            <LayoutConfigurationProvider configuration={Config}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                {initialized && <RouterProvider router={createBrowserRouter(routes)} />}
                {!initialized && <Typography>Application not configured.</Typography>}
              </LocalizationProvider>
            </LayoutConfigurationProvider>
          </HelpContextProvider>
        </RefreshContextProvider>
      </UserContextProvider>
    </AuthServiceProvider>
  );
}

export default App;
