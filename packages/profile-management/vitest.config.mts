import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        server: {
            deps: {
                // MUI X imports its own CSS, which Node cannot load directly
                inline: [/@mui\/x-/]
            }
        }
    }
});
