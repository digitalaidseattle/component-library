/**
 * ProgramDetailCard.tsx
 *
 */

// material-ui
import React from "react";

import {
    Card,
    CardContent,
    CardHeader,
    Chip,
    IconButton,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Stack,
    Tooltip,
    Typography
} from '@mui/material';

import { DeleteOutlined, SettingOutlined } from "@ant-design/icons";
import { RefreshContext, useNotifications } from "@digitalaidseattle/core";
import { useNavigate } from "react-router-dom";

import { NodeContext } from "../NodeContext";
import { ProgramContext } from "../ProgramContext";

import { ConfirmationDialog, TabbedPanels } from "@digitalaidseattle/mui";
import { Configuration } from "../../Configuration";
import '@mdxeditor/editor/style.css';
import { CommentListCard } from "../CommentListCard";
import { NodeAttributeEditor } from "../NodeAttributeEditor/NodeAttributeEditor";
import { SubnodeListCard } from "./SubnodeListCard";
import { HistoryListCard } from "../HistoryListCard";
//
export const NodeDetailCard: React.FC = () => {

    const { program } = React.useContext(ProgramContext);
    const { node } = React.useContext(NodeContext);
    const { setRefresh } = React.useContext(RefreshContext);
    const notifications = useNotifications();
    const navigate = useNavigate();

    const [menuAnchor, setMenuAnchor] = React.useState<HTMLElement | null>(null);
    const [openDeleteDialog, setOpenDeleteDialog] = React.useState<boolean>(false);

    function handleDeleteClick() {
        setMenuAnchor(null);
        setOpenDeleteDialog(true);
    }

    function handleDeleteConfirm() {
        const nodeService = Configuration.getInstance().getNodeService();
        const programService = Configuration.getInstance().getProgramService();
        const parent = node.parent_id
            ? programService.findNode(program, node.parent_id as string)
            : undefined;
        nodeService
            .deleteRecursive(node.id!)
            .then(() => {
                notifications.success(`${node.node_no} deleted.`);
                navigate(parent
                    ? `../nodes/${parent.node_no}`
                    : `..`);
                setRefresh(Date.now());
            })
            .catch(err => notifications.error(`Delete failed: ${err.message}`))
            .finally(() => setOpenDeleteDialog(false));
    }

    return (program && node &&
        <Card>
            <CardHeader title={`${node.node_no} ${node.name}`}
                avatar={<Chip label={node.type} variant="outlined" color="primary" />}
                action={
                    <Stack
                        className="actions"
                        direction="row"
                        spacing={0.5}
                    >
                        <Tooltip title="Settings">
                            <IconButton
                                size="small"
                                color="primary"
                                aria-label="node settings"
                                onClick={evt => setMenuAnchor(evt.currentTarget)}>
                                <SettingOutlined />
                            </IconButton>
                        </Tooltip>
                        <Menu
                            anchorEl={menuAnchor}
                            open={Boolean(menuAnchor)}
                            onClose={() => setMenuAnchor(null)}>
                            <MenuItem onClick={handleDeleteClick}>
                                <ListItemIcon><DeleteOutlined /></ListItemIcon>
                                <ListItemText>Delete</ListItemText>
                            </MenuItem>
                        </Menu>
                    </Stack>
                } />
            <CardContent>
                <Stack gap={2}>
                    <NodeAttributeEditor />
                    <SubnodeListCard />
                    <TabbedPanels
                        panels={[
                            {
                                header: <Typography>Comments</Typography>,
                                children: <CommentListCard />
                            },
                            {
                                header: <Typography>History</Typography>,
                                children: <HistoryListCard />
                            }
                        ]} />
                </Stack>
            </CardContent>
            <ConfirmationDialog
                title='Delete'
                message={`Delete ${node.node_no} "${node.name}"${node.children?.length ? ' and all of its children' : ''}? This cannot be undone.`}
                open={openDeleteDialog}
                handleConfirm={handleDeleteConfirm}
                handleCancel={() => setOpenDeleteDialog(false)} />
        </Card >
    );
}
