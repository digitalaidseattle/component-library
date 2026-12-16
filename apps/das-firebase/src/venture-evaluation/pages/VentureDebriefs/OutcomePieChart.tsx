/**
 * VentureDebriefs/OutcomePieChart.tsx
 * Pie chart of venture debrief outcomes (Go / No-go / Pending).
*/

import { Box, Card, CardHeader, Stack, Typography, useTheme } from "@mui/material";
import { useMemo } from "react";

import { VentureDebrief } from "../../types";

const SIZE = 200;
const RADIUS = SIZE / 2;

function slicePath(start: number, end: number): string {
    const x1 = RADIUS + RADIUS * Math.sin(start);
    const y1 = RADIUS - RADIUS * Math.cos(start);
    const x2 = RADIUS + RADIUS * Math.sin(end);
    const y2 = RADIUS - RADIUS * Math.cos(end);
    const largeArc = end - start > Math.PI ? 1 : 0;
    return `M ${RADIUS} ${RADIUS} L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export const OutcomePieChart: React.FC<{ debriefs: VentureDebrief[] }> = ({ debriefs }) => {
    const theme = useTheme();

    const slices = useMemo(() => {
        const categories = [
            { label: 'Go', color: theme.palette.success.main, match: (o: string) => o === 'Go' },
            { label: 'No-go', color: theme.palette.error.main, match: (o: string) => o === 'No-go' },
            { label: 'Partner Declined', color: theme.palette.grey[400], match: (o: string) => o === 'Partner Declined' },
        ];
        console.log(debriefs.map(d => d.outcome));
        return categories
            .map(c => ({ ...c, count: debriefs.filter(d => c.match(d.outcome ?? '')).length }))
            .filter(c => c.count > 0);
    }, [debriefs, theme]);

    const total = slices.reduce((sum, s) => sum + s.count, 0);

    let angle = 0;
    const arcs = slices.map(s => {
        const start = angle;
        angle += (s.count / total) * 2 * Math.PI;
        return { ...s, start, end: angle };
    });

    return (
        <Card sx={{ height: '100%' }}>
            <CardHeader title="Outcomes"  />
            <Box sx={{ px: 2, pb: 2 }}>
                {total === 0
                    ? <Typography color="text.secondary">No debriefs found.</Typography>
                    : <Stack direction="row" gap={3} alignItems="center" flexWrap="wrap">
                        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}
                            role="img" aria-label="Pie chart of venture debrief outcomes">
                            {arcs.length === 1
                                ? <circle cx={RADIUS} cy={RADIUS} r={RADIUS} fill={arcs[0].color}>
                                    <title>{`${arcs[0].label}: ${arcs[0].count}`}</title>
                                </circle>
                                : arcs.map(a => (
                                    <path key={a.label} d={slicePath(a.start, a.end)} fill={a.color}
                                        stroke={theme.palette.background.paper} strokeWidth={2}>
                                        <title>{`${a.label}: ${a.count}`}</title>
                                    </path>
                                ))}
                        </svg>
                        <Stack gap={1}>
                            {arcs.map(a => (
                                <Stack key={a.label} direction="row" gap={1} alignItems="center">
                                    <Box sx={{ width: 12, height: 12, borderRadius: '2px', bgcolor: a.color }} />
                                    <Typography variant="body2">
                                        {a.label}: {a.count} ({Math.round((a.count / total) * 100)}%)
                                    </Typography>
                                </Stack>
                            ))}
                        </Stack>
                    </Stack>
                }
            </Box>
        </Card>
    );
}
