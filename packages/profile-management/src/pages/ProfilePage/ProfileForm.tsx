/**
 * ProfileForm.tsx
 * Data entry for a profile: first and last name, contact information, and picture.
 */
import React from "react";

import { Card, CardContent, Grid, TextField } from "@mui/material";
import { UseFormReturn } from "react-hook-form";

import { DEFAULT_PHONE_KEY, Profile } from "../../services";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Labels stay shrunk because values are set through refs when the form is reset.
const slotProps = { inputLabel: { shrink: true } };

export const ProfileForm: React.FC<{
    form: UseFormReturn<Profile>
}> = ({ form }) => {
    const {
        register,
        formState: { errors },
    } = form;

    return (
        <Card sx={{ flexShrink: 0 }}>
            <CardContent>
                <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="First Name"
                            slotProps={slotProps}
                            {...register('first_name')} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            label="Last Name"
                            slotProps={slotProps}
                            {...register('last_name')} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            type="email"
                            label="Email"
                            slotProps={slotProps}
                            {...register('email', {
                                pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' }
                            })}
                            error={!!errors.email}
                            helperText={errors.email?.message} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                            fullWidth
                            type="tel"
                            label="Phone"
                            slotProps={slotProps}
                            {...register(`phone.${DEFAULT_PHONE_KEY}`)} />
                    </Grid>
                    <Grid size={12}>
                        <TextField
                            fullWidth
                            label="Picture URL"
                            slotProps={slotProps}
                            {...register('pic_url')} />
                    </Grid>
                </Grid>
            </CardContent>
        </Card>
    );
}
