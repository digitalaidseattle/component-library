import {
    BankOutlined
} from '@ant-design/icons';
import { HelpButton, LayoutConfiguration, MenuItem } from "@digitalaidseattle/mui";
import { Box } from "@mui/material";
import packageJson from "../package.json";
import logo from "./assets/logo-light-icon.svg";

export const Config: LayoutConfiguration = ({

    appName: 'DAS Sandbox',
    logoUrl: logo,
    drawerWidth: 240,
    menuItems: [
        {
            id: 'project-management',
            title: 'Project Management (BETA)',
            type: 'group',
            children: [
                {
                    id: 'proj-projects',
                    title: 'Projects',
                    type: 'item',
                    url: '/project-management/projects',
                    icon: <BankOutlined />,
                } as MenuItem
            ]
        } as MenuItem,
        {
            id: 'profile-management',
            title: 'Profile Management (BETA)',
            type: 'group',
            children: [
                {
                    id: 'prof-groups',
                    title: 'Groups',
                    type: 'item',
                    url: '/profile-management/groups',
                    icon: <BankOutlined />,
                } as MenuItem,
                {
                    id: 'prof-profiles',
                    title: 'Profiles',
                    type: 'item',
                    url: '/profile-management/profiles',
                    icon: <BankOutlined />,
                } as MenuItem
            ]
        } as MenuItem
    ],
    toolbarItems: [
        <Box key={1}><HelpButton /></Box>
    ],
    version: packageJson.version
})