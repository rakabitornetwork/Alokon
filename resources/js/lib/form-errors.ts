/** Read a nested Laravel validation error such as `items.0.quantity` from an Inertia error bag. */
export function errorFor(errors: object, key: string): string | undefined {
    return (errors as Record<string, string | undefined>)[key];
}

/** Collect all errors that belong to a line item, for compact display. */
export function lineErrors(errors: object, index: number): string[] {
    const prefix = `items.${index}.`;

    return Object.entries(errors as Record<string, string | undefined>)
        .filter(([key, message]) => key.startsWith(prefix) && Boolean(message))
        .map(([, message]) => message as string);
}
