/**
 * Sanitize and prepare admin-entered rich content for dangerouslySetInnerHTML rendering.
 * Strips scripts, iframes, objects, event handlers, and unsafe URI schemes while preserving safe markup.
 */
const ALLOWED_TAGS = new Set([
    'P',
    'BR',
    'B',
    'STRONG',
    'I',
    'EM',
    'U',
    'H2',
    'H3',
    'H4',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE',
    'HR',
    'A',
]);

function sanitizeHtml(rawHtml: string): string {
    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
        return rawHtml
            .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
            .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
            .replace(/javascript:/gi, '');
    }

    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

    const sanitizeNode = (node: Node): void => {
        const children = Array.from(node.childNodes);
        for (const child of children) {
            if (child.nodeType === Node.ELEMENT_NODE) {
                const el = child as HTMLElement;
                if (!ALLOWED_TAGS.has(el.tagName)) {
                    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM'].includes(el.tagName)) {
                        el.remove();
                    } else {
                        const fragment = doc.createDocumentFragment();
                        while (el.firstChild) {
                            fragment.appendChild(el.firstChild);
                        }
                        el.replaceWith(fragment);
                        sanitizeNode(node);
                    }
                    continue;
                }

                for (const attr of Array.from(el.attributes)) {
                    const name = attr.name.toLowerCase();
                    if (el.tagName === 'A' && name === 'href') {
                        const href = attr.value.trim();
                        if (!/^(https?:|mailto:|tel:|\/)/i.test(href)) {
                            el.removeAttribute(attr.name);
                        } else {
                            el.setAttribute('rel', 'noopener noreferrer');
                        }
                    } else if (!(el.tagName === 'A' && name === 'target' && attr.value === '_blank')) {
                        el.removeAttribute(attr.name);
                    }
                }

                sanitizeNode(el);
            }
        }
    };

    sanitizeNode(doc.body);

    return doc.body.innerHTML;
}

export function richTextHtml(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    if (/<[a-z][\s\S]*>/i.test(value)) {
        return sanitizeHtml(value);
    }

    const escaped = value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    return escaped
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
        .join('');
}

/**
 * Plain-text version of rich content, for teasers/excerpts.
 */
export function richTextPlain(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    return value
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();
}
