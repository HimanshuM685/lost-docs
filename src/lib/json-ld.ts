/** JSON for a <script> tag. Escapes "<", so guest text such as "</script>" cannot end the tag and run as code. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
