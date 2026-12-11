import React from 'react';
import Markdoc from '@markdoc/markdoc';
import { normalizeEditorialInlineMediaUrls } from '@/lib/mediaUrls';

interface ArticleContentProps {
    content: string;
}

function looksLikeHtml(content: string) {
    return /<\/?[a-z][\s\S]*>/i.test(content);
}

export default function ArticleContent({ content }: ArticleContentProps) {
    const normalizedContent = normalizeEditorialInlineMediaUrls(content);

    if (looksLikeHtml(normalizedContent)) {
        return <div dangerouslySetInnerHTML={{ __html: normalizedContent }} />;
    }

    const ast = Markdoc.parse(normalizedContent);
    const transformed = Markdoc.transform(ast);
    const rendered = Markdoc.renderers.react(transformed, React);

    return <>{rendered}</>;
}
