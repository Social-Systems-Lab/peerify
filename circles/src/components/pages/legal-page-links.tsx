import Link from "next/link";

// The links under /terms, /privacy and /music-rights (BACKLOG 101 Part 4), outside their markdown,
// so the texts themselves are unchanged.
const LINKS = [
    { href: "/terms", label: "Terms of Service" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/music-rights", label: "Your music and your rights" },
];

export default function LegalPageLinks({ current }: { current: string }) {
    return (
        <nav aria-label="Terms and policies" className="mt-12 border-t pt-6 text-sm text-gray-600">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {LINKS.filter((link) => link.href !== current).map((link) => (
                    <li key={link.href}>
                        <Link href={link.href} className="underline underline-offset-2 hover:text-gray-900">
                            {link.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
