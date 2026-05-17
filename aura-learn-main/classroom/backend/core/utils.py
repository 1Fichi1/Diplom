import bleach

try:
    from bleach.css_sanitizer import CSSSanitizer
except ImportError:
    CSSSanitizer = None  # type: ignore[misc, assignment]

ALLOWED_TAGS = list(bleach.sanitizer.ALLOWED_TAGS) + [
    "p",
    "br",
    "strong",
    "em",
    "u",
    "ol",
    "ul",
    "li",
    "a",
    "h1",
    "h2",
    "h3",
    "blockquote",
    "code",
    "pre",
]


def sanitize_html(value: str) -> str:
    if not value:
        return value
    kwargs = {
        "tags": ALLOWED_TAGS,
        "attributes": {"a": ["href", "title", "rel"], "*": ["class"]},
        "strip": True,
    }
    if CSSSanitizer is not None:
        kwargs["css_sanitizer"] = CSSSanitizer()
    return bleach.clean(value, **kwargs)
