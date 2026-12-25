/** What JSON text says, or null when it's broken or isn't text. */
export const fromText = (text: unknown): unknown => {
  try {
    return typeof text === 'string' ? JSON.parse(text) : null
  } catch {
    return null
  }
}
