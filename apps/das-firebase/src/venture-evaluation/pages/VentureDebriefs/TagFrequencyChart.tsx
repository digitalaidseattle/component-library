/**
 * VentureDebriefs/TagFrequencyChart.tsx
 * Horizontal bar chart of the top 5 most frequent tags across venture debriefs.
 * Vertical axis: tag; horizontal axis: number of debriefs with that tag.
*/

import { Box, Card, CardHeader, Tooltip, Typography } from "@mui/material";
import { useMemo } from "react";

import { VentureDebrief } from "../../types";

const LABEL_WIDTH = 160;
const BAR_HEIGHT = 20;
const MAX_TAGS = 5;

function niceTicks(max: number): number[] {
    if (max <= 0) {
        return [0];
    }
    const step = max <= 10 ? 1 : Math.ceil(max / 5);
    const ticks: number[] = [];
    for (let t = 0; t <= max; t += step) {
        ticks.push(t);
    }
    if (ticks[ticks.length - 1] < max) {
        ticks.push(ticks[ticks.length - 1] + step);
    }
    return ticks;
}

export const TagFrequencyChart: React.FC<{ debriefs: VentureDebrief[] }> = ({ debriefs }) => {
    const counts = useMemo(() => {
        const map = new Map<string, number>();
        debriefs.forEach(debrief => {
            // count each tag once per debrief
            new Set((debrief.tags ?? []).map(t => t.trim()).filter(Boolean))
                .forEach(tag => map.set(tag, (map.get(tag) ?? 0) + 1));
        });
        return Array.from(map.entries())
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
            .slice(0, MAX_TAGS);
    }, [debriefs]);

    const ticks = niceTicks(Math.max(0, ...counts.map(c => c.count)));
    const axisMax = ticks[ticks.length - 1] || 1;

    return (
        <Card sx={{ height: '100%' }}>
            <CardHeader title="Tag Frequency" subheader={`Top ${MAX_TAGS} tags`} />
            <Box sx={{ px: 2, pb: 2 }}>
                {counts.length === 0
                    ? <Typography color="text.secondary">No tags found in debriefs.</Typography>
                    : <Box role="img" aria-label="Bar chart of tag frequency in venture debriefs">
                        {counts.map(({ tag, count }) => (
                            <Box key={tag} sx={{ display: 'flex', alignItems: 'center', mb: 0.75 }}>
                                <Typography
                                    variant="body2"
                                    noWrap
                                    title={tag}
                                    sx={{ width: LABEL_WIDTH, flexShrink: 0, pr: 1, textAlign: 'right' }}>
                                    {tag}
                                </Typography>
                                <Box sx={{ flex: 1, position: 'relative', height: BAR_HEIGHT, borderLeft: 1, borderColor: 'divider' }}>
                                    <Tooltip title={`${tag}: ${count}`}>
                                        <Box sx={{
                                            width: `${(count / axisMax) * 100}%`,
                                            height: '100%',
                                            bgcolor: 'primary.main',
                                            borderRadius: '0 4px 4px 0',
                                        }} />
                                    </Tooltip>
                                </Box>
                                <Typography variant="caption" sx={{ width: 32, pl: 1, flexShrink: 0 }}>
                                    {count}
                                </Typography>
                            </Box>
                        ))}
                        {/* horizontal axis */}
                        <Box sx={{ display: 'flex' }}>
                            <Box sx={{ width: LABEL_WIDTH, flexShrink: 0 }} />
                            <Box sx={{ flex: 1, position: 'relative', height: 20, borderTop: 1, borderColor: 'divider' }}>
                                {ticks.map(t => (
                                    <Typography
                                        key={t}
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ position: 'absolute', left: `${(t / axisMax) * 100}%`, transform: 'translateX(-50%)' }}>
                                        {t}
                                    </Typography>
                                ))}
                            </Box>
                            <Box sx={{ width: 32, flexShrink: 0 }} />
                        </Box>
                        <Typography variant="caption" color="text.secondary" component="div" sx={{ textAlign: 'center', pl: `${LABEL_WIDTH}px` }}>
                            Number of debriefs
                        </Typography>
                    </Box>
                }
            </Box>
        </Card>
    );
}
