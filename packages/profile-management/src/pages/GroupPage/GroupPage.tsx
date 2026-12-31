/**
 * GroupPage.tsx
 * Create or edit a venture evaluation debrief, following resources/venture_eval_card.md
 */

import React from "react";
import { HomeOutlined } from "@ant-design/icons";
import {
    Box,
    Breadcrumbs,
    Button,
    IconButton,
    Stack,
    Typography
} from "@mui/material";
import { useContext, useEffect, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import { NavLink, useNavigate, useParams } from "react-router-dom";

import { HelpTopicContext, LoadingContext, useHelp, useNotifications } from "@digitalaidseattle/core";
import { Configuration } from "../../Configuration";
import { Group } from "../../services";
import { HelpDrawer } from "@digitalaidseattle/mui";
import { ProjectHelpUtils } from "../ProjectHelpUtils";
import { AddressesCard } from "../../components";
import { GroupForm } from "./GroupForm";

const helpFilePath = './debrief.md'

export const GroupPage: React.FC = () => {
    const groupService = Configuration.getInstance().groupService;

    const { showHelp } = useHelp();
    const [helpTopic, setHelpTopic] = useState<string | undefined>('default');
    const { setLoading } = useContext(LoadingContext);

    const notifications = useNotifications();
    const navigate = useNavigate();
    const { id } = useParams();
    const isNew = id === 'new';

    const form = useForm<Group>({
        defaultValues: groupService.empty()
    });
    const {
        handleSubmit,
        reset,
        watch,
        formState: { isDirty, isSubmitting },
    } = form;

    const groupName = watch('name');

    useEffect(() => {
        if (!id) {
            return;
        }
        let active = true;
        setLoading(true);
        Promise.all([
            isNew ? Promise.resolve(groupService.empty()) : groupService.getById(id)
        ])
            .then(([found]) => {
                if (found && active) {
                    reset(isNew ? found : groupService.normalize({ ...found, id }));
                }
            })
            .catch(err => {
                notifications.error('Error fetching venture debrief.');
                console.error('Error fetching venture debrief:', err);
            })
            .finally(() => setLoading(false));
        return () => { active = false; };
    }, [id]);

    const onSubmit: SubmitHandler<Group> = async (data: Group) => {
        try {
            const saved = await groupService.save(data);
            notifications.success(isNew ? 'Venture debrief added!' : 'Venture debrief updated!');
            if (isNew) {
                navigate(`../${saved.id}`, { relative: 'path', replace: true });
            } else {
                reset(groupService.normalize(saved));
            }
        }
        catch (err) {
            console.error('Could not save venture debrief', err);
            notifications.error('Sorry there was an error: ' + (err as Error).message);
        }
    }

    const title = isNew ? 'New Group' : (groupName || 'New Group');

    const saveButtons = (
        <Stack direction="row" gap={1}>
            <Button
                variant="outlined"
                sx={{ color: 'text.secondary' }}
                disabled={!isDirty || isSubmitting}
                onClick={() => isNew ? navigate('..', { relative: 'path' }) : reset()}>
                {isNew ? 'Cancel' : 'Discard changes'}
            </Button>
            <Button
                variant="contained"
                disabled={!isDirty || isSubmitting}
                onClick={handleSubmit(onSubmit)}>
                Save
            </Button>
        </Stack>
    );

    return (
        <HelpTopicContext.Provider value={{ helpTopic, setHelpTopic }} >
            <Stack gap={2}>
                <Breadcrumbs aria-label="breadcrumb">
                    <NavLink to="/" ><IconButton size="medium"><HomeOutlined /></IconButton></NavLink>
                    <NavLink to=".." relative='path'>Venture Debriefs</NavLink>
                    <Typography color="text.primary">{title}</Typography>
                </Breadcrumbs>
                <Box gap={4}>
                    <Stack sx={{
                        height: "calc(100dvh - 112px)",
                        gap: 2,
                        marginRight: `${showHelp ? ProjectHelpUtils.DRAWER_WIDTH : 0}px`
                    }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="h3">{title}</Typography>
                            {saveButtons}
                        </Stack>

                        <GroupForm form={form} groupId={id} />
                        <AddressesCard form={form} ownerType="group" />

                        <Stack direction="row" justifyContent="flex-end">
                            {saveButtons}
                        </Stack>
                    </Stack>
                    <HelpDrawer
                        helpFilePath={helpFilePath}
                        title={ProjectHelpUtils.title}
                        width={ProjectHelpUtils.DRAWER_WIDTH}
                        dictionary={ProjectHelpUtils.dictionary} />
                </Box>
            </Stack>
        </HelpTopicContext.Provider>
    );
}
