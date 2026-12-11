const EDITORIAL_INLINE_MEDIA_URL = '/media-files/editorial-inline/';

/** Route legacy inline image links through the app's MEDIA_ROOT-backed handler. */
export function normalizeEditorialInlineMediaUrls(content: string) {
    return content.replace(
        /(?:https?:\/\/[^/"'\s]+)?\/media\/editorial-inline\//g,
        EDITORIAL_INLINE_MEDIA_URL,
    );
}
