/**
 * Publisher configuration data
 */
export const PUBLISHERS = [
    {
        id: "huch",
        label: "Huch!",
        bggPublisherId: 3490,
        policy: { mode: "all" },

        // TEMP seed list (we will replace/automate later)
        // Put a few known HUCH game ids here to start.
        gameIdsSeed: [410626, 410718, 220877]
    }
];

/**
 * Get publisher by ID
 * @param {string} id - Publisher ID
 * @returns {Object|null} Publisher object or null if not found
 */
export function getPublisherById(id) {
    return PUBLISHERS.find(p => p.id === id) || null;
}

/**
 * Get all publishers with minimal data for API responses
 * @returns {Object[]} Array of publisher objects with limited fields
 */
export function getPublishersForApi() {
    return PUBLISHERS.map((p) => ({
        id: p.id,
        label: p.label,
        bggPublisherId: p.bggPublisherId,
        policy: { mode: p.policy.mode }
    }));
}

/**
 * Validate publisher ID
 * @param {string} id - Publisher ID to validate
 * @returns {boolean} True if valid, false otherwise
 */
export function isValidPublisherId(id) {
    return PUBLISHERS.some(p => p.id === id);
}
