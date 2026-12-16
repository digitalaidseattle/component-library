/**
*  SearchToolbar.tsx
*
*  DataGrid toolbar slot with chamber tabs, search, export and refresh.
*  Pass page state through `slotProps.toolbar`.
*
*  @copyright 2026 Digital Aid Seattle
*
*/
import React from "react";
import { ExportOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { Box, IconButton, Tooltip } from "@mui/material";
import { Toolbar, ToolbarPropsOverrides } from "@mui/x-data-grid";
import { SearchField } from "./SearchField";

declare module "@mui/x-data-grid" {
    interface ToolbarPropsOverrides {
        search: string;
        onSearchChange: (value: string) => void;
        onExport?: () => void;
        onRefresh?: () => void;
        actions?: React.ReactNode;
    }
}

export function SearchToolbar({ search, onSearchChange, onExport, onRefresh, actions }: ToolbarPropsOverrides) {
    return (
        <Toolbar>
            {actions}
            <Box sx={{ flex: 1 }} />
            {onExport && <Tooltip title="Export">
                <IconButton color="primary" size="small" onClick={onExport} aria-label="Export">
                    <ExportOutlined />
                </IconButton>
            </Tooltip>}
            {onRefresh && <Tooltip title="Refresh">
                <IconButton color="primary" size="small" onClick={onRefresh} aria-label="Refresh">
                    <ReloadOutlined />
                </IconButton>
            </Tooltip>}
            <SearchField value={search ?? ""} onChange={onSearchChange} />
        </Toolbar>
    );
}
