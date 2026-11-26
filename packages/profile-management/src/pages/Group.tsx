/**
 * Group.tsx
 *
 * @copyright Digital Aid Seattle 2026
 */
import React, { useEffect, useState } from "react";

import { HomeOutlined } from "@ant-design/icons";
import { Breadcrumbs, IconButton, Typography } from "@mui/material";
import { NavLink, useParams } from "react-router-dom";

import { useNotifications } from "@digitalaidseattle/core";
import { Group } from "../api";
import { GroupDetailCard } from "../components/GroupDetailCard";
import { Configuration } from "../services";

export const GroupPage: React.FC = () => {
    const groupService = Configuration.getInstance().getGroupService();
    const notifications = useNotifications();

    const { id } = useParams();
    const [group, setGroup] = useState<Group | null>();

    useEffect(() => {
        if (id) {
            groupService.getById(id)
                .then(found => setGroup(found))
                .catch(error => {
                    console.error("Error fetching group:", error);
                    notifications.error(`Failed to retrieve group: ${error instanceof Error ? error.message : "Unknown error"}`);
                    setGroup(null);
                });
        }
    }, [id]);

    return (
        <>
            <Breadcrumbs aria-label="breadcrumb">
                <NavLink to="/" ><IconButton size="medium"><HomeOutlined /></IconButton></NavLink>
                <NavLink to=".." relative="path">Groups</NavLink>
                <Typography color="text.primary">{group?.name ?? 'Group'}</Typography>
            </Breadcrumbs>
            {group &&
                <GroupDetailCard group={group} onChange={setGroup} />
            }
            {group === null &&
                <Typography>Group not found.</Typography>
            }
        </>
    );
};
